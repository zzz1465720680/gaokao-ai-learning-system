"""Complete recovered entries only; new subset wrapper, not old full-file bytes."""
from .teaching_guides import concept, example, contrast, guide
RECOVERED_GUIDES = {
    'CLOZE-0003': guide(
        '同一件事可以换一种说法，几个具体物品也可以归入一个类别。先判断空格是在“说同一件事”，还是在“说类别或例子”，再看选项是否真的被语境区分开。',
        [
            concept('同义联系不是随处可互换', 'problem 与 difficulty 可能概括同一个困难，但不代表它们所有搭配、语气和词形都相同。要核对空格是否仍指那件事，以及 this、a、复数形式等是否合适。'),
            concept('类别与成员有方向', 'drums 和 flutes 可以归为 musical instruments；从 instruments 往下又有许多不同成员。若多个选项都能包含全部例子，还需要更具体的语境才能选出一个。'),
            concept('such as 的位置决定你在找哪一端', '在这里使用的“类别 + such as + 例子”结构中，___ such as drums and flutes 的空在类别处；instruments such as a ___ 的空在例子处。不能把“见 such as 填上位词”用于两种位置。'),
            concept('信息不足要保留多个合理答案', 'fruit such as ___ 若只有 apples、pears 等选项，二者都属于水果，类别关系本身不能决定是哪一种。先检查远端线索、搭配和选项；若仍不能区分，应说明缺少信息，不凭常见程度强行定唯一。'),
        ],
        [
            example('空在 such as 前后，检索方向恰好不同',
                '原创短文：The school was preparing a small music exhibition. One table displayed musical (1) ___, such as drums and flutes, so visitors could compare how different sounds were made. A second table focused on stringed instruments. Its label gave a familiar example: an instrument such as a (2) ___, with six strings that the player could pluck. Beside the label stood a standard six-string guitar. Visitors could look closely, but they were asked not to touch it.\n(1) A. instruments  B. costumes  C. tickets  D. instructions\n(2) A. flute  B. guitar  C. drum  D. trumpet',
                [
                    ('先读懂场景（按示范答案补全）', '学校正在准备一个小型音乐展览。一张桌子上展示着乐器，例如鼓和长笛，让参观者能够比较不同声音是怎样发出的。另一张桌子重点展示弦乐器。它的标签举了一个熟悉的例子：例如一把吉他，有六根演奏者可以拨动的琴弦。标签旁立着一把标准的六弦吉他。参观者可以近看，但被要求不要触碰它；这里的它指那把吉他。'),
                    ('先定位第一空与例子的关系', '第一空在 musical ___, such as drums and flutes 中，drums/flutes 是后面的成员，前面需要能概括二者的类别；四项中 instruments 合适，选 A。'),
                    ('排除活动相关却不是类别的词', '演出可能有 costumes、tickets、instructions，但鼓和长笛不是服装、门票或说明。不能把“同一活动中会出现”误认为上下义关系。'),
                    ('给第二空反向定位', '第二空在 an instrument such as a ___ 里，instrument 已给出类别，空格在举例位置，应填某种具体乐器；不能再机械寻找更大的类别。'),
                    ('结合具体属性而不只凭类别', 'stringed、six strings、pluck 与紧接的 standard six-string guitar 共同支持 B. guitar；flute、drum、trumpet 虽也是乐器，却不符合这里的六弦描述。'),
                    ('回读并限制推广', '第一处是由鼓和长笛向上概括，第二处是由弦乐器向下举例。答案明确依赖本组选项与六弦吉他的实物说明，不表示所有弦乐器只有六根弦。'),
                ],
                '答案：(1) A. instruments；(2) B. guitar。\n补全全文：The school was preparing a small music exhibition. One table displayed musical instruments, such as drums and flutes, so visitors could compare how different sounds were made. A second table focused on stringed instruments. Its label gave a familiar example: an instrument such as a guitar, with six strings that the player could pluck. Beside the label stood a standard six-string guitar. Visitors could look closely, but they were asked not to touch it.\n第一空填类别，第二空填具体成员，取决于空格相对 such as 的位置。',
                '画出“类别 → such as → 例子”，把空格放进对应位置；再逐一检查选项是否满足文本给出的属性，不能只停在大类相同。'),
            example('同义概括可以确定，水果例子却还不能确定',
                '原创短文：At the school picnic, a delivery cart could not pass through the narrow side gate. This (1) ___ delayed the volunteers, who had to carry the boxes through one at a time. Once everything was inside, they opened a box of fruit. The note on it said, “Serve fruit such as (2) ___ after lunch.” The note gave no further details, and the story does not tell us which fruit was in the box.\n(1) A. decoration  B. difficulty  C. invitation  D. promise\n(2) A. apples  B. pears  C. screws  D. stones\n请判断哪些空有足够信息支持唯一选项；不要为本来缺信息的空猜一个唯一答案。',
                [
                    ('先读懂情境，保留尚不能确定的细节', '学校野餐时，一辆运货推车过不了狭窄的侧门。这一困难耽搁了志愿者，他们只得把箱子一箱一箱搬进去。东西都搬进去以后，他们打开了一箱水果。箱子上的便条写着：“午饭后供应水果，比如____。”便条没有给出更多细节，故事也没有说明箱子里究竟是哪种水果。这里先保留水果例子的空白，后面再比较苹果和梨为什么都符合；不能为了读成完整故事就悄悄认定实际装的是苹果。'),
                    ('把 this 接回完整情况', '第一句说车过不了狭窄侧门；this 概括的是这一阻碍，不是 gate 一词的字形。delayed 和逐箱搬运说明它造成了困难，第一空选 B. difficulty。'),
                    ('说明同义概括的证据', 'difficulty 不是照抄前句某个名词，而是概括 cannot pass 引出的实际问题；decoration、invitation、promise 都不解释被迫改变搬运方式。'),
                    ('定位第二空所需层级', 'fruit such as ___ 中 fruit 已是上位类别，空在举例处。apples 与 pears 都是可作例子的水果，screws 与 stones 不属于该类别。'),
                    ('检查能否继续排除到一个', '文中明说没有更多细节，也没有描述果实形状或品种。apples 与 pears 在复数形式、搭配和类别上都成立，因此不能在 A、B 中证明唯一答案。'),
                    ('给出有边界的答案与修题办法', '第一空可以确定，第二空应记录 A/B 均可，信息不足。若要改成单选题，应增加能区分苹果与梨的明确原文信息，或换掉一个同样合理的选项。'),
                ],
                '答案：(1) B. difficulty；(2) A. apples 与 B. pears 均符合现有信息，无法唯一确定。\n一种合理补全（第二空也可换成 pears）：At the school picnic, a delivery cart could not pass through the narrow side gate. This difficulty delayed the volunteers, who had to carry the boxes through one at a time. Once everything was inside, they opened a box of fruit. The note on it said, “Serve fruit such as apples after lunch.” The note gave no further details, and the story does not tell us which fruit was in the box.\n这里列出 apples 只是展示一种完整读法，不是宣布 A 优于 B；两种合理补全都保留原文未交代实际水果品种的边界。',
                '如果两个选项都满足同义或类别联系，继续寻找能区分它们的文本证据；没有证据时指出多解，是比猜测更完整的分析。'),
        ],
        [contrast('___ such as drums and flutes：空在类别位置', 'instruments such as a ___：空在例子位置', '先定位，不把 such as 变成无条件填上位词的口令。'), contrast('difficulty 概括车过不了门造成的阻碍', 'apples、pears 都能作 fruit 的例子', '语义联系能缩小范围，但未必缩到唯一词。')],
        ['不要把主题相关词全部当作同义词或同一类别。', '不要说 such as 后面必填上位词；此处后面引入的是例子。', '不要用“更常见”“更积极”排除同样有充分依据的选项。'],
        ['判断同指、同义还是类别与成员 → 找空格位置 → 核对句法和具体属性。', '能唯一时给证据；不能唯一时说明剩余候选与缺少的信息。'],
    ),

}
