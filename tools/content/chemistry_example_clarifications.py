"""Recovered from parent-visible full source and reviewed later specifications.
Reconstruction: not asserted byte-identical to the lost latest file.
"""
from copy import deepcopy
import re
CLARIFICATIONS = (
 {'knowledge_id':'CHEM-STRC-0024','example_index':0,'question_id':'CHEM-STRC-0024-APPLY-1',
 'previous_source_prompt':'【原创母题】某立方晶胞甲粒子占八个顶点，乙粒子只占体心，求式量比。',
 'source_prompt':'【原创母题】某立方晶胞中，甲粒子占八个顶点，乙粒子只占体心。求晶胞内甲、乙粒子的数目比，并写出最简组成式。',
 'answer':r'甲贡献$8/8=1$，乙贡献1，因此数量比一比一，化学式可表示为$\mathrm{AB}$；图上九个球不是九个独占粒子。',
 'reason':'把所求量明确为粒子数目比和最简组成式；式量涉及质量，不能只由晶胞位置确定。原计数过程与参考答案保持。'},
 {'knowledge_id':'CHEM-STRC-0026','example_index':1,'question_id':'CHEM-STRC-0026-APPLY-2',
 'previous_source_prompt':r'【原创变式】若同样$a,M,N_A$下实测密度为$3.125\,\mathrm{g\,cm^{-3}}$，反推每晶胞原子数。',
 'source_prompt':r'【原创变式】另一假想立方金属晶体，暂不预设堆积类型。其$M=60\,\mathrm{g\,mol^{-1}}$、$a=400\,\mathrm{pm}$，取$N_A=6.0\times10^{23}\,\mathrm{mol^{-1}}$，实测密度为$3.125\,\mathrm{g\,cm^{-3}}$。反推每晶胞原子数。',
 'answer':r'$Z=ρN_Aa^3/M=2$，符合体心立方常规晶胞的计数线索，但仍须结构证据确认，不能仅凭密度断言唯一结构。',
 'reason':'明确变式只沿用原例的边长、摩尔质量和阿伏加德罗常数数值，不沿用面心立方的结构条件；由密度反推计数仍需结构证据才能判断堆积类型。原参考答案保持。'},
 {'knowledge_id':'CHEM-EXPT-0012','example_index':0,'question_id':'CHEM-EXPT-0012-APPLY-1',
 'previous_source_prompt':r'【原创母题】滴定$25.00\,\mathrm{mL}$亚铁样品耗$20.00\,\mathrm{mL}$、$0.02000\,\mathrm{mol\,L^{-1}}$高锰酸钾，求亚铁浓度。',
 'source_prompt':r'【原创母题】在足量酸性介质中，高锰酸根还原为$\mathrm{Mn^{2+}}$，且无其他还原剂干扰。滴定$25.00\,\mathrm{mL}$亚铁样品耗$20.00\,\mathrm{mL}$、$0.02000\,\mathrm{mol\,L^{-1}}$高锰酸钾，求亚铁浓度。',
 'answer':r'高锰酸根为$0.0004000$摩尔，对应亚铁$0.002000$摩尔，原浓度$0.08000\,\mathrm{mol\,L^{-1}}$，前提为足量酸且无其他还原剂。',
 'reason':'补明原解析使用的酸性介质、锰还原产物与无其他还原剂条件；电子当量取决于还原产物，必要条件应在解题前可见。原参考答案保持。',
 'revision_version':'chemistry-experiment-prompts-20261001-v1','context_revision_version':'chemistry-experiment-context-20261001-v1','context_reason':'本题沿用的母题已补明酸性介质、锰产物与无其他还原剂条件，本题题干与参考答案保持。'},
 {'knowledge_id':'CHEM-EXPT-0017','example_index':0,'question_id':'CHEM-EXPT-0017-APPLY-1',
 'previous_source_prompt':'【原创母题】水相100毫升含目标物6.0毫摩尔，分配系数3，用50毫升有机溶剂一次萃取，水相剩余多少？',
 'source_prompt':r'【原创母题】两不互溶的水相和有机相中，目标物不反应、不电离；达到分配平衡时$K_D=c_o/c_w=3$，其中$c_o$为有机相浓度，$c_w$为水相浓度，两相体积近似不变。水相100毫升含目标物6.0毫摩尔，用50毫升新鲜有机溶剂一次萃取，水相剩余多少？',
 'answer':r'剩余比例$100/(100+3\times50)=0.40$，剩$2.4$毫摩尔，有机相转入$3.6$毫摩尔。体积单位只需在比值中统一。',
 'reason':'补明分配系数是有机相浓度与水相浓度之比，以及原解析使用的理想分配条件；反向理解系数会得到不同结果。原参考答案保持。',
 'revision_version':'chemistry-experiment-prompts-20261001-v1','context_revision_version':'chemistry-experiment-context-20261001-v1','context_reason':'本题沿用的母题已补明分配系数方向与理想分配条件，本题题干与参考答案保持。'},
 {'knowledge_id':'CHEM-FLOW-0004','example_index':0,'question_id':'CHEM-FLOW-0004-APPLY-1',
 'previous_source_prompt':r'【原创母题】25摄氏度，题给$K_{\mathrm{sp}}[\mathrm{M(OH)_2}]=1.0\times10^{-16}$。要求滤液中$\mathrm{M^{2+}}$不超过$1.0\times10^{-6}\,\mathrm{mol\,L^{-1}}$，忽略其他作用，至少需要多大的酸碱度？',
 'source_prompt':r'【原创母题】25摄氏度，用$\mathrm{M(OH)_2}$沉淀去除金属杂质，达到平衡时仍有该固体存在。题给$K_{\mathrm{sp}}[\mathrm{M(OH)_2}]=1.0\times10^{-16}$。要求随后滤液中$\mathrm{M^{2+}}$不超过$1.0\times10^{-6}\,\mathrm{mol\,L^{-1}}$，忽略其他作用，至少需要多大的pH？',
 'answer':r'在有固相的平衡近似下，$c^2(\mathrm{OH^-})\ge10^{-16}/10^{-6}=10^{-10}$，所以$c(\mathrm{OH^-})\ge10^{-5}\,\mathrm{mol\,L^{-1}}$，即$\mathrm{pOH}\le5$、$\mathrm{pH}\ge9$。不能把最初出现浑浊对应的浓度作为规定残留浓度。',
 'reason':'补明原解析使用的固相共存溶解平衡；若样品初始浓度已经低于标准且没有该固相，不能把由溶度积求得的界限当作该样品必需的最低pH。原参考答案保持。',
 'revision_version':'chemistry-flow-prompts-20261001-v1','context_revision_version':'chemistry-flow-context-20261001-v1','context_reason':'相关母题已补明固相共存的平衡前提，本题自己给定的窗口判据与参考答案保持。'},
 {'knowledge_id':'CHEM-FLOW-0009','example_index':1,'question_id':'CHEM-FLOW-0009-APPLY-2',
 'previous_source_prompt':'【原创变式】氯碱装置中若阳极氯气进入阴极碱液，会发生什么使产品组成改变的反应？为什么不能仅以“隔开两个电极”解释膜的作用？',
 'source_prompt':'【原创变式】本题按常温、稀碱条件分析。氯碱装置中若阳极氯气进入阴极碱液，会发生什么使产品组成改变的反应？为什么不能仅以“隔开两个电极”解释膜的作用？',
 'answer':r'题设常温稀碱条件下有$\mathrm{Cl_2+2OH^-\rightarrow Cl^-+ClO^-+H_2O}$，会消耗目标碱并产生新的组分。膜的作用还涉及维持离子导电、控制迁移和限制产物交叉，不只是机械地分开电极；装置中气体的安全隔离同样必要。',
 'reason':'原解析使用常温稀碱模型，现把这一前提放到题干中；反应产物与条件有关，不能把该式无条件套到所有氯碱工况。原参考答案保持。','revision_version':'chemistry-flow-prompts-20261001-v1'},
 {'knowledge_id':'CHEM-BASE-0015','example_index':0,'question_id':'CHEM-BASE-0015-APPLY-1',
 'previous_source_prompt':'【原创母题】向含0.10摩尔碳酸钠的溶液缓慢滴入0.15摩尔强酸，假定分步计量，生成多少二氧化碳？',
 'source_prompt':'【原创母题】向含0.10摩尔碳酸钠的溶液缓慢滴入含0.15摩尔HCl的盐酸，假定分步计量，生成多少二氧化碳？',
 'answer':'第一阶段消耗0.10摩尔氢离子形成0.10摩尔碳酸氢根；剩余0.05摩尔氢离子使0.05摩尔碳酸氢根放出二氧化碳，因此气体为0.05摩尔，还剩0.05摩尔碳酸氢根。',
 'reason':'强酸不等于一元酸。明确HCl以给出原解使用的0.15摩尔氢离子计量量；保留滴加方向、分步模型和原数值解。',
 'revision_version':'chemistry-acid-equivalents-20261001-v1','context_revision_version':'chemistry-acid-equivalents-context-20261001-v1','context_reason':'相关母题已明确盐酸中HCl的量，本题自身也明确同一氢离子计量条件，反向滴加与及时逸出模型保持。'},
 {'knowledge_id':'CHEM-BASE-0015','example_index':1,'question_id':'CHEM-BASE-0015-APPLY-2',
 'previous_source_prompt':'【原创变式】将上述0.10摩尔碳酸钠缓慢加入0.15摩尔强酸，充分反应并让气体及时逸出，气体量相同吗？',
 'source_prompt':'【原创变式】将上述0.10摩尔碳酸钠缓慢加入含0.15摩尔HCl的盐酸，充分反应并让气体及时逸出，气体量相同吗？',
 'answer':'不相同。在酸起初过量的区域，每摩尔碳酸根耗2摩尔氢离子，酸可使0.075摩尔碳酸根变为气体，余0.025摩尔碳酸根。结论依赖题给滴加与逸出模型，不能无条件推广到密闭平衡。',
 'reason':'明确酸提供的氢离子计量量，避免把多元酸分子数无条件当作氢离子数；原滴加、充分反应与及时逸出条件和数值解保持。','revision_version':'chemistry-acid-equivalents-20261001-v1'}
)
def clean(value):
    return re.sub(r'^【[^】]+】', '', value).strip()
def revision(spec):
    return {'version':spec.get('revision_version','chemistry-structure-prompts-20261001-v1'),'date':'2026-10-01','previous_prompt':clean(spec['previous_source_prompt']),'reason':spec['reason'],'answers_changed':False,'human_reviewed':False}
def apply_chemistry_example_clarifications(subject,cards):
    if subject!='chemistry': return []
    pending=[]
    for spec in CLARIFICATIONS:
        kid,index=spec['knowledge_id'],spec['example_index']
        matches=[c for c in cards if c.get('id')==kid]
        if len(matches)!=1: raise ValueError(kid+': expected exactly one source card')
        examples=matches[0].get('examples')
        if not isinstance(examples,list) or len(examples)<=index or not isinstance(examples[index],dict): raise ValueError(kid+': missing source example')
        e=examples[index]
        if e.get('zh') not in (spec['previous_source_prompt'],spec['source_prompt']) or e.get('analysis')!=spec['answer']: raise ValueError(kid+': unfamiliar example prompt or answer; no changes applied')
        expected=revision(spec)
        if e.get('content_revision') is not None and e['content_revision']!=expected: raise ValueError(kid+': conflicting example revision; no changes applied')
        if e['zh']==spec['previous_source_prompt'] and e.get('content_revision') is not None: raise ValueError(kid+': revision does not match old example')
        pending.append((e,spec,e['zh']==spec['previous_source_prompt']))
    audit=[]
    for e,spec,changed in pending:
        previous=e['zh']
        if changed:
            e['zh']=spec['source_prompt']; e['content_revision']=deepcopy(revision(spec))
        audit.append({'id':spec['question_id']+'-SOURCE-PROMPT-v1','card_id':spec['knowledge_id'],'question_id':spec['question_id'],'field':'examples['+str(spec['example_index'])+'].zh','method':'post_load_exact_match','original_value':previous,'corrected_value':spec['source_prompt'],'applied':changed,'reason':spec['reason'],'answer_changed':False,'human_reviewed':False})
    return audit
def carry_chemistry_revision(question,example,first_example,index):
    if example.get('content_revision'): question['content_revision']=deepcopy(example['content_revision'])
    if index and first_example.get('content_revision'):
        spec=next((item for item in CLARIFICATIONS if item['knowledge_id']==question['knowledge_id'] and item['example_index']==0),{})
        old_context='同课基础情境：'+first_example['content_revision']['previous_prompt']
        if old_context!=question['context']:
            notice=question.setdefault('content_revision',{'version':spec.get('context_revision_version','chemistry-structure-context-20261001-v1'),'date':'2026-10-01','kind':'context','previous_prompt':question['prompt'],'reason':spec.get('context_reason','相关母题中的所求量已澄清，本题题干与参考答案保持。'),'answers_changed':False,'human_reviewed':False})
            notice['previous_context']=old_context
