"""Three original, explain-first reading-strategy lessons.

Complete passages, alternatives, and reasoning are authored demonstrations, not
official papers or unseen assessments. References support only the named reading
principles; they do not establish a universal pace, score target, or review claim.
"""

from .teaching_guides import concept, example, contrast, guide


READING_FINISH_GUIDES = {
    'READ-0011': guide(
        '干扰项往往借用了原文的一部分，再悄悄换掉另一部分。先把“原文到底说了什么”讲清楚，再指出选项改了哪里；错题归因也要落到这个具体判断，不能只给自己贴“粗心”的标签。',
        [
            concept('支持、相反、没有足够依据，分开说', '“原文说工作人员仍在，选项说全被取代”是相冲突；“选项说明年会关门，原文没有谈明年”是依据不足。两者都不能成为本题答案，但不能把没有提到的事说成已被原文证明不可能。'),
            concept('否定词要和它管的范围一起读', 'Not every reader uses the machine. 是并非人人使用，不能改成没有人使用。did not begin until everyone arrived 是到齐后才开始，不是一直没有开始。先用朴素中文还原事件，再比较选项的肯否方向。'),
            concept('一项内容正确，不代表整项回答了问题', '大雨可能确实出现，但题目若问开始晚的原因，还要找到延误的因果链。核对对象、动作、原因、时间、数量范围和情态强度；不能凭选项里几个原词熟悉就选。'),
            concept('干扰类型是说明工具，不是互斥抽屉', '把 some 改成 all 可能既扩大范围，也与文中明确反例冲突。先指出改动和证据，再按需要用“范围扩大”“正反混淆”等名称概括；无需为了只贴一种标签而忽略其他问题。'),
            concept('诊断自己的步骤，保留证据的限度', '有用的记录是“我把搬场地的原因当成开场晚的原因，漏读了旧告示那句；下次分开画两条因果线”。一道题或一次熟题改对不足以判定最弱题型或长期掌握；看过讲解后的理解与新的独立判断应分开。'),
        ],
        [
            example('借书机器：没有全部取代，也不是完全没用',
                '原创完整短文：The neighbourhood library installed a self-service machine beside the front desk. It could record loans, but it could not discuss a reader\'s interests. Not every visitor wanted to use it, so volunteers continued to help people borrow books at the desk. During the first week, the machine handled many routine loans. This gave volunteers more time to talk with readers about what they might enjoy. The manager said the machine was there to support the volunteers, not replace them.\n问题：Which statement is supported by the passage?\nA. The machine removed the need for volunteers.\nB. Every visitor wanted to use the machine.\nC. The machine freed volunteers to spend more time discussing books with readers.\nD. The library plans to close its front desk next year.\n读词提示：loan＝借阅／出借；record loans＝记录借阅情况；routine＝常规的；self-service＝自助的。',
                [
                    ('先建立文章自己的事件链', '机器处理常规借书手续；志愿者继续在服务台帮忙，并有更多时间和读者谈阅读兴趣。这里既有机器的用途，也有人继续承担的工作。'),
                    ('找出 C 的完整依据', 'This gave volunteers more time to talk ... 中 This 回指机器处理常规借书。C 的 freed ... to spend more time 是同义改写，保留了执行者、时间变化和谈论内容。'),
                    ('拆开 A 的正反方向', 'A 说志愿者变得不再必要。continued to help 与 not replace them 都明确保留人的作用，所以 A 与原文冲突；不能把 support 读成 replace。'),
                    ('拆开 B 的否定范围', 'Not every visitor wanted to use it 表示并非人人愿用，后面又说服务台继续帮助人借书。B 把“并非人人愿用”改成“人人愿用”，在同一个意愿判断上扩大范围，与原句直接冲突；原文也没有说没有人愿用。不能把愿不愿用直接等同实际有没有使用。'),
                    ('给 D 恰当的否定理由', '短文没有报告次年关闭服务台的计划。D 目前缺乏依据，不能选；但理由不是“图书馆永远不可能改变计划”，因为这个永远同样超出原文。'),
                    ('把错误变成可检查的动作', '若原选 B，记录“漏读 not 对 every 的限制，下一次把 not every 改述为并非全部再核对”；若原选 A，检查是否把减轻常规工作误读为取消岗位。不能只抄 C 或写“再认真点”。'),
                ],
                '答案：C。机器处理常规借书，让志愿者有更多时间与读者讨论读物。A 与保留志愿者的证据相反；B 错改范围；D 增添了原文没有给出的未来计划。\n“并非人人愿用”与“没有人愿用”不同；“没有依据证明将关闭”也不等于“已证明永不关闭”。',
                '遇到干扰项，把它拆成“谁 + 做什么 + 时间/范围/原因”，逐项找支持。排除时说明是相矛盾、答非所问还是依据不足，别把所有错误都笼统叫反义。'),
            example('排练为什么晚了：把两条因果线分开',
                '原创完整短文：Rain made the school courtyard unusable, so the drama group moved its rehearsal to the library. The library room was ready before the planned start. Some actors arrived on time, but others waited at the courtyard gate because the printed notice still named the old entrance. Nia went to bring them inside. Everyone had brought the script; forgetting it was not the problem. The rehearsal did not begin until all the actors had arrived. Afterward, Nia corrected the notice before sending it to the group.\n问题：What caused the late start of the rehearsal?\nA. The library room was not ready on time.\nB. All the actors had forgotten their scripts.\nC. An outdated notice sent some actors to the wrong entrance.\nD. The rehearsal was cancelled because of the rain.\n读词提示：rehearsal＝排练；script＝剧本；outdated＝过时的。',
                [
                    ('先按题干确定要解释哪个结果', '问题问开始晚，不是为什么换场地。雨 → 院子不能用 → 转到图书馆，是第一条因果；旧告示 → 有人去错入口 → 等大家到齐才开始，是第二条。'),
                    ('读清 did not ... until', 'did not begin until all ... arrived 表示大家到齐后才开始，与后面 Afterward 相连说明排练确实进行。不能只看到 not begin 就说活动取消。'),
                    ('检验 C 的参与者与原因', 'printed notice still named the old entrance 解释了 others waited at the courtyard gate。C 用 outdated notice 和 wrong entrance 概括这两处，some 又没有把延误扩大成所有人。'),
                    ('用直接证据排除 A 和 B', 'A 与 room was ready before the planned start 相反；B 与 Everyone had brought the script 相反。B 虽含原词 script，但忽略了 had brought 和 was not the problem。'),
                    ('指出 D 同时错在哪里', '雨是真实背景，却解释搬场地；D 又把 moved its rehearsal 改成 cancelled。它既错接原因与结果，又把继续举行改成取消，不能仅凭 rain 在文中出现就接受。'),
                    ('示范具体归因与下一步', '若误选 D，可写“我见 rain 就拿它解释所有变化，漏读 moved 和 until；回读时分别命名搬场地、迟开始两个结果”。若看完仍不懂 until，下一步先补这一结构；无需由此断言自己所有推理题都弱。'),
                ],
                '答案：C。旧告示仍指向原入口，部分演员等错地方，大家到齐后排练才开始。A、B 有直接相反的证据；D 把搬场地写成取消，也没有回答真正的延误原因。\n示范归因：“混淆两个结果的原因，且漏读 not ... until 的整体含义。”',
                '同一段有多个变化时，分别画“原因 → 结果”。回到题干确认它问的是哪一个，再决定选项里的真实细节有没有回答这个问题。'),
        ],
        [
            contrast('Not every visitor used it.：并非每人都用', 'No visitor used it.：没有人用', '先确定否定的范围，不能只凭出现 not 就把整组人一概否定。'),
            contrast('原文仍有人服务，选项说已完全取代：相冲突', '原文未谈次年计划，选项新增关门计划：依据不足', '排除结论相同，证据关系不同；没有提到不等于证明永远不会。'),
            contrast('下雨导致换场地', '旧告示导致有人去错入口、开场晚', '一段里不同结果的原因不能随意串接。'),
        ],
        ['不要把带 all、never 的选项自动判错；原文若明确支持，绝对表达也可以成立。', '不要把转折后半句机械当成答案；仍需看问题、否定范围与整段关系。', '一项可以同时有多种问题，先解释证据，不为分类而分类。', '看过解析后改对不等于新的独立作答，也不足以推出稳定正确率。'],
        ['先还原原文事件，再核对选项的对象、方向、范围、原因与时间。', '分清有支持、与证据冲突、尚无依据，排除理由说到具体词句。', '把误判写成一个可修正的阅读动作；少量记录只支持有限的诊断。'],
        [{'text': 'Not', 'role': '否定', 'note': '否定后面的全称范围'}, {'text': 'every visitor', 'role': '范围', 'note': '并非每一位，不等于所有人都不'}, {'text': 'wanted to use it', 'role': '行为意愿', 'note': 'it 指借书机器；放回服务台继续工作的上下文确认'}],
    ),

    'READ-0022': guide(
        '阅读节奏可以换挡：找信息时快一些，碰到决定答案的条件、转折或长句时慢下来。有效提速是少做无目的的重复，同时保住理解；同一个人读不同材料，也不需要守同一个每篇分钟数。',
        [
            concept('先说明这次要读出什么', '找开放时间、理解作者的判断、梳理故事原因，需要的信息不同。通知可以围绕明确任务查找，论述常需要先建立整体结构。先题后文和先通览后看题都是可用安排，选择应由文体、任务和自己的理解情况决定。'),
            concept('浏览、查找与精读各有工作', '浏览用来知道主题和信息分布；查找用来找到相关位置；精读用来核对句义、限制和证据。找到 Saturday 或 paper 只是到了路标，不能跳过同句的 only、except、unless 或与它相连的必要上下文。'),
            concept('读懂之前，不用时钟逼自己猜', '如果说不清谁做了什么、这个代词指什么，先缩出主干或回读必要段落。已经理解的背景可以较快通过；决定答案的条件值得慢读。对关键结构的有目的回读与漫无目的地整篇重读不同。'),
            concept('计时提供个人观察，不提供统一合格线', '若愿意观察节奏，可以记实际阅读、定位和犹豫发生在哪里，同时保留答案及依据。不同篇幅、词汇难度、题目和提示程度不可直接横比；熟题再做更快也可能来自记忆。本课不设统一分钟数、正确率或分数门槛。'),
            concept('有总时限时，临时跳过也要有回来的依据', '安排时间要依据当前任务的实际总时限、剩余内容与检查需要。若继续停留没有新增理解，可标出未决选项和卡点，先做可处理的部分，再按剩余时间回来；不是每到固定秒数就必须跳。暂定答案也不要记成已掌握。'),
        ],
        [
            example('活动通知：查到时间后，为什么还要慢读条件？',
                '原创完整短文：Riverside Repair Day takes place on Saturday from ten in the morning until four in the afternoon. Visitors with torn clothes may come without an appointment at any time during the event. Electrical items, including lamps, are checked only in the afternoon, and every visitor bringing one must book by Friday. The booking form asks for a short description of the fault. Before noon, everyone should use the main entrance. After noon, visitors should use the side entrance, except those needing step-free access; they should still use the main entrance. Tea is available in the courtyard.\n任务：Tao 想在周六下午检查一盏台灯，而且需要无台阶通道。根据通知，他应提前做什么、当天从哪里进入？\nA. Come without booking and use the side entrance.\nB. Book by Friday and use the main entrance.\nC. Book on Saturday morning and use the side entrance.\nD. Book by Friday and enter through the courtyard.\n读词提示：appointment＝预约；fault＝故障；step-free access＝无台阶通行。',
                [
                    ('把任务拆成两个信息目标', '需要找电器检查的预约规则，以及下午且需要无台阶通道时的入口。先知道找什么，就不必反复查看茶水地点来决定答案。'),
                    ('查找电器词，再精读完整限制', 'lamp 对应 Electrical items, including lamps。only in the afternoon 限定检查时段；every visitor bringing one must book by Friday 限定预约期限。one 指电器，不是衣物。'),
                    ('防止把附近的规则搬过来', 'without an appointment 属于 torn clothes，不适用于台灯。A 借用了真实规则却换了对象；C 的 Saturday morning 也不是 by Friday，不能用活动当天替换截止时间。'),
                    ('入口处放慢，处理例外与指代', '普通下午访客走 side entrance，但 except 把需要无台阶通道的人单列，they 应继续走 main entrance。Tao 正好属于例外；若只扫到 After noon 和 side，会漏掉决定本题的条件。'),
                    ('排除无关位置并合并答案', 'courtyard 只与茶水有关，没有说它是入口。B 同时保留预约期限和例外入口，所以成立；部分信息对不能替代两项都对。'),
                    ('解释这次节奏怎样调整', '可以较快找到电器与入口两组信息，到 book by Friday 和 except 时慢读，再核对题干身份。若 except 尚未理解，就停下来拆句；本例没有要求必须在某个秒数内读完，也没有把茶水信息宣布为所有题都可跳过。'),
                ],
                '答案：B。Tao 应最迟在周五预约，并按表格要求描述故障；周六下午到场时，因为需要无台阶通道，仍从主入口进入。\n本例的节奏是“按任务定位 → 精读预约对象、期限与入口例外 → 合并核对”。B 的两个条件缺一不可。',
                '换一份通知时，先写清自己的对象与限制，再查找相应规则。若问题改问茶水位置，原先次要的 courtyard 就会成为重点；重点随任务变化。'),
            example('解释性短文：先搭结构，再把时间花在分歧处',
                '原创完整短文：The school moved its club notices to an online board so that changes could be published in one place. At first, the organisers planned to remove the paper notices from the entrance hall. The online board was easy to update. Several students used it to check revised meeting times. However, some students did not have a phone with them during the school day. A notice being online did not mean that everyone had seen it. The organisers therefore kept a short paper list in the hall, with a note explaining where to find fuller details. They now check that both versions agree whenever a meeting changes. Keeping two versions takes work, but making information available also means considering how people can reach it.\n问题：Which statement best expresses the main point?\nA. Online notices are useless because nobody reads them.\nB. Paper notices should always replace every online message.\nC. Sharing updates requires attention to how readers can access them.\nD. Maintaining two versions removes the need to check for mistakes.\n读词提示：revised＝修改后的；version＝版本；access＝获取或使用。',
                [
                    ('通览后说出段落怎样推进', '先说集中发布的目的，再讲电子通知的便利，随后出现获取信息的困难，最后用两种渠道并存回应这个问题。这个整体结构比单独记住 phone 或 paper 更能帮助回答主旨。'),
                    ('在理解容易走偏的句子放慢', 'A notice being online did not mean that everyone had seen it. 的意思是“信息上线不等于人人看过”。不能读成“无人看过”；前面明确有学生检查电子板并看到改动。'),
                    ('把指代与连接接起来', 'therefore 承接的是部分学生白天没有手机这一可达性问题；both versions 指电子板与纸质清单。whenever a meeting changes 要求变更时保持一致，不能把已有两版等同自动不会出错。'),
                    ('用全段支持主旨 C', '开头便利、中间限制、末尾 considering how people can reach it 都围绕信息怎样真正到达人。C 覆盖了这个中心；A 的 nobody 与原文冲突，B 的 always/every 抹掉电子板的用途，D 与需要 check that both versions agree 相反。'),
                    ('示范卡住时有目的地回读', '若在 C 和 D 之间犹豫，标出“D 声称不必检查”再回到 They now check ... 比较；不必从第一词重新翻译全部文章。若仍弄不清 both versions，回读先行的电子板与纸单两句，补好指代再答。'),
                    ('分开学习节奏与限时记录', '当前可以先把句义读懂。日后自愿计时时，应观察是否仍能解释 online 不等于 everyone seen、为何保留纸单；若更快却漏掉这些关系，就需要在这些位置放慢。一次熟题变快不能证明新文章也会同样快。'),
                ],
                '答案：C。发布更新还要考虑读者是否能实际获取信息。电子板有用，但部分学生白天不方便查看，所以保留纸质清单，并在变更时核对两版。\n本例可以先通览结构，再精读 everyone、therefore、both versions 和 whenever 所在句；不是所有句子都用同一速度。',
                '读说明或论述时先用一句话讲清“提出什么办法、遇到什么限制、怎样回应”。若讲不出来，回到使结构断开的地方；不要只为缩短用时而省掉结论的条件。'),
        ],
        [
            contrast('查找 lamp，找到电器检查这一段', '读清 every visitor ... by Friday，核对预约规则', '定位只找到位置，精读才确定适用对象与条件。'),
            contrast('遇到熟悉背景较快通过', '遇到 except、指代或论证分歧，放慢或回读', '节奏由当前理解和任务决定，不必对每句平均分配时间。'),
            contrast('熟题复看更快：含有记忆影响', '新语境仍能保留证据与限制：增加迁移证据', '用时记录要说明材料、提示和作答条件，不能单独证明能力改变。'),
        ],
        ['不要把先题后文说成唯一合法顺序；主旨和结构任务可能需要整体阅读。', '不要机械设置每篇分钟数或单题秒数作为所有人的合格线。', '不要把必要回读当成失败，也不要拿跳过关键条件换取表面速度。', '若自愿记录正确率，说明分母、未完成题、是否看过解析；小样本和熟题不能外推成考试保证。'],
        ['先定阅读目的，再在浏览、查找与精读之间切换。', '理解关键对象、条件和关系，是决定是否需要慢读或回读的依据。', '时间预算依实际任务调整；计时和练习可自愿选择，不是进入下一课的门槛。'],
        [{'text': 'After noon', 'role': '一般时间条件', 'note': '先确定下午规则'}, {'text': 'visitors should use the side entrance', 'role': '一般安排', 'note': '仍要继续读后面的例外'}, {'text': 'except those needing step-free access', 'role': '例外对象', 'note': '需要无台阶通道的人不按一般下午规则'}, {'text': 'they should still use the main entrance', 'role': '例外安排', 'note': 'they 指例外人群；Tao 从主入口进入'}],
    ),

    'READ-0023': guide(
        '预测是在阅读途中暂存一个“也许会这样”的想法，帮助你带着问题往下读。它不是提前知道答案；后文有新证据时，保留、缩小或推翻预测，都可以是认真阅读的结果。',
        [
            concept('先把已知事实和待验证想法分两栏', '“他带着行李到了车站”是已给事实；“他要乘车远行”是可能解释。还可能在送行、替别人拿行李。没有足够证据时，可以保留多个解释，或直接说暂不能确定目的。'),
            concept('预测功能，往往比编造具体情节更稳妥', '前文提出一个问题，下文可能解释原因、举例或尝试解决；这些是篇章功能。具体是谁、发生在哪天、结果如何，仍要等原文。读到 however 可以预期某种对照，却不能预先断言后面一定出现失败或作者的最终立场。'),
            concept('用新证据更新，不为原猜测辩护', '后文若说人物把箱子交给别人且自己回家，就要放下“他正在去旅行”的早期想法。回头问最初哪些词支持了它、哪些词并未保证它；不是把作者写的事实改成符合自己的版本。'),
            concept('七选五要同时接受空前与空后的约束', '先提出可能功能，再检查候选句的指代、对象与逻辑衔接。空后的 These labels 可以帮助确定需要引入标签，但只出现 labels 还不够，标签的用途和后续结果也要一致。'),
            concept('预测没有猜中，不自动等于读错', '信息不足时，多个走向都可以合理。判断重点是初始想法是否有依据、是否保留不确定性、见到新证据后是否修正。无需编造一个统一预测命中率，也不因感觉猜中了就省掉句义验证。'),
        ],
        [
            example('车站的箱子：先保留两种解释，再用后文更新',
                '原创完整短文，按阅读顺序分为两段：\n前段：At dawn, Jonah rolled a small suitcase to the station. He checked the departure board and kept looking towards the entrance. When a train was announced, he moved closer to the gate but did not go through it.\n后段：His cousin soon arrived on a bicycle. Jonah handed him the suitcase, which held costumes for the cousin\'s drama group. The group was performing in another town that afternoon. Jonah had brought the costumes because his cousin could not carry the case safely on the bicycle. His cousin took it towards the platform. Jonah, who had no ticket, waved goodbye and rode the bicycle home.\n示范任务：读完前段时，哪些解释仍可能？读完全文后，Jonah 为什么带箱子来车站？\nA. To begin his own train journey.\nB. To deliver costumes to his cousin for a performance.\nC. To leave an unwanted suitcase at the station.\nD. To apply for a job checking tickets.\n读词提示：departure board＝发车信息牌；costume＝演出服；platform＝站台。',
                [
                    ('只用前段写出已知内容', 'Jonah 带箱子到站、看发车牌、看入口，并未进闸。前段没有给车票，也没有交代箱子属于谁；这些缺口不能自动用生活常识补满。'),
                    ('保留初始的合理备选', '他可能准备搭车并等同行者，也可能来送人或交付行李。箱子和发车牌使出行猜想合理，看入口和未进闸也容许等人的解释；此时不能把 A 当已证实答案，B 的具体服装信息更尚未出现。'),
                    ('标出改变判断的新证据', 'handed him the suitcase 和 held costumes 说明交付对象与内容；because ... could not carry ... safely 给出代送理由。who had no ticket、rode ... home 进一步说明 Jonah 这次没有跟着乘火车走。'),
                    ('更新预测并区分两个人的行动', '需要去另一城的是 cousin 的剧团；cousin 带箱子走向站台，Jonah 骑车回家。不能把 cousin 的旅程移到 Jonah 身上。初始“可能自己乘车”现在应撤回。'),
                    ('用全文比较最终候选', 'B 对应服装、交给表亲及演出三个要素。A 与这次交付后回家的情节不合；C 与箱子有明确演出用途且有人接收不合；D 没有任何求职依据。看发车牌不能推出去查票求职。'),
                    ('说明这次预测为什么有价值', '预测让我们留意车票、箱子归属和谁进站，而不是要求猜中作者情节。初始保留的送行/交付方向被后文具体化；若最初偏向搭车，只要及时更新，也不是把错猜当事实坚持到底。'),
                ],
                '前段不能唯一确定目的：自己出行并等人、送行或交付物品等解释都仍可考虑。全文答案：B，Jonah 来给表亲送演出服，因为表亲骑车不便安全携带箱子。\n更新过程：“可能自己坐车” → “原来是交付箱子，表亲继续前往站台，自己骑车回家”。这是由新证据修正假设，不是预测替代事实。',
                '叙事阅读可以问“哪些细节还没交代，哪条后文证据能区分我的两个想法”。遇到意外展开先更新人物、目的和行动，不把自己熟悉的故事套路硬套进去。'),
            example('共享材料箱：从可能的好处，转向一个具体整理办法',
                '原创完整短文：\n前段：The community centre placed a box of spare art materials near the door. Members could take what they needed and leave unused supplies. Leon, the organiser, expected the box to stay tidy without labels.\n后段：However, clean paper soon disappeared under broken crayons and dried brushes. ____. These labels marked separate places for usable supplies and items waiting to be checked. During the next session, members could find blank paper easily, although Leon still checked the box at closing time. He kept the labels and asked people to leave doubtful items in the checking section.\n空处候选：\nA. Leon added labels for paper, tools and items needing inspection.\nB. Leon announced that labels would never be needed.\nC. Leon cancelled every art class for the rest of the year.\nD. Leon sent all the supplies to another town.\n示范任务：前段之后有哪些可能走向？读后段后，空处哪句最能衔接前后？\n读词提示：spare＝备用或多余的；crayon＝蜡笔；inspection＝检查；doubtful＝是否可用尚不确定的。',
                [
                    ('先提出有边界的预测', '前段可接“成员怎样使用材料”的例子，也可接“整理效果如何”，或说明使用时出现的困难。Leon expected ... 是人物预期，尚未证明箱子真的一直整齐；不能据此宣布这个办法成功或失败。'),
                    ('让 however 与具体内容一起改变方向', 'However 后面写干净纸被坏蜡笔和干刷子盖住，说明无需标签也能整齐这一预期出了问题。如果原先猜接下去写便利，现在要改为关注整理困难及可能回应。however 单独不告诉我们一定关闭活动。'),
                    ('预测空处功能，但暂不编措施', '前面有混放问题，后面有 These labels 和分类位置，空处很可能引入用于整理的标签。若还没看到空后，只能猜“可能回应问题”，不能凭经验预定必须贴标签、换管理员或取消课程。'),
                    ('用前后双向证据选择 A', 'A 引入 labels，并把 paper、tools 与待检查物分区，承接混放，也给 These labels 明确所指。后面的 blank paper 容易找到和 checking section 又延续这些分类，形成完整链条。'),
                    ('排除具体不合处，不只看关键词', 'B 虽有 labels，却说永不需要，与 These labels 已在使用相冲突。C 的取消课程与 next session 继续发生不合；D 把全部材料寄走，与现场仍能找到纸及保留待检查区不合。'),
                    ('读到结尾，再缩小成功判断', '容易找到纸说明本例的整理有了改善；although Leon still checked ... 保留了人工检查。不能将结果扩成“标签从此自动解决所有管理问题”，也不能说文章下一段一定宣布推广到全国。'),
                ],
                '前段可以合理期待使用例子、整理效果或困难，尚无唯一走向。空处答案：A。完整衔接为：Leon added labels for paper, tools and items needing inspection. These labels marked separate places for usable supplies and items waiting to be checked.\n更新过程：“也许说明共享便利” → “出现混放困难” → “空前问题与空后 These labels 共同要求一个引入标签的办法”。结尾仍需检查，成功范围不能扩大。',
                '七选五时把预测写成待检验的功能，随后用空前问题、空后指代和全文走向逐项验证。若多个候选都能衔接，就继续寻找限定；证据确实不够时承认暂不能唯一确定。'),
        ],
        [
            contrast('“箱子、车站，所以他可能出行”：有依据的暂定想法', '“他一定去某城度假”：加入原文未给出的目的与地点', '合理预测也要标出不确定；具体事实应由后文提供。'),
            contrast('预测后读原文，保留、缩小或推翻原想法', '只看与猜测相同的关键词，忽略新事实', '验证包括寻找不相容的证据，不能只做自我确认。'),
            contrast('However 提醒可能有对照或预期落差', 'However 保证下文就是失败、答案或作者最终观点', '连接词提供关系线索，关系两侧究竟说什么仍要读清。'),
        ],
        ['不要把人物的 expected、hoped 当成已经实现的结果。', '上下文不足时不要强选唯一走向；保留合理备选比补造事实更可靠。', '猜中了大方向，也要检查指代、否定、对象与条件，不是只扫关键词就结束。', '预测是否合理与后来是否兑现不同，不设统一预测命中率或必做题量。'],
        ['已知事实 → 有依据的可能走向 → 阅读新证据 → 更新假设。', '分清内容预测与功能预测；人物期待和读者猜想都不是已证实事实。', '阅读答案来自最终证据，七选五同时核对空前、空后与整体语境。'],
        [{'text': 'Leon expected', 'role': '人物预期', 'note': '说明他当时怎样想，不保证事实如此'}, {'text': 'the box to stay tidy without labels', 'role': '预期内容', 'note': '预测可据此提出，但要等待后文验证'}, {'text': 'However', 'role': '更新提示', 'note': '下文给出与预期有落差的新证据'}, {'text': 'clean paper soon disappeared under broken crayons and dried brushes', 'role': '新事实', 'note': '材料混放促使我们调整对后续功能的判断'}],
    ),
}


for _guide in READING_FINISH_GUIDES.values():
    _guide['human_reviewed'] = False
    _guide['source'] = '原创完整阅读短文、备选解释与分步示范；所列一手资料仅支持对应阅读原则，未经独立教师审校，不作为未见测评材料。'
del _guide


READING_FINISH_SOURCES = [
    {
        'title': 'Cambridge English · C1 Advanced Reading and Use of English Part 5: Multiple choice',
        'url': 'https://www.cambridgeenglish.org/Images/583522-c1-advanced-self-access-learning-reading-and-use-of-english-part-5-multiple-choice.pdf',
        'scope': 'READ-0011、READ-0022：核对整个选项是否符合原文、说明正误依据，区分概览与细读。只参考这些阅读原则，不移用该考试的时间、题数或考试结论；六篇示范及选项均原创。',
    },
    {
        'title': 'University of North Carolina Learning Center · Reading Comprehension Tips',
        'url': 'https://learningcenter.unc.edu/tips-and-tools/reading-comprehension-tips/',
        'scope': 'READ-0022：按阅读目的选择重点、监控理解，并回到文本核对不清楚的内容。个人记录与节奏示范为课程原创，不借该站设定统一速度、题量、分数或成绩保证。',
    },
    {
        'title': 'Open University OpenLearn · Scanning for specific information',
        'url': 'https://www.open.edu/openlearn/mod/oucontent/view.php?id=19202&section=3.3',
        'scope': 'READ-0022：了解组织方式与寻找目标后，查找具体信息的用途；不能从这一用途推导“找到关键词就不需读条件”。通知和通行规则是原创情境。',
    },
    {
        'title': 'British Council TeachingEnglish · Reading for information: Motivating learners to read efficiently',
        'url': 'https://www.teachingenglish.org.uk/professional-development/teachers/knowing-subject/reading-information-motivating-learners-read',
        'scope': 'READ-0023：Dave Willis 在该教学文章中提出按目的阅读、随阅读调整预测并用原文检查期待。多种备选、车站故事、材料箱衔接和具体更新步骤均为原创，不声称该文证明固定预测命中率或提分幅度。',
    },
]
