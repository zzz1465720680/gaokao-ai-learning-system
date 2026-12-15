"""Convert the supplied E-TEST-2026-01 Markdown package; preserve original numbering."""
import argparse
import hashlib
import json
import re
from pathlib import Path


def plain(text):
    text = re.sub(r"^\s*---+\s*$", "", text, flags=re.M)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"\1", text)
    text = re.sub(r"^\s*\*\s+", "• ", text, flags=re.M)
    text = re.sub(r"^#{1,6}\s+", "", text, flags=re.M)
    text = re.sub(r"_{10,}", "（作答区）", text)
    text = text.replace("\\$", "$").replace("`", "")
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def build(source, destination):
    stem = '2026届高三教学质量检测'
    exam_path = source / (stem + '（英语试题卷·标准测试版）.md')
    answer_path = source / (stem + '（英语参考答案与全解全析）.md')
    exam, answers = (p.read_text(encoding='utf-8-sig') for p in [exam_path, answer_path])
    keys = {int(n): a for n, a in re.findall(r'\*\*(\d+)\*\*\s*\|\s*([A-G])\s*\|', answers)}
    assert set(keys) == set(range(1, 56)), 'Incomplete objective answer table'
    details = {}
    pattern = r'^\s*\*\s+\*\*(\d+)\.\s*【答案】([^*]+)\*\*([^\n]*(?:\n(?!\s*\*\s+\*\*\d+\.|\s*---|\s*#)[^\n]*)*)'
    for m in re.finditer(pattern, answers, re.M):
        n, answer, explanation = int(m[1]), m[2].strip(), plain(m[3]).lstrip('。 \n')
        details[n] = (answer, explanation.replace('【解析】', '').strip())
    assert set(details) == set(range(21, 66)), f'Incomplete explanations: {set(range(21,66))-set(details)}'
    for n in range(21, 56):
        assert details[n][0] == keys[n], f'Answer table disagrees with explanation at {n}'
    questions = []

    def question(n, prompt, context, options=None, points=2.5):
        answer, explanation = details[n]
        q = dict(id=f'ETEST2026-01-Q{n}', type='mcq' if options else 'fill', points=points,
                 prompt=f'原卷第 {n} 题｜{prompt}', context=plain(context),
                 answer=answer, explanation=explanation)
        if options:
            q.update(options=options, option_ids=list('ABCDEFGH'[:len(options)]))
            assert answer in q['option_ids']
        else:
            choices = [x.strip() for x in answer.split('/')]
            q.update(answer=choices[0], accepted=choices[1:])
        assert q['context'] and q['explanation']
        questions.append(q)

    reading = exam.split('## 第二部分 阅读理解', 1)[1].split('### 第二节', 1)[0]
    for label, body in re.findall(r'#### ([A-D])\n([\s\S]*?)(?=\n#### [A-D]\n|\Z)', reading):
        start = re.search(r'^(2[1-9]|3[0-5])\. ', body, re.M)
        assert start
        context = body[:start.start()]
        for match in re.finditer(r'^(2[1-9]|3[0-5])\. ([\s\S]*?)(?=^(?:2[1-9]|3[0-5])\. |\Z)', body[start.start():], re.M):
            n, text = int(match[1]), match[2]
            chunks = re.split(r'^\s+([A-D])\.\s+', text, flags=re.M)
            assert chunks[1::2] == list('ABCD'), f'Wrong options: {n}'
            question(n, '阅读理解 ' + label + '篇\n' + plain(chunks[0]), context,
                     [plain(v) for v in chunks[2::2]])
    assert len(questions) == 15

    seven = exam.split('### 第二节（共5小题', 1)[1].split('## 第三部分', 1)[0]
    seven = seven[seven.index('**The Art'):]
    split = re.search(r'^A\. ', seven, re.M)
    context = seven[:split.start()]
    options = re.findall(r'^([A-G])\. (.*)', seven[split.start():], re.M)
    assert [k for k, _ in options] == list('ABCDEFG')
    for n in range(36, 41):
        question(n, f'七选五：选择填入第 {n} 空的句子（两项为多余选项）。', context,
                 [plain(v) for _, v in options])

    language = exam.split('## 第三部分 语言运用', 1)[1].split('## 第四部分', 1)[0]
    cloze = language.split('On a brisk autumn evening', 1)[1].split('### 第二节', 1)[0]
    cloze = 'On a brisk autumn evening' + cloze
    split = re.search(r'^41\. ', cloze, re.M)
    context = cloze[:split.start()]
    for m in re.finditer(r'^(4[1-9]|5[0-5])\. (.+)$', cloze[split.start():], re.M):
        parts = re.findall(r'([A-D])\.\s+(.+?)(?=\s+[A-D]\.\s+|$)', m[2].strip())
        assert [k for k, _ in parts] == list('ABCD')
        question(int(m[1]), f'完形填空：选择填入第 {m[1]} 空的最佳选项。', context,
                 [v.strip() for _, v in parts], 1)
    assert len(questions) == 35

    context = language[language.index('The Maritime Silk Road,'):]
    for n in range(56, 66):
        assert f'___{n}___' in context
        question(n, f'语法填空：填写第 {n} 空，填入1个适当的单词或括号内单词的正确形式。', context, points=1.5)

    writing = exam.split('## 第四部分 写作', 1)[1]
    writing_answers = answers.split('## 第四部分 写作指导与高分范文', 1)[1]
    answer_samples = re.findall(r'```markdown\s*([\s\S]*?)```', writing_answers)
    rubrics = re.findall(r'#### 四、高考评分档次细则[^\n]*\n([\s\S]*?)(?=#### 五)', writing_answers)
    assert len(answer_samples) == len(rubrics) == 2
    one, two = writing.split('### 第一节（满分15分）', 1)[1].split('### 第二节（满分25分）', 1)
    split = two.index('Fourteen-year-old Clara')
    story = two[split:two.index('注意：')]
    instruction = two[:split] + '\n' + two[two.index('注意：'):]
    for idx, (prompt, context, points) in enumerate([(one, '', 15), (instruction, story, 25)]):
        rubric = [plain(line) for line in rubrics[idx].splitlines() if line.startswith('*')]
        assert len(rubric) == 5
        questions.append(dict(id=f'ETEST2026-01-W{idx+1}', type='open', points=points,
                              prompt=f'原卷写作第 {idx+1} 节｜\n' + plain(prompt), context=plain(context),
                              answer=plain(answer_samples[idx]), rubric=rubric,
                              explanation='参考示例和评价要点来自用户提供的答案文件，尚未独立审校。原示例篇幅超过题干建议词数，供表达与结构参考；实际作答仍按题干的词数要求。'))
    assert len(questions) == 47 and sum(q['points'] for q in questions) == 120
    assert [q['id'] for q in questions[:45]] == [f'ETEST2026-01-Q{n}' for n in range(21,66)]
    paper = dict(subject='english', title='2026届高三第一次教学质量检测·英语笔试（E-TEST-2026-01）',
                 year=2026, kind='mock', region='未注明', minutes=100, total=120,
                 source='用户提供的“试卷与练习”资料包 E-TEST-2026-01；学校及正式出处未注明，按模拟练习收录。',
                 description='笔试47题，满分120分：阅读50、语言运用30、写作40。保留原卷21—65题及两篇写作，不含听力。建议100分钟由原卷120分钟扣除资料台账所列听力约20分钟估算。客观题自动判分80分，写作40分对照参考自评。题目及参考答案来自原材料，未独立审校。',
                 questions=questions)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(dict(schema=1, paper=paper), ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    audit = dict(source_files=[dict(path=str(p), sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in [exam_path, answer_path]],
                 questions=47, objective_questions=45, objective_points=80, writing_points=40, total=120,
                 source_answer_table_agrees=True, excluded='听力1—20题（用户选择仅收录笔试）',
                 writing_reference_words=[len(re.findall(r"\b[A-Za-z]+(?:['’\-][A-Za-z]+)*\b", sample)) for sample in answer_samples])
    destination.with_suffix('.audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps(dict(output=str(destination), questions=47, total=120), ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-dir', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    build(args.source_dir, args.output)
