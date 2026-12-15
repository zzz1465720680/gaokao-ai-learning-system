"""Small original trial pack. No human/official review is claimed.

Batch 2（2026-09-20）：为 Day 2–18 的未绑定任务补充两类材料包：
  1. USER_PAPER 流程包——摸底、诊断、真题句例、素材本、达标线类任务。系统不提供、
     不伪装真题；学生用自有试卷完成，系统只结构化记录来源、用时、归因与产出。
  2. 原创续写题目包——d2-b1-t2 / d7-b1-t1，AI 原创、标注非真题、待独立审校。
"""
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[1]
def q(i,kid,prompt,options,answer,explain):
 return dict(id=i,question_id=i,version='1',family_id=i,knowledge_id=kid,primary_knowledge_id=kid,type='mcq',prompt=prompt,options=options,answer=answer,explain=explain,source='AI_GENERATED:2026-09-16',verification_status='STRUCTURE_OK',purpose='PRACTICE')
def step(title,kind,minutes,content=None,questions=None):
 return dict(title=title,step_type=kind,estimated_minutes=minutes,content=content or [],questions=questions or [],tier='core',status='READY',completion_condition='all_questions_answered' if questions else 'read')
def passage(title,body):return dict(type='passage',title=title,body=body,source='AI 原创练习，2026-09-16；非真题；待独立审校')

p1='''When the library in Oak Street changed its opening hours, Lena expected fewer visitors. It now opened an hour later on weekdays but stayed open until eight in the evening. For the first week, she counted people at the door. Morning visits fell, while evening visits rose sharply. The total was slightly higher than before.
Lena asked several visitors why they came. A nurse said she could finally borrow books after her shift. A father brought his daughter after dinner because their flat was too noisy for homework. However, an older reader disliked waiting until ten in the morning. Lena included his view in her report rather than treating the higher total as proof that everyone benefited.
The library decided to keep the evening hours for another month and offer one early-opening morning each week. Staff would compare attendance again before making a permanent change.'''
p2='''A school gardening club wanted to reduce the water used in its vegetable beds. Instead of buying new equipment immediately, the members covered half the beds with dry leaves and left the other half uncovered. The beds grew the same plants and received the same amount of sunlight. Each afternoon, students checked the soil and watered only when it felt dry.
After three weeks, the covered beds had needed water on fewer days. But the students noticed that one covered bed lay beside a leaking tap. They removed that bed from their comparison and repeated the trial. The remaining results still suggested that the leaf cover helped the soil retain moisture.
Their teacher praised the decision to investigate the leak. A useful experiment, she said, was one that could reveal a mistake in your first explanation. The club published both the first results and the corrected comparison on its noticeboard.'''
reading=[step('阅读材料一：开放时间调整','passage',7,[passage('A library experiment',p1)]),step('材料一：定位证据并判断','practice',4,questions=[
 q('Q-READ-TRIAL-01','READ-0001','Which change made it easier for the nurse to visit?',['Earlier weekday mornings','Later evening closing','Shorter working shifts','A quieter homework room'],'Later evening closing','第二段 after her shift 对应晚上延长开放；其他选项分别与实际时间、工作安排或另一位访客有关。'),
 q('Q-READ-TRIAL-02','READ-0012','Why did Lena include the older reader’s view?',['To show that more visits did not mean everyone benefited','To prove that total attendance fell','To recommend closing in the evening','To explain why nurses disliked the change'],'To show that more visits did not mean everyone benefited','第二段最后一句明确区分总体人数与个体体验。人数并未下降；其余推断无依据。')]),
 step('阅读材料二：节水实验','passage',7,[passage('Checking the evidence',p2)]),step('材料二：比较与推断','practice',4,questions=[
 q('Q-READ-TRIAL-03','READ-0001','Why was one covered bed removed from the comparison?',['Its plants were different','It received extra water from a leak','It received less sunlight','Its leaves had blown away'],'It received extra water from a leak','第二段说明旁边水龙头漏水，形成额外水源；其他条件没有在文中出现。'),
 q('Q-READ-TRIAL-04','READ-0012','What did the teacher mainly value?',['Buying better equipment','Publishing only successful results','Checking an alternative explanation','Finishing the experiment quickly'],'Checking an alternative explanation','教师强调能发现原解释中的错误。调查漏水是在排查混杂因素，其余选项无支持或与公开两次结果矛盾。')])]
cloze_body='''On the first morning of the school repair club, Ben arrived with a broken radio. He expected the volunteer, Mrs Chen, to fix it while he watched. Instead, she handed him a notebook and asked him to record what happened when he turned it on. The light appeared, but there was no sound. Ben wrote “battery problem”. Mrs Chen asked what evidence supported that idea. He had none, so he crossed it out and wrote “not sure” (1) ___.
They checked the speaker cable together and found a loose connection. When Ben held it in place, the radio played. He wanted to glue the cable immediately, (2) ___ Mrs Chen asked him to turn off the power first. After the repair, Ben tested the radio several times. This time he could (3) ___ why it worked.
The following week, a younger student brought a broken lamp. Ben did not take it from her. He offered her the notebook and waited while she described the problem. He had learned that helping someone meant giving them a way to (4) ___, not simply doing everything for them.'''
cloze=[step('先通读：人物目标与行动变化','passage',5,[passage('The repair club',cloze_body)]),step('联系上下文填空','practice',10,questions=[
 q('Q-CLOZE-TRIAL-01','CLOZE-0001','空 (1)：He had none, so he crossed it out and wrote “not sure” ___.',['instead','too','again','outside'],'instead','删去无证据的判断，改写“不确定”，是替换关系 instead；too 表追加，again 表重复，outside 不合语义。'),
 q('Q-CLOZE-TRIAL-02','CLOZE-0004','空 (2)：He wanted to glue the cable immediately, ___ Mrs Chen asked him to turn off the power first.',['so','but','or','for'],'but','立即粘接与先断电之间构成转折；so/for 会把两者误连为因果，or 是选择。'),
 q('Q-CLOZE-TRIAL-03','CLOZE-0008','空 (3)：This time he could ___ why it worked.',['explain','forget','hide','change'],'explain','前文排查并重复测试使他能够解释原因，其他动词不服务于学习目标。'),
 q('Q-CLOZE-TRIAL-04','CLOZE-0001','空 (4)：giving them a way to ___, not simply doing everything for them.',['learn','wait','leave','pay'],'learn','整篇从代修期待到自己观察推理，再帮助他人独立解决问题，主题是学会方法，而非等待或付费。')]),
 step('回看：写出一次判断所用的前后文证据','record',4,[dict(type='gap',mode='REFLECTION',label='选择一个空，写出证据和排除干扰项的理由',required=True)])]
prompt='''你是学校英语社成员李华。英语社将在周五下午四点在图书馆举行旧书交换活动，请给交换生 Alex 写一封约 80 词的邀请邮件。说明活动目的、时间地点、需要携带的物品，并邀请他参加。此为原创练习，字数和量表是练习设置，不声称等同官方评分。'''
writing=[step('审题与初稿','mini_task',10,[dict(type='text',title='邀请邮件',body=prompt),dict(type='gap',mode='WRITE',label='初稿：写出完整邮件',required=True)]),
 step('按维度反馈并修改','rewrite',7,[dict(type='rubric',title='练习量表（待教师评价）',items=['目的清晰：邀请交换生参加旧书交换','要点完整：时间、地点、活动目的、需带的书','组织连贯：开头邀请，主体信息，结尾期待回复','语言准确：检查时态、主谓一致与拼写']),dict(type='gap',mode='REFLECTION',label='引用初稿中的一句，指出具体问题与修改理由',required=True),dict(type='gap',mode='REWRITE',label='修改稿：保留初稿后，写出修改版本',required=True)]),
 step('迁移：换一个交际场景','imitation',3,[dict(type='text',body='改为邀请 Alex 参加周六上午九点在操场举行的义卖活动。用 2—3 句改写邀请核心信息，说明所得款项用于购买班级图书。'),dict(type='gap',mode='WRITE',label='新的邀请核心段落',required=True)])]
pack={
 'd4-b2-t0':dict(knowledge_ids=['READ-0001','READ-0012'],task_type='reading',steps=reading),
 'd4-b1-t2':dict(knowledge_ids=['CLOZE-0001','CLOZE-0004','CLOZE-0008'],task_type='cloze',steps=cloze),
 'd2-b1-t1':dict(knowledge_ids=['WRITE-0008'],task_type='writing',steps=writing)
}

# ---------- Batch 2：USER_PAPER 流程包（自有材料，不伪造真题） ----------
PAPER_NOTE='材料来源：使用你自己的试卷（USER_PAPER 模式）。系统不提供、也不伪装真题；原始材料留在你手里，系统只记录来源、过程与产出。'

def paper_pack(knowledge_ids,minutes,prep_title,prep_body,record_label,reflect_label,reflect_items,task_type='external'):
 m1=max(1,round(minutes*0.2));m2=max(1,round(minutes*0.6));m3=max(1,minutes-m1-m2)
 steps=[
  step(prep_title,'setup',m1,[dict(type='text',title=prep_title,body=prep_body),dict(type='note',body=PAPER_NOTE)]),
  step('限时作答，记录来源与用时','record',m2,[dict(type='gap',mode='USER_PAPER',label=record_label,required=True)]),
  step('对答案、归因并登记','summary',m3,[dict(type='list',title='登记要求',items=reflect_items),dict(type='gap',mode='REFLECTION',label=reflect_label,required=True)])]
 return dict(knowledge_ids=knowledge_ids,task_type=task_type,steps=steps,source_type='USER_PAPER',
             review_note='流程包：不含自创题目；步骤与规则说明按对应知识卡核对。')

READ_PREP_BASE='按 READ-0022 阅读限时提速的流程：先读题干划关键词，再回原文定位（先题后文）；单题超过 90 秒先标记后跳，不在单题上止损。'
READ_REFLECT=['记录每篇的用时与正确数（正确率、用时两条曲线的数据点）',
 '影响理解的生词逐句查清，写进词汇区并标注来源（试卷名与页码）',
 '错题按干扰项类型归因：张冠李戴 / 程度扩大 / 无中生有 / 正反混淆']

pack['d2-b1-t0']=paper_pack(['STRAT-0001','STRAT-0002','COMP-0002'],90,
 '整卷限时诊断：预案与时间分配',
 '用一套你自己的完整试卷完成客观题部分（110 分）。开考前先在试卷顶部写下各题型起止时间的预案（按 120 分钟节奏：阅读约 43 分钟、完形 15 分钟、语法填空约 15 分钟、其余留给七选五与机动）；预案依据 STRAT-0001 的 120 分钟时间分配与 STRAT-0002 的答题顺序取舍，先定取舍规则再动笔。',
 '记录：试卷来源、实际起止时间、各题型实际用时',
 '逐题型写出实际用时与预案的差距，并登记错题',
 ['每道错题写错因标签（词汇 / 语法 / 定位 / 理解 / 速度）并标注考点编号或手册章节',
  '蒙对的题也要标记出来，下一轮优先归因',
  '试卷原件妥善保存，后续归因与重做都使用同一套卷'])

for _key,_min in [('d2-b2-t0',60),('d3-b2-t0',60),('d5-b2-t0',60),('d6-b2-t0',60),('d7-b2-t0',60),
                  ('d10-b2-t0',36),('d12-b2-t0',36),('d14-b2-t0',36),('d16-b2-t0',36),('d18-b2-t0',36)]:
 _prep=(READ_PREP_BASE+'选用你自有试卷中的 2 篇阅读理解，做完后逐句回看，把影响理解的生词查清。'
        if _min==60 else
        '限时 7 分钟/篇完成 2 篇你自有试卷中的阅读。'+READ_PREP_BASE+'做完后逐句查生词，把影响理解的词查清并记录。')
 pack[_key]=paper_pack(['READ-0022'],_min,'阅读摸底：限时与流程',_prep,
  '记录：试卷来源、每篇实际用时、正确题数', '写出每篇的用时与正确率，并说明最耗时的一道题卡在哪里', READ_REFLECT)

pack['d7-b1-t0']=paper_pack(['READ-0022','CLOZE-0001'],60,
 '阅读 + 完形摸底：双流程计时',
 '用自有试卷完成阅读 2 篇 + 完形 1 篇，全部计时。阅读按先题后文；完形按 CLOZE-0001 三步法执行：3 分钟通读抓主题（主人公是谁 / 发生了什么 / 情感基调）→ 逐题在原文找线索（复现、逻辑、情感、搭配）→ 带答案通读检查逻辑。',
 '记录：试卷来源、阅读与完形分别的用时与得分',
 '写出完形三步法是否完整执行，以及跳步的位置',
 ['阅读错题按干扰项类型归因；完形错题标注所缺线索类型（复现 / 逻辑 / 情感 / 搭配）',
  '记录通读环节抓到的主题一句话（人 + 事 + 基调）',
  '生词与熟词生义登记进词汇区'])

pack['d8-b1-t0']=paper_pack(['FILL-0014','GRAM-0201'],80,
 '本周达标测试：语法填空 + 从句',
 '本周达标线：语法填空 ≥12/15；从句专项 ≥80%。使用自有试卷的语法填空（15 空）限时 10 分钟完成；从句练习 20 题按普通限时完成。按 FILL-0014 的要求，每道错题必须标注考点编号（时态 / 语态 / 非谓语 / 连接词等），不能只写正确答案。',
 '记录：试卷来源、语法填空得分（/15）、从句正确率（/20）、两项用时',
 '写出两项是否达标，未达标的项写明要回读的流程名称',
 ['语法填空每空标注考点编号',
  '从句错题区分：关系词选择错 / 从句缺状语误用 that / 主谓一致错',
  '把未达标考点写进下周预习（d8-b2-t0）'])

pack['d15-b1-t0']=paper_pack(['GRAM-0112','FILL-0014'],80,
 '本周达标测试：非谓语 + 语法填空',
 '本周达标线：非谓语 25 题 ≥80%；语法填空 ≥12/15。非谓语错题按 GRAM-0112 三步流程复盘：① 数谓语 ② 判主动被动 ③ 判目的；语法填空限时 10 分钟/篇并标注考点编号。',
 '记录：试卷来源、非谓语正确率（/25）、语法填空得分（/15）、用时',
 '写出两项是否达标，并按三步流程说明非谓语错题卡在哪一步',
 ['非谓语每道错题标注卡住的步骤（数谓语 / 主动被动 / 目的）',
  '语法填空每空标注考点编号',
  '未达标考点写进下周预习'])

pack['d9-b1-t3']=paper_pack(['GRAM-0001','GRAM-0002'],25,
 '真题句例对照分析：句子成分',
 '从你做过的试卷中挑 6 个长句（含从句或插入语的优先）。按 GRAM-0002 的方法逐句标注：先圈谓语动词，再定主语，最后保留主干必需成分（宾语 / 表语 / 补足语）；并用 GRAM-0001 的五种基本句型判断每句句型。',
 '抄写或粘贴 6 个句子，标注来源（试卷名 / 页码）',
 '写出每句的谓语、主干与句型判断结果，以及卡壳点',
 ['每句必须先数谓语再标主干，不允许凭语感跳步',
  '从句套从句的句子先拆第一层',
  '拿不准的成分标问号，留到晚间错题整理（d9-b3-t0）核对'])

pack['d11-b1-t3']=paper_pack(['GRAM-0004','GRAM-0010'],25,
 '真题句例分析：时态标注',
 '从试卷中挑 6 个含时态标志词或多个动作先后的句子。先圈标志词（since / by the time / so far / over the past 等），再按 GRAM-0004 的时间轴定位时态；多动作句子用 GRAM-0010 的混合判断流程核对先后关系。',
 '抄写或粘贴 6 个句子，标注来源（试卷名 / 页码）',
 '写出每句的标志词、时态判断与依据',
 ['每个时态判断必须能指出时间参照点',
  '「过去的过去」类句子先写出两个动作的先后顺序再判断',
  '拿不准的句子标问号，留到错题整理核对'])

pack['d14-b1-t3']=paper_pack(['GRAM-0102','GRAM-0103','GRAM-0105','GRAM-0112'],25,
 '真题句例分析：非谓语与不定式功能',
 '从试卷中挑 6 个含非谓语的句子。每句按 GRAM-0112 三步流程判断（数谓语 → 判主动被动 → 判目的），不定式再按 GRAM-0102 / GRAM-0103 区分功能（主语 / 表语 / 宾语 / 目的状语），并用 GRAM-0105 确认是否为结果状语（only to do）。',
 '抄写或粘贴 6 个句子，标注来源（试卷名 / 页码）',
 '写出每句的三步判断过程与不定式功能',
 ['先数谓语再动手，防止「一句两谓语」',
  '每个非谓语写出逻辑主语',
  '拿不准的句子标问号，留到错题整理核对'])

pack['d17-b1-t3']=paper_pack(['GRAM-0108','GRAM-0109','GRAM-0110'],25,
 '真题句例分析：分词语态判定',
 '从试卷中挑 6 个含分词的句子（定语或状语均可）。先找逻辑主语，再按主动 / 被动与进行 / 完成判定 doing 或 done：主动进行用 doing（GRAM-0108 / GRAM-0110），被动或完成用 done（GRAM-0109 / GRAM-0111 同理）。',
 '抄写或粘贴 6 个句子，标注来源（试卷名 / 页码）',
 '写出每句的逻辑主语、语态判断与分词形式',
 ['每个分词先写逻辑主语再判语态',
  '定语与状语分别标注，注意还原成定语从句验证',
  '拿不准的句子标问号，留到错题整理核对'])

for _key in ['d10-b2-t1','d12-b2-t1','d14-b2-t1','d16-b2-t1','d18-b2-t1']:
 pack[_key]=dict(knowledge_ids=['WRITE-0033'],task_type='external',source_type='USER_PAPER',
  review_note='流程包：不含自创题目；归档规则来自 WRITE-0033 知识卡。',
  steps=[step('素材本四类归档规则','explanation',6,[dict(type='list',title='WRITE-0033 四类归档',
    items=['动作类：核心动作 + 身体部位 / 工具 + 环境反应的表达',
     '情感类：直接情绪词与身体化的情感描写（hands trembled / heart pounded）',
     '环境类：环境反应句（wind howling / rain pouring），用于烘托',
     '升华类：结尾点题句。每类单独分区，标注来源与可套用场景（每周背诵 15 句）'])]),
   step('摘句入本','mini_task',18,[dict(type='gap',mode='REFLECTION',
    label='从本日精读中摘 3 个好句：每句标注类型（动作 / 情感 / 环境 / 升华）+ 来源（试卷与页码）+ 可套用场景',required=True)])])

pack['d4-b1-t0']=dict(knowledge_ids=['WRITE-0033'],task_type='external',source_type='USER_PAPER',
 review_note='流程包：不含自创题目；分区规则与 WRITE-0033 知识卡核对。',
 steps=[step('三本的用途与分区','explanation',20,
   [dict(type='text',title='三本体系',body='错题本：按「错因标签 + 考点编号」登记，红标优先重做；素材本：按 WRITE-0033 四类分区（动作 / 情感 / 环境 / 升华）；辨析组本：每组一个辨析主题，收录成员词与例句。'),
    dict(type='list',title='素材本分区（WRITE-0033）',items=['动作类','情感类','环境类','升华类——每类单独分区，标注来源与可套用场景'])]),
  step('建立分区并填写首页','mini_task',30,[dict(type='gap',mode='REFLECTION',
   label='写出三本的分区结构：错题本的登记栏目、素材本的四个分区、辨析组本的组名与成员词（各至少 1 组）',required=True)])])

# ---------- Batch 2：原创续写题目包（AI 原创，非真题，待独立审校） ----------
CONT_NOTE='本题为 AI 原创练习（2026-09-20），非真题；字数与量表是练习设置，不声称等同官方评分，待独立审校。'

def continuation_pack(knowledge_ids,minutes,story_body,para1,para2,rubric_title,rubric_items,plan_label,plan_hint,reflect_label):
 steps=[
  step('审题：六要素划线与两段设计','mini_task',8,
   [dict(type='text',title='续写任务（读后续写，两段，每段约 75 词）',body='通读下面给出的原文段，然后以所给段首句续写两段。'+CONT_NOTE),
    passage('Story so far',story_body),
    dict(type='list',title='两个段首句',items=['Paragraph 1: '+para1,'Paragraph 2: '+para2]),
    dict(type='gap',mode='REFLECTION',label=plan_label+plan_hint,required=True)]),
  step('限时续写（每段约 75 词）','mini_task',16,
   [dict(type='gap',mode='WRITE',label='Paragraph 1：'+para1+' ……',required=True),
    dict(type='gap',mode='WRITE',label='Paragraph 2：'+para2+' ……',required=True)]),
  step('对照量表自查','rewrite',6,
   [dict(type='rubric',title=rubric_title,items=rubric_items),
    dict(type='gap',mode='REFLECTION',label=reflect_label,required=True)])]
 return dict(knowledge_ids=knowledge_ids,task_type='writing',steps=steps)

pack['d2-b1-t2']=continuation_pack(['WRITE-0028','WRITE-0029'],30,
 'Emma had spent the whole week baking for the school charity sale, using her grandmother\'s honey-cookie recipe. She had promised the class committee thirty boxes, and this year the money would buy new sports equipment for a village school. On Friday morning she carried the boxes to school through light rain, humming. But when she opened a box to tidy the display at her stall, her heart sank: the cookies inside had gone soft and lost their shape. The sale would start in ten minutes. Beside her, her classmate Leo was setting out his lemon tea, and he glanced at the open box but said nothing.',
 'Emma stared at the ruined cookies, her cheeks burning.',
 'By noon, their joint stall had a new sign.',
 '情节量表（对应 WRITE-0028 / WRITE-0029）',
 ['情节承接：第 1 段从「软掉的饼干」这个矛盾出发，尝试解决办法并出现波折或转机',
  '悬念保留：第 1 段不能把矛盾全部解决，把悬念交给第 2 段（WRITE-0029 规则）',
  '人物一致：Emma 与 Leo 的行为符合原文性格，不新增人物、不切换场景',
  '伏笔回收：第 2 段回收「祖母的配方」「乡村学校的体育器材」等原文信息',
  '情感落点：结尾有明确的情感或主题落点（合作 / 诚信 / 互助）',
  '语言自查：时态一致、主谓一致、无拼写硬伤'],
 '两段设计（先想清楚再动笔）：',
 '写出第 1 段「尝试与波折」如何展开、第 2 段「解决与升华」落在哪；对照 WRITE-0029 检查是否留了悬念、是否回收伏笔。',
 '引用你续写中的一句，说明它回收了哪个伏笔，或把情感落在了哪里')

pack['d7-b1-t1']=continuation_pack(['WRITE-0028','WRITE-0030'],30,
 'Daniel\'s group was the last to leave the campsite on the second morning of the school hike. The map showed a short cut over the ridge, and although the teacher had told everyone to stay together, Daniel raced ahead to prove he was the fastest. By ten o\'clock the fog was so thick that he could not see the path markers. His phone had no signal, and the only sound was water running somewhere below. He shouted, but the fog swallowed his voice. Then he remembered the whistle in the first-aid kit at the bottom of his bag.',
 'Daniel took out the whistle and blew three long blasts.',
 'Back at the campsite, the teacher was waiting with hot soup.',
 '情节与描写量表（对应 WRITE-0028 / WRITE-0030）',
 ['情节承接：第 1 段从吹哨求助展开，尝试与波折并存，第 1 段不完成获救',
  '动作链（WRITE-0030）：至少两处「核心动作 + 身体反应 + 环境反应」的组合，如 fingers numb / fog pressing closer',
  '精确动词：用一个具体动词替代泛化表达（不出现 ran fast / very scared 一类空泛句）',
  '人物一致：不新增人物，不切换场景；救援由 Daniel 的行动触发，不空降巧合',
  '情感落点：第 2 段回到营地后有一处冷静的情感收束',
  '语言自查：时态一致、主谓一致、无拼写硬伤'],
 '两段设计（先想清楚再动笔）：',
 '写出第 1 段的尝试与波折、第 2 段的解决与情感落点；对照 WRITE-0028 检查六要素中哪些要回收。',
 '引用你续写中的一个动作描写句，指出其中的核心动作、身体反应与环境反应')
for key,t in pack.items():
 t['material_ids']=['ORIGINAL-'+key+'-v1']
 t.setdefault('source_type','AI_GENERATED')
 t['review_status']='PILOT_APPROVED'
 t.setdefault('review_note','模型自检：目标、答案与解析已逐题检查；未经过独立人工审校。')
 t['review_note']=t['review_note']+' 2026-09-20 按用户指示免审放行（PILOT_APPROVED），未经独立人工审校。'
 for n,st in enumerate(t['steps'],1):
  st['step_id']=key+'-S'+str(n)
  for question in st['questions']:question['material_id']=t['material_ids'][0]
 t['content_hash']=hashlib.sha256(json.dumps(t,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
(ROOT/'js/data/learningMaterials.js').write_text('// Generated by tools/build_learning_materials.py\nwindow.TASK_MATERIALS = '+json.dumps(pack,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print('Original trial tasks:',len(pack))
