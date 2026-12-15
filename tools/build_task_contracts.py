"""Explicit task bindings. Unknown tasks remain blocked; the baseline is never rewritten."""
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def load(name,var):
    text=(ROOT/'js/data'/name).read_text(encoding='utf-8')
    return json.loads(re.split(r'window\.'+var+r'\s*=\s*',text)[1].rstrip().rstrip(';'))

BINDINGS={
 'd9-b1-t0':['GRAM-0001','GRAM-0002'], 'd9-b1-t1':['GRAM-0002'],
 'd9-b1-t2':['GRAM-0201','GRAM-0202'],
 'd10-b1-t0':['GRAM-0203'], 'd10-b1-t1':['GRAM-0205','GRAM-0206','GRAM-0003'],
 'd10-b1-t2':['GRAM-0201','GRAM-0202','GRAM-0203','GRAM-0204','GRAM-0205','GRAM-0206','GRAM-0003'],
 'd11-b1-t0':['GRAM-0004'], 'd11-b1-t1':['GRAM-0005','GRAM-0006','GRAM-0007','GRAM-0008'],
 'd11-b1-t2':['GRAM-0004','GRAM-0005','GRAM-0006','GRAM-0007','GRAM-0008','GRAM-0010'],
 'd12-b1-t0':['GRAM-0011'], 'd12-b1-t1':['GRAM-0012'],
 'd12-b1-t2':['GRAM-0011','GRAM-0012'],
 'd13-b1-t0':['GRAM-0013'], 'd13-b1-t1':['GRAM-0010'],
 'd13-b1-t2':['GRAM-0010','GRAM-0013','GRAM-0004'],
 'd14-b1-t0':['GRAM-0102','GRAM-0103','GRAM-0105'], 'd14-b1-t1':['GRAM-0107'],
 'd14-b1-t2':['GRAM-0102','GRAM-0103','GRAM-0105','GRAM-0107'],
 'd16-b1-t0':['GRAM-0106'], 'd16-b1-t1':['GRAM-0114'],
 'd16-b1-t2':['GRAM-0106','GRAM-0107'],
 'd17-b1-t0':['GRAM-0108','GRAM-0109'], 'd17-b1-t1':['GRAM-0110','GRAM-0111'],
 'd17-b1-t2':['GRAM-0108','GRAM-0109','GRAM-0110','GRAM-0111','GRAM-0112'],
 'd18-b1-t0':['GRAM-0112'], 'd18-b1-t1':['GRAM-0101','GRAM-0102','GRAM-0103','GRAM-0105','GRAM-0106','GRAM-0107','GRAM-0108','GRAM-0109','GRAM-0110','GRAM-0111','GRAM-0112'],
 'd18-b1-t2':['GRAM-0113'],
}

def main():
    days=load('dailyPlans.js','DAILY_PLANS')['days']
    contracts={}
    materials=load('learningMaterials.js','TASK_MATERIALS')
    words=load('wordList.js','WORD_LIST')['words']
    word_offset=0
    for d in days:
        for b in d['blocks']:
            for t in b['tasks']:
                ids=BINDINGS.get(t['id'],[])
                kind='grammar' if ids else {'A':'vocabulary','B':'grammar','C':'reading','D':'cloze','E':'filling','F':'writing','G':'listening'}.get(b.get('module'),'external')
                gap='尚未绑定精确目标与经过审校的材料'
                if b['kind']=='vocab':gap='缺少已导入的实际词表、词义对象及学习历史'
                # These exact IDs were checked against the baseline, whose block.module is incorrectly C.
                if d['day'] in [9,11,13,17] and b['kind']=='second':kind='listening';gap='缺少音频、匹配题目与定位时间段'
                if b['kind'] in ['evening','review']:kind='review';gap='等待到期作答或对应的错题材料；空队列不占用学习时间'
                contracts[t['id']]={
                  'source_task_id':t['id'],'date':d['date'],'plan_version':'v1.0',
                  'contract_version':'2.0','objective':t['text'],'task_type':kind,
                  'knowledge_ids':ids,'prerequisites':[],'allow_diagnostic_skip':False,
                  'material_ids':[],'word_ids':[],'question_ids':[],
                  'planned_minutes':t['minutes'],'estimated_range':[0,t['minutes']],
                  'required_steps':[],'completion_condition':'all_required_outputs',
                  'grading_method':'explicit_answer_or_pending_review','review_status':'STRUCTURE_OK',
                  'generation_method':'explicit_binding' if ids else 'unbound',
                  'gap_reason':gap if not ids else '练习可试用；独立审校与退出检测尚未齐备',
                  'approved_substitution':None,'source':'Master Plan v1.0 / remediation-2026-09-16'}
                if t['id'] in materials:
                    m=materials[t['id']]
                    contracts[t['id']].update(knowledge_ids=m['knowledge_ids'],task_type=m['task_type'],
                        material_ids=m['material_ids'],content_hash=m['content_hash'],
                        review_status=m.get('review_status','STRUCTURE_OK'),
                        question_ids=[q['question_id'] for st in m['steps'] for q in st['questions']],
                        required_steps=[st['step_id'] for st in m['steps']],
                        generation_method='explicit_material',
                        gap_reason=('自有材料流程包可试用；材料由学生提供，系统不伪装真题，退出检测仍待独立审校'
                                    if m.get('source_type')=='USER_PAPER' else
                                    '原创材料可试用，待独立审校与独立退出检测'))
                if t['text']=='新词 40 个（700 基础词表）':
                    selected=words[word_offset:word_offset+40];word_offset+=40
                    contracts[t['id']].update(task_type='vocabulary',word_ids=[w['word_id'] for w in selected],
                        material_ids=['USER-PDF-BASIC700'],generation_method='explicit_word_rows',
                        required_word_count=40,gap_reason='真实词表词义复现可试用，未作为独立掌握测评' if len(selected)==40 else '700 表剩余词条不足 40；需补齐后续词表，不能凑数')
                if t['text']=='复习 80 词（错词优先）':
                    contracts[t['id']].update(task_type='vocabulary',generation_method='due_word_review',
                        max_word_count=80,material_ids=['USER-PDF-BASIC700'],
                        gap_reason='按已作答词条的到期日期、错词优先选取，最多 80 条；无到期对象时不占用学习时间')
                if t['text']=='一轮：滚动复现':
                    contracts[t['id']].update(task_type='vocabulary',generation_method='due_word_review',
                        max_word_count=12,material_ids=['USER-PDF-BASIC700'],
                        gap_reason='按已作答词条的到期日期滚动复现，6 分钟预算内最多 12 条；无到期对象时不占用学习时间')
                if t['text']=='词汇量测评（700 基础词 + 3500 核心词抽样）':
                    contracts[t['id']].update(task_type='vocabulary',generation_method='vocab_probe',
                        max_probe_count=80,material_ids=['WORDLIST-GAOKAO3500'],
                        gap_reason='3500 核心词抽样复现可试用；700 表已全部排入新词计划，为不破坏「新词未曝光」约束，抽样仅取自 3500 词库；词义复现不是标准词汇量测评')
    (ROOT/'js/data/taskContracts.js').write_text('// Generated by tools/build_task_contracts.py\nwindow.TASK_CONTRACTS = '+json.dumps(contracts,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
    print('Explicit bindings:',len(BINDINGS),'Total task contracts:',len(contracts))
if __name__=='__main__':main()
