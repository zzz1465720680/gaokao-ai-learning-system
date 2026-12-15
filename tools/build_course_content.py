#!/usr/bin/env python3
"""Build the full local course library, original practice bank and real offline audio.
Reproducible and idempotent. No account, credentials or external API is used.
Run from project root: python tools/build_course_content.py [--rebuild-audio]
"""
from pathlib import Path
import json,re,sys,hashlib,subprocess,shutil,tempfile,wave,collections,copy
from content import reading,cloze,filling,gapfill,listening,writing,grammar,vocabulary,strategy
from content.common import VERSION
from content.english_question_tags import project_kb as project_tag_kb, project_course as project_tag_course
from content.english_basic_questions import project_kb as project_forms_kb, project_course as project_forms_course
from content.writing_openings import project_kb as project_openings_kb, project_course as project_openings_course
from content.writing_structure import project_kb as project_structure_kb, project_course as project_structure_course
from content.reading_sentence_depth import project_kb as project_reading_kb, project_course as project_reading_course
from content.reading_inference import project_kb as project_inference_kb, project_course as project_inference_course
from content.writing_body import project_kb as project_body_kb, project_course as project_body_course
from content.writing_closings import project_kb as project_closings_kb, project_course as project_closings_course
from content.writing_speech import project_kb as project_speech_kb, project_course as project_speech_course
from content.writing_continuation_reading import project_kb as project_continuation_kb, project_course as project_continuation_course, project_materials
from content.writing_chart_materials import project_kb as project_chart_kb, project_course as project_chart_course, project_materials as project_chart_materials
from content.writing_cause_comparison import project_kb as project_cause_kb, project_course as project_cause_course, project_materials as project_cause_references
from content.writing_adverbial_clauses import project_kb as project_adverbial_kb, project_course as project_adverbial_course
from content.writing_noun_clauses import project_kb as project_noun_kb, project_course as project_noun_course
from content.writing_emphasis import project_kb as project_emphasis_kb, project_course as project_emphasis_course
from content.writing_opening_closing import project_kb as project_opening_closing_kb, project_course as project_opening_closing_course
from content.writing_emotion import project_kb as project_emotion_kb, project_course as project_emotion_course
from content.writing_format import project_kb as project_format_kb, project_course as project_format_course
from content.writing_pitfalls import project_kb as project_pitfalls_kb, project_course as project_pitfalls_course
from content.writing_progression import project_kb as project_progression_kb, project_course as project_progression_course
from content.strategy_time import project_kb as project_time_kb, project_course as project_time_course
from content.strategy_score import project_kb as project_score_kb, project_course as project_score_course
from content.strategy_schedule import project_kb as project_schedule_kb, project_course as project_schedule_course
from content.strategy_preexam import project_kb as project_preexam_kb, project_course as project_preexam_course
from content.comp_timed import project_kb as project_timed_kb, project_course as project_timed_course
from content.comp_full_paper import project_kb as project_full_paper_kb, project_course as project_full_paper_course
from content.comp_real_paper import project_kb as project_real_paper_kb, project_course as project_real_paper_course
from content.comp_milestones import project_kb as project_milestones_kb, project_course as project_milestones_course
from content.strategy_sheet import project_kb as project_sheet_kb, project_course as project_sheet_course
from content.strategy_order import project_kb as project_order_kb, project_course as project_order_course
from content.writing_material_bank import project_kb as project_material_bank_kb, project_course as project_material_bank_course
from content.writing_suggestion import project_kb as project_suggestion_kb, project_course as project_suggestion_course
from content.writing_transitions import project_kb as project_transitions_kb, project_course as project_transitions_course
from content.writing_passive import project_kb as project_passive_kb, project_course as project_passive_course
from content.writing_inversion import project_kb as project_inversion_kb, project_course as project_inversion_course
from content.writing_relative_clauses import project_kb as project_relative_kb, project_course as project_relative_course
from content.writing_opinion_suggestion import project_kb as project_opinion_kb, project_course as project_opinion_course
from content.writing_logical_relations import project_kb as project_logical_kb, project_course as project_logical_course
from content.daily_bindings import BINDINGS
from content.corrections import corrected,PATCHES
ROOT=Path(__file__).resolve().parents[1]

def load_js(path,name):
    text=(ROOT/path).read_text(encoding='utf-8')
    return json.loads(re.split(r'window\.'+re.escape(name)+r'\s*=\s*',text,maxsplit=1)[1].strip().rstrip(';'))
def write_js(path,name,obj):
    (ROOT/path).write_text('/* Generated by tools/build_course_content.py. Edit tools/content sources. */\nwindow.'+name+' = '+json.dumps(obj,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
def sha(data):return hashlib.sha256(data).hexdigest()

def generate_audio(m,force=False):
    out=ROOT/m['audio'];out.parent.mkdir(parents=True,exist_ok=True)
    stamp=out.with_suffix('.json');sig=sha(('espeak-gb-mf-142-v1\n'+m['transcript']).encode())
    if not force and out.exists() and stamp.exists():
        old=json.loads(stamp.read_text())
        if old.get('script_sha256')==sig and old.get('audio_sha256')==sha(out.read_bytes()):
            return old
    if not shutil.which('espeak') or not shutil.which('ffmpeg'):
        raise RuntimeError('需要 espeak 和 ffmpeg 才能生成缺失音频；下载的成品已含全部 MP3，正常学习无需安装它们。')
    with tempfile.TemporaryDirectory(prefix='course_audio_') as td:
        td=Path(td);chunks=[];params=None
        for i,line in enumerate(m['transcript'].splitlines()):
            if not line.strip():continue
            speaker,sep,text=line.partition(':')
            text=text.strip() if sep else line.strip()
            wf=td/f'{i}.wav'
            subprocess.run(['espeak','-v','en-gb+f3' if speaker=='F' else 'en-gb+m3','-s','142','-p','48','-w',str(wf),'--',text],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
            with wave.open(str(wf),'rb') as w:
                params=w.getparams();chunks.append(w.readframes(w.getnframes()))
                chunks.append(b'\0'*(int(w.getframerate()*.4)*w.getsampwidth()*w.getnchannels()))
        merged=td/'merged.wav'
        with wave.open(str(merged),'wb') as w:
            w.setparams(params);w.writeframes(b''.join(chunks))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(merged),'-codec:a','libmp3lame','-b:a','64k',str(out)],check=True)
    duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(out)],text=True).strip())
    data={'script_sha256':sig,'audio_sha256':sha(out.read_bytes()),'duration_seconds':round(duration,2),'bytes':out.stat().st_size,
          'engine':'eSpeak + FFmpeg','voice':'synthetic British English, two voices','is_synthetic':True,'human_listening_verified':False,'asset_checked':True}
    stamp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8');return data

def write_catalog(data):
    catalog=['# 课程内容目录','', '每个条目均包含讲解、适用条件、例句、实际练习、参考解析及复习入口。原有讲解经整理接入，并非全部重新编写。配套练习是否属于未接触的独立作答，仍需核对学习记录；词汇与听力按用户安排在外部学习。','', '|编号|课程|配套练习数|关联材料|','|---|---|---:|---|']
    catalog += ['|'+l['id']+'|'+l['title'].replace('|','/')+'|'+str(len(l['question_ids']))+'|'+', '.join(l['material_ids'])+'|' for l in data['lessons']]
    (ROOT/'docs/content/课程目录.md').write_text('\n'.join(catalog),encoding='utf-8')

def source_course():
    from content.english_eight_patterns import project_course
    from content.english_future_past import project_course as project_future_course
    return project_course(project_future_course(project_tag_course(project_forms_course(project_openings_course(project_structure_course(project_reading_course(project_inference_course(project_body_course(project_closings_course(project_speech_course(project_continuation_course(project_chart_course(project_cause_course(project_logical_course(project_opinion_course(project_relative_course(project_adverbial_course(project_noun_course(project_inversion_course(project_emphasis_course(project_passive_course(project_transitions_course(project_opening_closing_course(project_emotion_course(project_format_course(project_pitfalls_course(project_suggestion_course(project_material_bank_course(project_progression_course(project_time_course(project_order_course(project_sheet_course(project_score_course(project_schedule_course(project_preexam_course(project_timed_course(project_full_paper_course(project_real_paper_course(project_milestones_course(load_js('js/data/courseContent.js','COURSE_CONTENT'),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False)

def write_current_outputs(kb,data):
    from content.english_eight_patterns import project_kb, project_course
    # Validate both complete target records before the first of three writes.
    from content.english_future_past import project_kb as project_future_kb, project_course as project_future_course
    final_kb=project_reading_kb(project_structure_kb(project_openings_kb(project_forms_kb(project_tag_kb(project_future_kb(project_kb(kb,True),True),True),True),True),True),True);final_course=project_reading_course(project_structure_course(project_openings_course(project_forms_course(project_tag_course(project_future_course(project_course(data,True),True),True),True),True),True),True)
    final_kb=project_inference_kb(final_kb,True);final_course=project_inference_course(final_course,True)
    final_kb=project_body_kb(final_kb,True);final_course=project_body_course(final_course,True)
    final_kb=project_closings_kb(final_kb,True);final_course=project_closings_course(final_course,True)
    final_kb=project_speech_kb(final_kb,True);final_course=project_speech_course(final_course,True)
    final_kb=project_continuation_kb(final_kb,True);final_course=project_continuation_course(final_course,True)
    final_kb=project_chart_kb(final_kb,True);final_course=project_chart_course(final_course,True)
    final_kb=project_cause_kb(final_kb,True);final_course=project_cause_course(final_course,True)
    final_kb=project_logical_kb(final_kb,True);final_course=project_logical_course(final_course,True)
    final_kb=project_opinion_kb(final_kb,True);final_course=project_opinion_course(final_course,True)
    final_kb=project_relative_kb(final_kb,True);final_course=project_relative_course(final_course,True)
    final_kb=project_adverbial_kb(final_kb,True);final_course=project_adverbial_course(final_course,True)
    final_kb=project_noun_kb(final_kb,True);final_course=project_noun_course(final_course,True)
    final_kb=project_inversion_kb(final_kb,True);final_course=project_inversion_course(final_course,True)
    final_kb=project_emphasis_kb(final_kb,True);final_course=project_emphasis_course(final_course,True)
    final_kb=project_passive_kb(final_kb,True);final_course=project_passive_course(final_course,True)
    final_kb=project_transitions_kb(final_kb,True);final_course=project_transitions_course(final_course,True)
    final_kb=project_opening_closing_kb(final_kb,True);final_course=project_opening_closing_course(final_course,True)
    final_kb=project_emotion_kb(final_kb,True);final_course=project_emotion_course(final_course,True)
    final_kb=project_format_kb(final_kb,True);final_course=project_format_course(final_course,True)
    final_kb=project_pitfalls_kb(final_kb,True);final_course=project_pitfalls_course(final_course,True)
    final_kb=project_suggestion_kb(final_kb,True);final_course=project_suggestion_course(final_course,True)
    final_kb=project_material_bank_kb(final_kb,True);final_course=project_material_bank_course(final_course,True)
    final_kb=project_progression_kb(final_kb,True);final_course=project_progression_course(final_course,True)
    final_kb=project_time_kb(final_kb,True);final_course=project_time_course(final_course,True)
    final_kb=project_order_kb(final_kb,True);final_course=project_order_course(final_course,True)
    final_kb=project_sheet_kb(final_kb,True);final_course=project_sheet_course(final_course,True)
    final_kb=project_score_kb(final_kb,True);final_course=project_score_course(final_course,True)
    final_kb=project_schedule_kb(final_kb,True);final_course=project_schedule_course(final_course,True)
    final_kb=project_preexam_kb(final_kb,True);final_course=project_preexam_course(final_course,True)
    final_kb=project_timed_kb(final_kb,True);final_course=project_timed_course(final_course,True)
    final_kb=project_full_paper_kb(final_kb,True);final_course=project_full_paper_course(final_course,True)
    final_kb=project_real_paper_kb(final_kb,True);final_course=project_real_paper_course(final_course,True)
    final_kb=project_milestones_kb(final_kb,True);final_course=project_milestones_course(final_course,True)
    write_js('js/data/knowledgeBase.js','KNOWLEDGE_BASE',final_kb)
    write_js('js/data/courseContent.js','COURSE_CONTENT',final_course)
    (ROOT/'docs/content/content_manifest.json').write_text(json.dumps(final_course['meta'],ensure_ascii=False,indent=2),encoding='utf-8')
    write_catalog(final_course)

def main():
    from content.english_eight_patterns import project_kb
    from content.english_future_past import project_kb as project_future_kb
    kb=project_kb(project_future_kb(project_tag_kb(project_forms_kb(project_openings_kb(project_structure_kb(project_reading_kb(project_inference_kb(project_body_kb(project_closings_kb(project_speech_kb(project_continuation_kb(project_chart_kb(project_cause_kb(project_logical_kb(project_opinion_kb(project_relative_kb(project_adverbial_kb(project_noun_kb(project_inversion_kb(project_emphasis_kb(project_passive_kb(project_transitions_kb(project_opening_closing_kb(project_emotion_kb(project_format_kb(project_pitfalls_kb(project_suggestion_kb(project_material_bank_kb(project_progression_kb(project_time_kb(project_order_kb(project_sheet_kb(project_score_kb(project_schedule_kb(project_preexam_kb(project_timed_kb(project_full_paper_kb(project_real_paper_kb(project_milestones_kb(load_js('js/data/knowledgeBase.js','KNOWLEDGE_BASE'),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False),False);kb['entries']=corrected(kb['entries'])
    from content.knowledge_consistency import refresh_active_objectives, refresh_course_lessons as refresh_consistency_lessons
    refresh_active_objectives(kb['entries'])
    if any(flag in sys.argv for flag in ['--refresh-eight-patterns-only','--refresh-future-past-only','--refresh-question-tags-only','--refresh-basic-questions-only','--refresh-writing-openings-only','--refresh-writing-structure-only','--refresh-reading-sentences-only','--refresh-reading-inference-only','--refresh-writing-body-only','--refresh-writing-closings-only','--refresh-writing-speech-only','--refresh-continuation-reading-only','--refresh-chart-materials-only','--refresh-cause-comparison-only','--refresh-logical-relations-only','--refresh-opinion-suggestion-only','--refresh-relative-clauses-only','--refresh-adverbial-clauses-only','--refresh-noun-clauses-only','--refresh-inversion-only','--refresh-emphasis-only','--refresh-passive-only','--refresh-transitions-only','--refresh-opening-closing-only','--refresh-emotion-only','--refresh-format-only','--refresh-pitfalls-only','--refresh-suggestion-only','--refresh-material-bank-only','--refresh-progression-only','--refresh-strategy-time-only','--refresh-strategy-order-only','--refresh-strategy-sheet-only','--refresh-strategy-score-only','--refresh-strategy-schedule-only','--refresh-strategy-preexam-only','--refresh-comp-timed-only','--refresh-comp-full-paper-only','--refresh-comp-real-paper-only','--refresh-comp-milestones-only']):
        from build_kb import validate
        errors, *_=validate(kb['entries'])
        if errors:raise ValueError('Knowledge validation failed: '+str(errors))
        data=refresh_consistency_lessons(source_course(),kb['entries'])
        write_current_outputs(kb,data)
        print('Refreshed current eight-pattern and future-view outline extensions; existing course question IDs and historical snapshots unchanged.')
        return
    if '--refresh-knowledge-consistency-only' in sys.argv:
        from content.knowledge_consistency import carry_revisions
        from build_kb import validate
        errors, *_ = validate(kb['entries'])
        if errors: raise ValueError('Knowledge source validation failed: '+str(errors))
        carry_revisions(kb['entries'])
        data=refresh_consistency_lessons(source_course(),kb['entries'])
        # Validate all targets before writing; no question/material/audio rebuild.
        write_current_outputs(kb,data)
        print('Refreshed seven corrected lessons and active knowledge objectives; questions, materials, bindings and paused audio unchanged.')
        return
    # Correct the searchable KB too; question/knowledge identifiers and plan files stay fixed.
    if '--refresh-foundation-lessons-only' in sys.argv:
        from content.english_foundation_conditions import refresh_course_lessons, carry_revisions
        from build_kb import validate
        errors, *_ = validate(kb['entries'])
        if errors: raise ValueError('Knowledge source validation failed: '+str(errors))
        carry_revisions('kb', kb['entries'])
        existing=source_course()
        from content.knowledge_consistency import KEY, BASE_COURSE_VERSION, COURSE_VERSION
        has_consistency=KEY in existing['meta']
        if has_consistency:
            # Validate the complete later revision before running the older
            # narrow refresh against its own known global version.
            existing=refresh_consistency_lessons(existing,kb['entries'])
            existing['meta']['version']=BASE_COURSE_VERSION
        data=refresh_course_lessons(existing,kb['entries'])
        if has_consistency:data['meta']['version']=COURSE_VERSION
        # Validate every target before the first write in this narrow mode.
        write_current_outputs(kb,data)
        print('Refreshed GRAM-0001/0002/0004 from source; existing questions, materials and audio metadata preserved, missing audio not rebuilt.')
        return
    final_kb=project_opinion_kb(project_logical_kb(project_cause_kb(project_chart_kb(project_continuation_kb(project_speech_kb(project_closings_kb(project_body_kb(project_inference_kb(project_reading_kb(project_structure_kb(project_openings_kb(project_forms_kb(project_tag_kb(project_future_kb(project_kb(kb,True),True),True),True),True),True),True),True),True),True),True),True),True),True),True),True)
    final_kb=project_relative_kb(final_kb,True)
    final_kb=project_adverbial_kb(final_kb,True)
    final_kb=project_noun_kb(final_kb,True)
    final_kb=project_inversion_kb(final_kb,True)
    final_kb=project_emphasis_kb(final_kb,True)
    final_kb=project_passive_kb(final_kb,True)
    final_kb=project_transitions_kb(final_kb,True)
    final_kb=project_opening_closing_kb(final_kb,True)
    final_kb=project_emotion_kb(final_kb,True)
    final_kb=project_format_kb(final_kb,True)
    final_kb=project_pitfalls_kb(final_kb,True)
    final_kb=project_suggestion_kb(final_kb,True)
    final_kb=project_material_bank_kb(final_kb,True)
    final_kb=project_progression_kb(final_kb,True)
    final_kb=project_time_kb(final_kb,True)
    final_kb=project_order_kb(final_kb,True)
    final_kb=project_sheet_kb(final_kb,True)
    final_kb=project_score_kb(final_kb,True)
    final_kb=project_schedule_kb(final_kb,True)
    final_kb=project_preexam_kb(final_kb,True)
    final_kb=project_timed_kb(final_kb,True)
    final_kb=project_full_paper_kb(final_kb,True)
    final_kb=project_real_paper_kb(final_kb,True)
    final_kb=project_milestones_kb(final_kb,True)
    modules=[reading,cloze,filling,gapfill,listening,writing,grammar,vocabulary,strategy]
    mats=copy.deepcopy([m for mod in modules for m in getattr(mod,'MATERIALS',[])])
    qs=copy.deepcopy([q for mod in modules for q in getattr(mod,'QUESTIONS',[])])
    for m in mats:qs.extend(m['questions'])
    byq={q['id']:q for q in qs};bym={m['id']:m for m in mats}
    assert len(byq)==len(qs),'Duplicate question IDs'
    assert len(bym)==len(mats),'Duplicate material IDs'
    kids={e['id'] for e in kb['entries']}
    bykid=collections.defaultdict(list)
    for q in qs:
        assert q['knowledge_id'] in kids,q['id']
        assert q['answer'] and q['explain'] and q['prompt'],q['id']
        if q['type']=='mcq':
            assert q['answer'] in q['options'] and q['option_ids'][q['options'].index(q['answer'])]==q['answer_id'],q['id']
        if q['type']=='open':assert q.get('rubric'),q['id']
        bykid[q['knowledge_id']].append(q['id'])
    for m in mats:
        if m['type'] in ['cloze','filling','gapfill']:
            nums=[int(x) for x in re.findall(r'\[(\d+)\]',m['body'])]
            assert nums==list(range(1,len(m['questions'])+1)),m['id']
        m['word_count']=len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b",m['body']))
        if m.get('model'):m['model_word_count']=len(re.findall(r"\b[A-Za-z]+(?:['’-][A-Za-z]+)*\b",m['model']))
        if m['type']=='listening':
            info=generate_audio(m,'--rebuild-audio' in sys.argv)
            m.update(audio_meta=info,audio_verified=info['asset_checked'])
        # Questions are stored once; contexts reference stable question IDs.
        m['question_ids']=[q['id'] for q in m.pop('questions')]
    special_contexts={'READ-0004':['CR-01'],'READ-0022':['CR-07'],'LISTEN-0010':['CL-01-01'],'LISTEN-0011':['CL-01-06']}
    lessons=[]
    for e in kb['entries']:
        kid=e['id'];assert bykid[kid],f'No actual practice for {kid}'
        links=list(dict.fromkeys([byq[qid]['material_id'] for qid in bykid[kid] if byq[qid].get('material_id')]+special_contexts.get(kid,[])))
        relatedm=[m['id'] for m in mats if kid in m['knowledge_ids']]
        if kid.startswith('WRITE-') and not relatedm:
            relatedm=['CW-01'] if int(kid[-4:])<28 else ['CN-01'] if int(kid[-4:])<35 else ['CW-09']
        # Keep detailed rules, examples and errors from the actual KB; do not fabricate a new official syllabus.
        lesson={'id':kid,'title':e['nameCn'],'module':e['kb'],'level':e.get('level',1),'prerequisites':e.get('prereq',[]),'unit_ids':e.get('unitIds',[]),
            'objectives':[e['what'], '结合规则解释至少一道本课例题，分清适用条件与易错点。', f'完成本课实际提供的 {len(bykid[kid])} 道基础练习并复盘；本次学习不等于满足原知识库全部掌握标准。'], 'what':e['what'],'why':e.get('why',''),
            'rules':e.get('rules',[]),'conditions':e.get('conditions',[]),'formula':e.get('formula',''),
            'examples':e.get('examples',[]),'pitfalls':e.get('pitfalls',[]),'comparisons':e.get('vsSimilar',[]),
            'positive_examples':e.get('positives',[]),'negative_examples':e.get('negatives',[]),
            'question_ids':bykid[kid],'material_ids':links,'extension_material_ids':list(dict.fromkeys(relatedm)),
            'practice_goal':'先学讲解并分析例句，再独立提交本课练习，最后写出判断依据及需要复习的点。做完本课仅记录学习完成，不代表正式掌握达标。',
            'reflection_prompt':'回顾“'+e['nameCn']+'”：写出本次一题的判断依据，再写一个下次必须核对的条件。不要只写“粗心”或抄答案。',
            'review_plan':'第一次学完记录仍不确定的点；次日遮住解析重做错题；隔3天用不同语境检验。相同题重做记为复习，不冒充新题测评。',
            'source':'原有知识库讲解（本版纠错）＋本地原创专项练习；非官方试题，未经独立人工审校。',
            'status':'LOCAL_PRACTICE_AVAILABLE','version':VERSION,'human_reviewed':False,
            'correction_note':e.get('correction_note','')}
        if e.get('foundation_condition_revisions'):
            lesson['foundation_condition_revisions'] = copy.deepcopy(e['foundation_condition_revisions'])
            lesson['foundation_condition_version'] = e['foundation_condition_version']
            lesson['version'] = VERSION + '+' + e['foundation_condition_version']
        lessons.append(lesson)
    stats={'lesson_count':len(lessons),'question_count':len(qs),'question_types':dict(collections.Counter(q['type'] for q in qs)),
      'material_count':len(mats),'materials_by_type':dict(collections.Counter(m['type'] for m in mats)),
      'lesson_modules':dict(collections.Counter(l['module'] for l in lessons)),
      'audio_files':sum(m['type']=='listening' for m in mats),'audio_seconds':round(sum(m.get('audio_meta',{}).get('duration_seconds',0) for m in mats),2),
      'explicit_day_bindings':len(BINDINGS),'corrected_knowledge_points':len(PATCHES),'uncovered_knowledge_points':0}
    data={'meta':{'version':VERSION+'+english-foundation-conditions-20261001-v1','created':'2026-09-20','status':'AI_ORIGINAL_SELF_CHECKED','official_exam':False,'stats':stats},
          'lessons':lessons,'questions':byq,'materials':bym,'day_bindings':BINDINGS,
          'sources':[{'title':'原有知识库及长期计划','kind':'USER_PROJECT','note':'保持全部知识点与计划ID；复用已有讲解而非宣称242课全新原创。'},
          {'title':'Cambridge English Grammar Today: Clauses','url':'https://dictionary.cambridge.org/grammar/british-grammar/clauses','use':'核对分句、并列结构与主干职能，未复制练习。'},
          {'title':'British Council: Participle clauses','url':'https://learnenglish.britishcouncil.org/free-resources/grammar/c1/participle-clauses','use':'核对逻辑主语、分词并非时态标签及完成式，未复制其例句。'},
          {'title':'British Council: Defining relative clauses','url':'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/relative-clauses-defining-relative-clauses','use':'核对关系词职能与省略边界，练习另行原创。'}]}
    # The author source already carries this exact reviewed question revision.
    # Normalize only that complete object before replaying the strict old/new layer.
    from content import reading_sentence_depth as reading_revision
    if data['questions'].get(reading_revision.QID)!=reading_revision.D['question_after']:
        raise ValueError('Full build reading source question is not the exact reviewed revision')
    data['questions'][reading_revision.QID]=copy.deepcopy(reading_revision.B['question_before'])
    data=project_cause_references(data,False)
    data=project_chart_materials(data,False)
    project_materials(data,False)
    data=refresh_consistency_lessons(data,kb['entries'],fresh=True)
    from content.english_eight_patterns import project_course
    data=project_course(data,True)
    from content.english_future_past import project_course as project_future_course
    data=project_reading_course(project_structure_course(project_openings_course(project_forms_course(project_tag_course(project_future_course(data,True),True),True),True),True),True)
    data=project_inference_course(data,True)
    data=project_body_course(data,True)
    data=project_closings_course(data,True)
    data=project_speech_course(data,True)
    data=project_continuation_course(data,True)
    data=project_chart_course(data,True)
    data=project_cause_course(data,True)
    data=project_logical_course(data,True)
    data=project_opinion_course(data,True)
    data=project_relative_course(data,True)
    data=project_adverbial_course(data,True)
    data=project_noun_course(data,True)
    data=project_inversion_course(data,True)
    data=project_emphasis_course(data,True)
    data=project_passive_course(data,True)
    data=project_transitions_course(data,True)
    data=project_opening_closing_course(data,True)
    data=project_emotion_course(data,True)
    data=project_format_course(data,True)
    data=project_pitfalls_course(data,True)
    data=project_suggestion_course(data,True)
    data=project_material_bank_course(data,True)
    data=project_progression_course(data,True)
    data=project_time_course(data,True)
    data=project_order_course(data,True)
    data=project_sheet_course(data,True)
    data=project_score_course(data,True)
    data=project_schedule_course(data,True)
    data=project_preexam_course(data,True)
    data=project_timed_course(data,True)
    data=project_full_paper_course(data,True)
    data=project_real_paper_course(data,True)
    data=project_milestones_course(data,True)
    # Both complete targets have passed strict projections before either write.
    write_js('js/data/knowledgeBase.js','KNOWLEDGE_BASE',final_kb)
    write_js('js/data/courseContent.js','COURSE_CONTENT',data)
    out=ROOT/'docs/content';out.mkdir(parents=True,exist_ok=True)
    (out/'content_manifest.json').write_text(json.dumps(data['meta'],ensure_ascii=False,indent=2),encoding='utf-8')
    write_catalog(data)
    # Plain text backup for reviewing all newly authored passages without running the app.
    book=['# 原创篇章、题目与参考解析','', '原创训练材料，不是历年真题。听力为合成语音。开放题参考非唯一答案，系统不自动评分。','']
    for m in mats:
        book += ['## '+m['id']+' '+m['title'],m.get('instructions',''),'',m['body'],'']
        if m.get('scaffold'):book += ['### 写作搭建步骤']+m['scaffold']+['']
        for qid in m['question_ids']:
            q=byq[qid];book += ['### '+qid,q['prompt']]
            if q['type']=='mcq':book.extend(a+'. '+b for a,b in zip(q['option_ids'],q['options']))
            book += ['参考：'+q['answer'], '解析：'+q['explain'],'']
    (out/'原创材料与答案.md').write_text('\n'.join(book),encoding='utf-8')
    print(json.dumps(stats,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
