"""Summarize reproducible evidence and content gaps without asserting teaching quality."""
from pathlib import Path
import json,hashlib,re
ROOT=Path(__file__).resolve().parents[1]
AUDIT=ROOT/'docs/_audit/remediation'
days=json.loads((AUDIT/'269-days.json').read_text(encoding='utf-8'))
regression=json.loads((AUDIT/'regression.json').read_text(encoding='utf-8'))
def load(f,var):
 text=(ROOT/'js/data'/f).read_text(encoding='utf-8')
 return json.loads(re.split(r'window\.'+var+r'\s*=\s*',text)[1].strip().rstrip(';'))
contracts=load('taskContracts.js','TASK_CONTRACTS')
materials=load('learningMaterials.js','TASK_MATERIALS')
qb=load('questionBank.js','QUESTION_BANK')
qb_total=qb['meta']['total']
paper_n=sum(1 for m in materials.values() if m.get('source_type')=='USER_PAPER')
ai_n=len(materials)-paper_n
base=json.loads((AUDIT/'input-hashes.json').read_text(encoding='utf-8'))
changed=[]
for name,old in base.items():
 p=ROOT/name
 if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()!=old:changed.append(name.replace('\\','/'))
new=[str(p.relative_to(ROOT)).replace('\\','/') for folder in ['js','tools','docs','css','assets'] for p in (ROOT/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts and '_audit' not in p.parts and str(p.relative_to(ROOT)) not in base]
(AUDIT/'changed-files.json').write_text(json.dumps({'modified':changed,'new':new},ensure_ascii=False,indent=2),encoding='utf-8')

def task_status(key,c):
 if key in materials:
  return '自有材料流程包可试用；材料由学生提供，系统不伪装真题' if materials[key].get('source_type')=='USER_PAPER' else '原创材料可试用，待独立审校'
 return c['gap_reason']

lines=['# 内容就绪与缺口报告','', '> 统计版本：2026-09-20 / contracts-2.0（第三批：3500 词库 + GRAM-0114）。试用可执行不等于已审校正式课程。',
 '', '## 六个维度', '', '| 维度 | 实际口径 |','|---|---|',
 '| 目录 | 242 个知识点（2026-09-20 新增 GRAM-0114 动名词复合结构与完成式），269 天、2,476 项原计划任务，目录与稳定 ID 保留。 |',
 '| 正文可教 | 自动构建不再生成 VERIFIED 标签；没有独立审校记录的卡片维持 STRUCTURE_OK。 |',
 f'| 练习可用 | 独立题库 {qb_total} 题（2026-09-20 按扩充优先级补齐 Day 9–18 已绑定语法知识点 84 题 + GRAM-0114 六题，语法 34/43 个知识点达标）；原创材料包内置客观题 8 道；主干标注开放题 6 道。全部题目按用户 2026-09-20 指示免审放行（PILOT_APPROVED · waiver）；独立人工审校通过数为 0。 |',
 f'| 材料可用 | 700 条真实 PDF 词表记录已导入（释义组、页码、行号与 SHA-256 保留）；另导入 3500 核心词库 3,668 条（GaoZhong_2 正序版，kajweb/dict 公开词库，ZIP SHA-256 与抓取日期可溯，独立数据层 wordList3500.js，不参与 700 表 17 组新词分配，学习记录页可浏览）；另有 {len(materials)} 项试用材料任务：原创题目包 {ai_n} 项（2 篇阅读、1 篇完形方法训练、3 项写作）、自有试卷流程包 {paper_n} 项（摸底 / 诊断 / 真题句例 / 素材本 / 达标线，USER_PAPER 模式，不伪装真题）。材料包同步免审放行。缺可播放音频。 |',
 '| 评估可用 | 退出检测已启用：ASSESSMENT / EXAM_SIMULATION 题在免审放行下通过闸门（含家族与曝光隔离排除），作答会产生可信掌握分（assessment_trust=reviewed，实际依据是 waiver）。正式就绪（READY）判据 = 退出检测可执行 + 任务内每道题都带审校记录；独立人工审校记录仍为 0。 |',
 '| 学习证据 | 测试只用隔离记录；本报告不读取用户真实作答，不声称已有学习效果证据。 |',
  '', '## 首批 14 天（Day 4–17）','', '| Day | 原任务 | 正式就绪 | 可试用 | 待就绪 | 块预算 | 任务预算 |','|---|---|---|---|---|---|---|']
for d in days[3:17]:lines.append('| {day} | {tasks} | {ready} | {trial} | {blocked} | {baseline_budget} | {task_budget} |'.format(**d))
lines+=['',f"隔离空历史下，全计划正式就绪（READY）{sum(d.get('ready',0) for d in days)} 项、可试用 {sum(d['trial'] for d in days)} 项、待就绪/无到期对象 {sum(d['blocked'] for d in days)} 项；词表复现任务（新词 / 到期复习 / 3500 抽样）按免审口径保持 TRIAL_READY——其题目为 STRUCTURE_OK、不产生掌握分。词汇复习会随实际到期记录动态增加，不把待就绪项凑成 READY。",'',
 '词表可形成 17 组各 40 条新词；最后 20 条不足完整一组时公开缺口，不重复凑数。原 PDF 一行可能含并列形式或多个释义，因此 700 条不是 700 个独立审校义项。学习记录区可打开原表；到期复习按实际对象、错词优先和任务预算选择，最多 80 条，不算未曝光测评。','',
 '2026-09-20 增量：题库按 docs/15 优先级补齐 Day 9–18 已绑定的 13 个语法知识点（每个 PRACTICE×3 + REVIEW + DIAGNOSTIC + ASSESSMENT，另为 GRAM-0011/0012 各加 3 道 PRACTICE）；d10–d18 的「练习」任务已绑定到对应知识点组；运行时同日选题主入口增加 excludeIds，防止同日重复题；d2–d18 的摸底 / 诊断 / 句例 / 素材本 / 达标线任务接入 USER_PAPER 流程包（学生自有试卷，系统不伪装真题）；d2-b1-t2 / d7-b1-t1 接入原创续写题目包；d9–d18「一轮：滚动复现」按到期复习选取。','',
 '2026-09-20 第三批：新增 GRAM-0114「动名词复合结构与完成式」知识卡（挂 B3.2.1 技能，前置 GRAM-0106）与 6 道题，d16-b1-t1 绑定后可试用；导入 3500 核心词库 3,668 条为独立数据层 wordList3500.js（GaoZhong_2，来源与 SHA-256 可溯）；d6-b1-t0 词汇量测评改为 vocab_probe 抽样（每轮最多 80 条未作答词条，词义复现记入 wordState，题仍为 STRUCTURE_OK、不产生掌握分）；到期复习按到期日期、错词优先在 700 表 + 3500 词库的已作答词条中选取。重要口径：700 表词条已全部排入 17 组新词，任何预抽样都会破坏「新词未曝光」约束，因此抽样只从 3500 词库取词，d2–d7 的 700 词表摸底任务保持待就绪而不是凑数。','',
 '2026-09-20 第四批（正式就绪）：为 Day 9–18 已绑定的 31 个语法知识点各补 1 道总结性测评题（purpose=ASSESSMENT，题干与选项集均与练习题区分），测评题家族标记唯一化（<KID>-EXIT-N），退出检测因此可在家族与材料曝光隔离下组装；运行时就绪判据升级为 READY = 退出检测可执行 + 任务内每道题都带审校记录，否则保持 TRIAL_READY / BLOCKED。回归测试同步改为「READY 任务必须每道题带审校记录、语法任务必须含退出检测」，不再是「零 READY」。','',
 '## 原计划预算冲突','',
 '按“原块预算之和 vs 原任务预算之和”口径，存在 '+str(sum(d['baseline_budget']!=d['task_budget'] for d in days))+' 天不一致。此口径与旧报告的“计划 vs 生成课程”52 天不同。原计划尚未重排，必要教学不删减、不按比例拉伸凑预算。',
 '', '| Day | 块预算 | 任务预算 |','|---|---|---|']
for d in days:
 if d['baseline_budget']!=d['task_budget']:lines.append(f"| {d['day']} | {d['baseline_budget']} | {d['task_budget']} |")
lines+=['','## 首批逐项缺口','','精确映射来自 `tools/build_task_contracts.py`；素材来自 `tools/build_learning_materials.py`。未绑定目标不使用标题关键词或任意知识卡补齐。','', '| 任务 ID | 状态说明 |','|---|---|']
for key,c in contracts.items():
 n=int(key.split('-')[0][1:])
 if 4<=n<=17:lines.append('| '+key+' | '+task_status(key,c)+' |')
out_18 = ROOT/'docs/archive/v1-english-audit/18-内容就绪与缺口.md'
out_18.parent.mkdir(parents=True, exist_ok=True)
out_18.write_text('\n'.join(lines)+'\n',encoding='utf-8')
print('Regression passed:',sum(r['passed'] for r in regression),'/',len(regression))
print('Trial tasks:',sum(d['trial'] for d in days),'Blocked:',sum(d['blocked'] for d in days))
print('Changed/new files:',len(changed),len(new))
