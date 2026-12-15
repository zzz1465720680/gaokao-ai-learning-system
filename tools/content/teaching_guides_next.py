"""CONTEXT RECONSTRUCTION: complete visible lesson entries, not the full file.

The three reading entries preserve the visible original source and the approved
READ-0003 meaning bridge. Whole-file historical hashes are in metadata only;
they do not authenticate this subset wrapper or any unseen missing lessons.
"""

from .teaching_guides import concept, example, contrast, guide


NEXT_GUIDES = {
    # 指代关系
    'READ-0002': guide(
        '代词像文章里的指路牌。它可能指前面的一个名词，也可能把一整件事打包带到下一句。先列候选，再把候选放回去读，不要只抓最近的词。',
        [
            concept('先分“一个对象”还是“一段情况”', 'they、them 常指多个对象；this、that 可以概括一件事或一项安排。This problem 中的 problem 还给出了类别线索：应回找什么出了问题，而不是随便找一个单数名词。'),
            concept('数与语义要共同匹配', '复数关系能排除部分候选，但几个复数同时出现时，还要看后面的动作是谁能够做、性质在描述谁。谈人的 they 也可能用于单数指代，因此不能只靠词形做机械排除。'),
            concept('把完整候选代回，不只换一个词', '若 This 指一次改动，要代回“某人改变了某项安排”这件事。把代词换成候选后，检查本句动作和上下句因果是否仍然成立。'),
            concept('承认文本可能真的有歧义', 'Kai told Min that he had lost the card. 单凭这一句未必能确定 he 指谁。应寻找后续证据；没有证据就说明不明确，不把“最近原则”冒充可靠规则。'),
        ],
        [
            example('最近的复数不是答案', '原创短文：The beekeepers placed several wooden boxes near the trees. They then put on protective gloves before opening the boxes.\n问题：They 指谁？', [
                ('列出候选', '上文出现 beekeepers、boxes 和 trees，都是复数，单复数本身无法选出唯一答案；最近的词是 trees。'),
                ('检查下一句动作', 'put on protective gloves 是戴防护手套，before opening the boxes 是打开箱子前的准备。两个动作都适用于养蜂人，不适用于树或木箱。'),
                ('代回并读通场景', 'The beekeepers then put on protective gloves ... 交代同一群人先摆箱子再防护，事件顺序连贯。'),
            ], 'They 指 the beekeepers，即养蜂人。决定证据是后句动作与对象匹配，不是名词的距离。', '多个复数都合形式时，问“谁能做这个动作、谁具有这个性质”，再核对整段事件。'),
            example('This 打包了哪一件事？', '原创短文：The lift stopped working during the move. This forced the volunteers to carry the boxes up three flights of stairs. Repairs began the next morning.\n问题：This 指什么？', [
                ('找出前句的核心事件', '主干是 the lift stopped working，即电梯停止工作；during the move 只是事件发生的背景。'),
                ('用结果反查原因', '后句说志愿者被迫走楼梯搬箱子，造成这一后果的是电梯故障，而不是笼统的“搬家”或第二天维修。'),
                ('代回完整内容', 'The fact that the lift stopped working forced ...，因果成立。若仅代成“电梯”就漏掉导致后果的故障状态。'),
            ], 'This 指搬运过程中电梯停止工作这件事。它概括前句的事件，而非单指 lift 这个物体。', '看到 This caused/forced/meant ...，优先检查前文是否有一个事件或情况；仍要靠语义验证，不能见到 This 就一律选整段。'),
        ],
        [
            contrast('They 指一组可追踪的对象', 'This 可以概括刚说过的一项事件', '先判断指代层级，再找候选范围。'),
            contrast('最近名词与数相配：只是候选', '代回后动作、性质、因果都连贯：才有支持', '位置是线索，语义与篇章联系才决定选择。'),
        ],
        ['不要只写“往前找”；要写明所指的完整对象或事件。', '天气或形式位置中的 it 未必有具体先行名词。', '没有足够证据的含混句不能强行给唯一所指，后文也可能补充说明。'],
        ['判指代层级 → 列候选 → 数与语义筛选 → 代回整段。', '答案要保留必要动作，避免把整件事缩成一个物体。'],
    ),

    # 同义替换识别
    'READ-0003': guide(
        '同义替换不一定换几个同义词，也可能换主被动、词性或数字说法。真正不变的应该是事实、范围和把握程度。词长得像不像，只能排在后面。',
        [
            concept('保持不变的是命题，不是字面', '把原句拆成谁、做什么、对谁、何时、条件和范围。主动换被动时，施事与受事不能颠倒；名词换动词时，原因或动作的关系不能消失。'),
            concept('数据改写要保留基数与单位', '18 out of 24 可以改成 three quarters，但不能只看到人数增加就推出大家更喜欢某事。数量事实与喜爱程度、动机、因果是不同结论；需要各自的证据。'),
            concept('可能、部分与必须都不是装饰', 'may/could 表可能，some 限定一部分，only 限制范围。改成 will、all、must 会改变承诺强度；“帮助”也不自动等于“完全解决”。'),
            concept('正确项可以复用原词，也可以换词', '原词重复既不保证正确，也不构成排除理由。先比较事实与限定；不因选项看起来“改写得高级”就额外加分。'),
        ],
        [
            example('分数改写与无根据的结论', '原创短文：Of the 24 damaged chairs, the workshop repaired 18. The remaining six could not be repaired safely.\n问题：哪项准确？\nA. Three quarters of the damaged chairs were repaired.\nB. Eighteen new chairs were bought.\nC. Every damaged chair was made safe to use.', [
                ('把原事实列清', '总数为 24 把损坏的椅子，其中修好了 18 把；剩余 6 把无法安全修好。repair 是修理，不是购买。'),
                ('核对数字与动作改写', '18/24 = 3/4，A 的 three quarters 保留比例；were repaired 只是被动表达，修好的对象仍是这些椅子。'),
                ('指出其余项改动了什么', 'B 把修旧椅子改成买新椅子；C 的 Every 抹掉了无法安全修好的六把。两项都不是同义替换。'),
            ], '选 A：损坏椅子中的四分之三被修好了。', '数字可换表达，结论不能升级。修理数量并不证明使用者更满意或工作坊最受欢迎。'),
            example('一句改写怎样保留“可能帮助部分人”？', '原创短文：Allowing a longer lunch break may help some students concentrate better in the afternoon. The head teacher wants more evidence before changing the timetable.\n比较：A. A longer break could improve afternoon concentration for some students. B. A longer break will improve every student’s performance.', [
                ('先读懂两句话', '允许更长的午休，可能帮助部分学生在下午更好地集中注意力。校长希望在改变课表之前获得更多证据。这里说的是可能有帮助，还不是对所有学生都有效，也没有说课表已经改了。'),
                ('提取原句的边界', '对象是 some students；结果是 concentrate better in the afternoon；把握程度是 may；校长仍在等待证据，尚未据此改课表。'),
                ('逐项对应 A', 'could 与此处 may 都保留可能性；improve ... concentration 对应更专注；for some students 保留对象范围；afternoon 保留时间。'),
                ('检查 B 的三次扩大', 'will 把可能改成确定，every 把部分改成全部，performance 又把专注扩大到整体表现；这些都没有原文支持。'),
            ], 'A 是有证据的改写；B 超过原文的程度和范围。也不能推出课表已经改变。', '把原文中的可能词、范围词和时间条件圈出来，要求改写逐项“带走”，而不是只保留中心名词。'),
        ],
        [
            contrast('The committee approved the plan. ↔ The plan was approved by the committee.', 'The plan approved the committee.：施事与受事颠倒', '句式可换，谁对谁做什么不能换。'),
            contrast('some → a number of：在合适语境中保留部分范围', 'some → all：把范围扩大', '同义对应要在本句成立，不能做永远可互换的词对。'),
        ],
        ['不得从人数增长直接推出喜欢、满意或因果，除非文本另有证据。', '否定、例外、时间和条件要保留，不只比较正面内容词。', '同义词也有语境差异，不能把词表替换当成最终证明。'],
        ['先拆事实和限定，再对齐词义、句式与数字。', '能说出某选项具体改了哪一项，才是真正完成核验。'],
    ),

    # 词义理解与词义猜测
    'READ-0008': guide(
        '遇到生词先不追求一本词典的全部解释，只找它在这句话里承担的意思。上下文给的是证据，词根和熟悉的第一词义只能帮忙提出猜想。',
        [
            concept('先确定词性与所在结构', '看目标词是在说明名词、充当动作，还是描述动作方式。选项若词义大致相关却放不进原结构，也不能直接选。先划清一个词还是一个短语，避免只猜其中一半。'),
            concept('利用附近的解释与具体行为', 'or、that is 等有时提供解释，例子则展示这个词会表现为哪些行为。or 也可能只是并列选择，不能见到它就认定后文一定是定义。'),
            concept('对比与因果只能约束合理范围', '与“不愿改变”对比，可能是在说愿意调整；但不像某种性格，不等于必然是最极端的反面。因果线索也要先确认谁造成什么，再估计所需意思。'),
            concept('代回整句，并用后文再试一次', '把候选中文或英文释义代回目标位置，检查词性、搭配和整段意思。熟词生义尤其要这样做；若证据只够推出大意，就不要编造精确词典定义。'),
        ],
        [
            example('用解释和行为理解 resilient', '原创短文：The seedlings were resilient: after the strong wind bent their stems, most stood upright again within a day and continued to grow.\n问题：resilient 在这里最接近哪项？A. Able to recover after difficulty. B. Unable to grow. C. Always protected from wind.', [
                ('找词性与解释范围', 'resilient 在 were 后描述 seedlings 的性质，冒号后给出了这一性质的表现。'),
                ('收集具体证据', '风曾把茎吹弯，但多数幼苗一天内重新挺立并继续生长。这里既有受影响，也有恢复，不是从未遇到风。'),
                ('代入并排除过度释义', '“能在困难后恢复”能解释后续行为，对应 A；B 与 continued to grow 相反；C 把恢复能力误改成一直受保护。'),
            ], '选 A。此处 resilient 指受影响后有恢复能力；本段不保证每一株幼苗都毫无损伤。', '遇到植物、材料或人的同一形容词，要让具体行为确定本段含义，而不是机械搬同一个中文标签。'),
            example('熟悉的 charge 不一定是收费', '原创短文：The tablet would not start because its battery had no charge left. After being connected to the charger for a while, it worked again.\n问题：charge 在第一句中是什么意思？', [
                ('先看局部搭配', 'battery had no charge left 把 charge 放在电池还剩什么的结构中，可能是在说电量，不能只凭熟悉词义译成收费。'),
                ('读出原因与结果', '设备无法启动是因为电池没有它；接上 charger 一会儿后恢复工作，这一因果链支持电量。'),
                ('代入检验整段', '“电池没有剩余电量”与充电后恢复相连；“没有费用”或“没有指控”都不能解释这一情境。'),
            ], 'charge 在这里指电池的电量。整段说明电池电量耗尽后，通过充电使设备恢复工作。', '猜熟词生义时，同时用名词搭配与后续事件检验；不要把一个词在此处的意义推广到所有语境。'),
        ],
        [
            contrast('根据冒号后的行为缩小词义', '根据自己喜欢的中文译法反过来编解释', '证据应先于结论。'),
            contrast('Unlike ... 提示存在某种差异', 'Unlike ... 不保证两者处于最极端的两端', '对比给方向，具体强度仍由上下文决定。'),
        ],
        ['词根和词缀不能凌驾于实际句意之上。', '四类常见线索是工具，不是每篇都必须按固定顺序出现的流程。', '猜词成功只说明读懂了当前用法；在原句中复述即可，不另立脱离语境的背词任务。'],
        ['圈目标结构 → 收集解释、例子或逻辑线索 → 提出词义 → 代回核验。', '保留句中范围和强度，不把“能恢复”夸成“永不受损”。'],
    ),
}
