from english_plan_scope import baseline_runtime_bytes as english_plan_baseline_bytes
"""Focused source/provenance/structure checks for newly authored foundation guides.

Checks protect invariants, not a claim of independent teacher certification.
Run after build_teaching_guides.py. Stable 00659f3 anchors identities and
counts; separately reviewed source clarifications are explicit exceptions to
old-field equality, while every guide must copy the current fragment exactly.
"""
import hashlib
import json
import re
import subprocess
import sys
import unittest
from copy import deepcopy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from content.teaching_guides_foundation_fragments import FOUNDATION_EXAMPLE_FRAGMENTS
from content.teaching_guides_foundations_enriched import FOUNDATION_GUIDES, FOUNDATION_SENTENCE_MAPS, FOUNDATION_IDS
from content.teaching_glosses_foundations import FOUNDATION_GLOSSES

BASE = '00659f3'
# Recovery content keeps its original anchor; unrelated current-main code does not.
PROTECTED_BASE = '0fec0b20932159566b119fde10a1f78ca68ae60a'
REVIEWED_ADAPTER = {
    'path': 'js/core/curriculum_runtime.js',
    'before_sha256': '28550144f063924453c7af70aa673f3fa5bc083c0211f5e293545cb65443445e',
    'after_sha256': '93bcc2a23f1fefa31cfb47105f0b256a9619e7896b13024507983daa657b83c6',
}
FIELDS = ('title', 'problem', 'steps', 'answer', 'transfer')
# The separately assigned source-clarification patch owns these reviewed paths.
# This guide suite permits no other recovered-example field to drift from BASE.
REVIEWED_SOURCE_FIELD_VALUES = {
    ('GRAM-0002', 1, 'steps', 0, 'body'): '主语中心词是 quality；The quality 是保留限定词的简化主语，of the answers 和 from the two groups 提供限定。',
    ('GRAM-0004', 1, 'steps', 1, 'body'): '电影开始早于我们到达，也早于现在；本句的过去完成时以“到达”为参照，说明到达时电影已经开始。',
}

def data(text):
    return json.loads(re.split(r'window\.\w+\s*=\s*', text, maxsplit=1)[1].strip().rstrip(';'))

def load(path):
    return data((ROOT / path).read_text())

FIXTURES = ROOT / 'tools/tests/fixtures/recovery-00659f3'
BASE_HASHES = json.loads((FIXTURES / 'manifest.json').read_text())['sha256']
PROTECTED = json.loads((FIXTURES / 'protected-0fec0b2.json').read_text())
assert PROTECTED['commit'] == PROTECTED_BASE
def baseline(path):
    raw = (FIXTURES / Path(path).name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != BASE_HASHES[path]:
        raise ValueError('Historical fixture hash mismatch: ' + path)
    return raw

class FoundationEnrichment(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from eight_pattern_scope import baseline_teaching, baseline_course
        cls.built = baseline_teaching(load('js/data/teachingGuides.js'))
        cls.previous = data(baseline('js/data/teachingGuides.js').decode())
        cls.lessons = {l['id']: l for l in baseline_course(load('js/data/courseContent.js'))['lessons']}

    def test_topics_and_current_source_copy_except_reviewed_baseline_clarifications(self):
        expected = {'GRAM-0001': '五种基本句型', 'GRAM-0002': '句子成分划分', 'GRAM-0004': '时态判断·时间轴与标志词'}
        self.assertEqual(set(FOUNDATION_IDS), set(expected))
        self.assertEqual(set(FOUNDATION_GUIDES), set(expected))
        for kid, title in expected.items():
            self.assertEqual(self.lessons[kid]['title'], title)
            original = FOUNDATION_EXAMPLE_FRAGMENTS[kid]['examples']
            self.assertEqual(FOUNDATION_GUIDES[kid]['examples'], original)
            self.assertEqual(len(original), 2)
            self.assertEqual([{k: x[k] for k in FIELDS} for x in self.built['guides'][kid]['examples']], original)
            normalized = deepcopy(original)
            baseline_examples = self.previous['example_supplements'][kid]
            for (allowed_kid, example_index, field, step_index, subfield), approved_text in REVIEWED_SOURCE_FIELD_VALUES.items():
                if allowed_kid != kid:
                    continue
                new_text = normalized[example_index][field][step_index][subfield]
                old_text = baseline_examples[example_index][field][step_index][subfield]
                # Final combined runtime must contain the reviewed correction, not the old draft.
                self.assertEqual(new_text, approved_text)
                normalized[example_index][field][step_index][subfield] = old_text
            self.assertEqual(baseline_examples, normalized)
        self.assertNotIn('GRAM-0003', FOUNDATION_GUIDES)

    def test_promotions_do_not_inflate_coverage_or_examples(self):
        current, old = self.built, self.previous
        self.assertEqual(set(current['guides']).intersection(current['example_supplements']), set())
        # Project the immutable original 16-topic foundation contract even when
        # additional historical full guides are restored alongside it.
        original_ids = set(old['guides']) | set(old['example_supplements'])
        target_guides = set(old['guides']) | set(FOUNDATION_IDS)
        target_supplements = set(old['example_supplements']) - set(FOUNDATION_IDS)
        projected = {'guides': {k: current['guides'][k] for k in target_guides},
                     'example_supplements': {k: current['guides'][k]['examples'] if k in current['guides'] else current['example_supplements'][k]
                                             for k in target_supplements}}
        self.assertEqual(set(projected['guides']) - set(old['guides']), set(FOUNDATION_IDS))
        self.assertEqual(set(old['example_supplements']) - set(projected['example_supplements']), set(FOUNDATION_IDS))
        def counters(d):
            groups = [g['examples'] for g in d['guides'].values()] + list(d['example_supplements'].values())
            return len(groups), sum(map(len, groups))
        self.assertEqual(counters(projected), counters(old))
        self.assertEqual(counters(projected), (16, 32))
        self.assertEqual((len(projected['guides']), sum(len(g['examples']) for g in projected['guides'].values()),
                          len(projected['example_supplements']), sum(map(len, projected['example_supplements'].values()))), (13, 26, 3, 6))
        self.assertEqual((len(old['guides']), current['meta']['newly_enriched_lessons']), (10, 3))
        self.assertEqual(set(projected['guides']) | set(projected['example_supplements']), original_ids)
        for k, v in old['guides'].items():
            actual = deepcopy(current['guides'][k])
            if k == 'READ-0016':
                self.assertEqual(actual['anatomy'], [{'parts': v['anatomy']}])
                actual['anatomy'] = actual['anatomy'][0]['parts']
            self.assertEqual(actual, v)
        self.assertTrue(all(projected['example_supplements'][k] == v for k, v in old['example_supplements'].items() if k not in FOUNDATION_IDS))

    def test_maps_conserve_the_exact_sentence_and_existing_glosses(self):
        maps = parts = glosses = 0
        for kid in FOUNDATION_IDS:
            examples = self.built['guides'][kid]['examples']
            self.assertEqual(len(FOUNDATION_SENTENCE_MAPS[kid]), len(examples))
            for i, example in enumerate(examples):
                self.assertEqual(example['glosses'], FOUNDATION_GLOSSES[kid][i])
                self.assertEqual(example['sentence_maps'], FOUNDATION_SENTENCE_MAPS[kid][i])
                glosses += len(example['glosses'])
                for row in example['glosses']:
                    self.assertIn(row['text'], example['problem'] + '\n' + example['answer'])
                for sentence in example['sentence_maps']:
                    self.assertIn(sentence['sentence'], example['problem'])
                    self.assertEqual(''.join(p['text'] for p in sentence['parts']), sentence['sentence'])
                    self.assertTrue(sentence['meaning'].strip())
                    self.assertTrue(all(all(p[k].strip() for k in ('text', 'role', 'note')) for p in sentence['parts']))
                    maps += 1
                    parts += len(sentence['parts'])
        self.assertEqual((maps, parts, glosses), (8, 40, 18))
        self.assertEqual(self.built['meta']['mapped_sentences'] - self.previous['meta']['mapped_sentences'], maps)
        self.assertEqual(self.built['meta']['sentence_parts'] - self.previous['meta']['sentence_parts'], parts)
        self.assertEqual(self.built['meta']['contextual_glosses'] - self.previous['meta']['contextual_glosses'], glosses)

    def test_key_constituent_and_tense_assignments_remain_distinct(self):
        # These catch structural data swaps, rather than claiming to grade prose.
        g1 = FOUNDATION_SENTENCE_MAPS['GRAM-0001']
        self.assertEqual(g1[0][0]['parts'][-2]['role'], '间接宾语')
        self.assertEqual(g1[0][0]['parts'][-1]['role'], '直接宾语')
        self.assertEqual(g1[1][0]['parts'][-1]['role'], '宾语补足语')
        g2 = FOUNDATION_SENTENCE_MAPS['GRAM-0002']
        self.assertEqual(g2[0][0]['parts'][2]['text'].strip(), 'has changed')
        self.assertIn('主句', g2[0][0]['parts'][2]['role'])
        self.assertIn('recommended', g2[0][0]['parts'][1]['note'])
        self.assertIn('quality', g2[1][0]['parts'][3]['note'])
        g4 = FOUNDATION_SENTENCE_MAPS['GRAM-0004']
        self.assertEqual([s['parts'][1]['text'].strip() for s in g4[0]], ['read', 'was reading', 'have read'])
        self.assertIn('can discuss ', [p['text'] for p in g4[0][2]['parts']])
        self.assertIn('had started', g4[1][0]['parts'][-1]['note'])
        self.assertIn('already', g4[1][0]['parts'][-1]['note'])

    def test_formula_components_are_explained_with_model_boundaries(self):
        text = {k: '\n'.join(c['body'] for c in g['concepts']) for k, g in FOUNDATION_GUIDES.items()}
        for pattern in ('S + V', 'S + V + O', 'S + V + C', 'S + V + IO + DO', 'S + V + O + C'):
            self.assertIn(pattern, text['GRAM-0001'])
        for term in ('间接宾语', '直接宾语', '表语', '宾语补足语', '不穷尽英语全部结构'):
            self.assertIn(term, text['GRAM-0001'])
        for term in ('外层', '内层', '同位语', '定语', '状语', '其余皆为修饰', '不能覆盖'):
            self.assertIn(term, text['GRAM-0002'])
        for formula in ('was/were + 动词 -ing', 'have/has + 过去分词', 'had + 过去分词'):
            self.assertIn(formula, text['GRAM-0004'])
        for boundary in ('参照点', '过去分词', '间接疑问', 'since 后表示起点的过去事件可以用一般过去时'):
            self.assertIn(boundary, text['GRAM-0004'])

    def test_reviewed_prose_and_practice_prerequisites_are_explained(self):
        text = {k: '\n'.join(c['body'] for c in g['concepts']) for k, g in FOUNDATION_GUIDES.items()}
        self.assertIn('reach 是规则动词，reach → reached 是规则的过去式变化', text['GRAM-0004'])
        self.assertIn('read 是不规则动词，read → read 的过去式与原形拼写相同', text['GRAM-0004'])
        self.assertIn('本句的 happily 表动作方式', '\n'.join(FOUNDATION_GUIDES['GRAM-0001']['pitfalls']))
        self.assertNotIn('副词表示动作方式', '\n'.join(FOUNDATION_GUIDES['GRAM-0001']['pitfalls']))
        for term in ('send + 人 + 物', 'send + 物 + to + 人', '过去式是 sent', '不表示每个动词'):
            self.assertIn(term, text['GRAM-0001'])
        for term in ('help + 宾语 + 动词原形', '不带 to 的不定式', 'students 是 help 的宾语，也是 find 的动作执行者', '不是另起一个独立谓语'):
            self.assertIn(term, text['GRAM-0002'])

    def test_new_prose_has_explicit_provenance_and_no_review_claim(self):
        for kid, guide in self.built['guides'].items():
            if kid not in FOUNDATION_IDS:
                continue
            self.assertFalse(guide['human_reviewed'])
            self.assertIn('本次新写', guide['source'])
            self.assertEqual(guide['provenance']['guide_origin'], 'new_enrichment_20261001')
            self.assertFalse(guide['provenance']['historical_full_guide_recovery_claimed'])
            self.assertIn('separately reviewed source clarifications', guide['provenance']['preservation_scope'])
            for key in ('hook', 'concepts', 'contrasts', 'pitfalls', 'recap'):
                self.assertTrue(guide[key])
            self.assertTrue(all(x['left'] and x['right'] and x['rule'] for x in guide['contrasts']))
            self.assertFalse(set(guide).intersection(('questions', 'question_ids', 'listening_materials', 'vocabulary_tasks')))

    def test_question_identities_and_shared_ui_core_remain_unchanged(self):
        # Course/KB/bank wording is being clarified in a separate reviewed patch;
        # do not make equality to its superseded wording a release requirement.
        for path, field, key in [
            ('js/data/courseContent.js', 'lessons', 'id'),
            ('js/data/courseContent.js', 'questions', 'id'),
            ('js/data/knowledgeBase.js', 'entries', 'id'),
            ('js/data/questionBank.js', 'questions', 'question_id'),
        ]:
            def identities(dataset):
                records = dataset[field]
                return {row[key] for row in (records.values() if isinstance(records, dict) else records)}
            actual=load(path)
            if path in ['js/data/knowledgeBase.js','js/data/courseContent.js']:
                from question_tags_scope import project as before_tag
                actual=before_tag(actual,'kb' if path.endswith('knowledgeBase.js') else 'course')
            if path=='js/data/questionBank.js':
                from natural_candidates_scope import baseline_bank as before_candidates
                actual=before_candidates(actual)
            self.assertEqual(identities(actual), identities(data(baseline(path).decode())), path)
        core_paths = sorted(PROTECTED['js_files'])
        current_paths = sorted(str(p.relative_to(ROOT)) for folder in ('js/ui', 'js/core')
                               for p in (ROOT / folder).rglob('*.js'))
        from speech_output_scope import manifest as output_manifest
        additions = {p:h for p,h in output_manifest()['additions'].items() if p.startswith(('js/ui/','js/core/'))}
        self.assertEqual(set(additions), {'js/core/speech_output.js','js/ui/pages-speech-output.js'})
        self.assertEqual(current_paths, sorted(core_paths + list(additions)), 'No unrelated UI/core additions or deletions')
        for path, expected in additions.items():
            self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(), expected, path)
        paths = ['tools/content/teaching_glosses_foundations.py'] + core_paths
        # Additive recovered guides may extend the file; the nine protected
        # current guide objects remain exactly the same immutable subset.
        science_ids = ['MATH-FUNC-0003','BIO-GENE-0011','PHY-EM-0031','MATH-AG-0014','CHEM-PRIN-0016','CHEM-STRC-0012','CHEM-STRC-0026','BIO-TECH-0007','BIO-TECH-0020']
        subset = {k: load('js/data/scienceGuides.js')['guides'][k] for k in science_ids}
        subset_hash = hashlib.sha256(json.dumps(subset, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
        self.assertEqual(subset_hash, '88288e3d60be26e05796f1efd1e55ae6017e7a20c13cdb7eb5720b39901c6ef2')
        for path in paths:
            from eight_pattern_scope import baseline_ui_bytes
            current_hash = hashlib.sha256(baseline_ui_bytes(path,english_plan_baseline_bytes(path,(ROOT/path).read_bytes()))).hexdigest()
            previous_hash = PROTECTED['sha256'][path]
            if path == REVIEWED_ADAPTER['path']:
                # Only the frozen correction-note/provenance adapter hunk is permitted.
                self.assertEqual(previous_hash, REVIEWED_ADAPTER['before_sha256'])
                self.assertEqual(current_hash, REVIEWED_ADAPTER['after_sha256'])
            else:
                self.assertEqual(current_hash, previous_hash, path)

    def test_rebuild_is_deterministic(self):
        files = ('js/data/teachingGuides.js', 'js/data/scienceGuides.js', 'docs/recovery/teaching-build.json')
        before = {p: english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}
        subprocess.run([sys.executable, 'tools/build_teaching_guides.py'], cwd=ROOT, check=True, capture_output=True)
        self.assertEqual({p: english_plan_baseline_bytes(p,(ROOT/p).read_bytes()) for p in files}, before)

if __name__ == '__main__':
    unittest.main(verbosity=2)
