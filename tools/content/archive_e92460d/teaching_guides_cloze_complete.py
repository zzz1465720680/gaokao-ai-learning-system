"""Original worked lessons for the seven remaining cloze knowledge cards.

The passages and diagnostic records are authored teaching demonstrations, not
bank questions or unseen assessment evidence. Reference entries below support
only the named language rules; they do not certify these lessons. Independent
teacher review is still pending, and every guide retains human_reviewed=False.
"""

from .teaching_guides import concept, example, contrast, guide


CLOZE_COMPLETE_GUIDES = {
    'CLOZE-0002': guide(
        '同一个词再次出现，像有人提醒你“这两处可能有关”。但提醒不是答案：要核对是不是同一件东西、同一时刻的事实，以及这个词有没有被否定。',
        [
            concept('先追踪所指，再看字形', 'these buttons 若指回刚分装的纽扣，同词复现就有具体对象；若前后谈不同盒子、不同人物或不同意思，字形相同也不能直接接起来。先说清“这一个词指谁或什么”。'),
            concept('复现只提出候选，还须检查限制', '旧广告、别人的猜测和主人公当前发现可能不同。not、no longer、used to、expected 等会改变断言的范围；过去说 quiet，不能证明节日期间仍 quiet。'),
            concept('把候选词放回整个结构', '还要检查词性、单复数、动词与宾语的搭配，以及后文结果。没有重复出现的词也可能准确概括行为；不能为了凑复现而放弃更直接的证据。'),
            concept('记录支持，也主动找冲突', '可以写“候选词—对应对象—支持句—冲突句”。若候选与明确事实冲突，应放弃候选；没有足够证据时保留疑问，而不是靠出现次数投票。'),
        ],
        [
            example('同一批纽扣：数量、用途和指代共同支持复现',
                '原创短文：For a costume workshop, Eva put twenty wooden buttons in a shallow tray. She counted them twice because each puppet needed two. Each pupil was making one puppet. At the first table, she gave these (1) ___ to ten pupils, who sewed them onto the puppets as eyes. When the tray was empty, Eva checked the completed faces. Every puppet had a pair, so none of the buttons was (2) ___. She put the empty tray away for the next workshop.\n(1) A. ribbons  B. buttons  C. needles  D. pockets\n(2) A. missing  B. shining  C. turning  D. growing',
                [
                    ('先给 these 找到对象', 'these 后的物品来自浅盘；前文只说盘里放了二十颗 wooden buttons。不是因为全文出现 buttons 就直接选，而是指代链把第一空接回同一批东西。'),
                    ('检查用途和数量', '十个学生每人做一个木偶，每个木偶需要两颗做眼睛；sewed them onto the puppets 与纽扣用途一致，二十颗恰好对应十双。第一空选 B。'),
                    ('用检查结果处理第二空', 'Every puppet had a pair 说明该用的纽扣都在，none of the buttons was missing 表示没有缺少的纽扣，第二空选 A。必须把 none 与 missing 一起读。'),
                    ('排除“盘空了就是丢了”的误读', '盘空是因为纽扣已缝到木偶上；缺失与否要看最终成对的结果。ribbons、needles、pockets 虽都可能在手工活动出现，却不是 this/these 所接的这批物品。'),
                    ('带答案回读完整物品流向', '二十颗纽扣入盘 → 分给十人 → 每个木偶缝两颗 → 盘空但没有丢失。复现、指代、数量与用途在这里相互支持。'),
                ],
                '答案：(1) B. buttons；(2) A. missing。\n补全全文：For a costume workshop, Eva put twenty wooden buttons in a shallow tray. She counted them twice because each puppet needed two. Each pupil was making one puppet. At the first table, she gave these buttons to ten pupils, who sewed them onto the puppets as eyes. When the tray was empty, Eva checked the completed faces. Every puppet had a pair, so none of the buttons was missing. She put the empty tray away for the next workshop.\n关键不是“buttons 出现过”，而是同一批物品的指代、用途和数量都吻合。',
                '换成另一篇文章，先追踪物品从哪里来、到哪里去，再判断复现；位置或持有人变化不等于物品丢失。'),
            example('旅行册里很安静，当天下午却不同',
                '原创短文：An old guidebook called Willow Lane a quiet place to sketch. Ren chose it for that reason. On Saturday afternoon, however, a street festival filled the lane with drums and loud music. Ren could barely hear his companion. The lane was (1) ___ that day, despite the description in the book. To make himself heard over the drums, Ren (2) ___ that they should leave. They found another place, and he wrote the festival date beside the old description.\n(1) A. quiet  B. silent  C. noisy  D. empty\n(2) A. whispered  B. shouted  C. guessed  D. doubted',
                [
                    ('分清信息来源和时间', 'quiet 属于旧旅行册的描述，也是 Ren 最初选择巷子的理由。第一空有 that day，问的是这次节日下午，不是重复原书评价。'),
                    ('找能推翻候选的现场证据', 'drums、loud music、could barely hear his companion 都指向噪声。quiet 虽原词出现，代回却与现场事实冲突；选 C. noisy。'),
                    ('按行动目的判断第二空', 'To make himself heard over the drums 表示为了让同伴听见，必须提高声音，shouted that ... 与目的相合；whispered 的低声说话不能解释这一目的。'),
                    ('把相近场景词和真正证据分开', 'empty 与 festival filled the lane 冲突；guessed/doubted 表推测或怀疑，不能表达盖过鼓声的说话方式。第二空选 B，不由“离开是坏事”之类评价决定。'),
                    ('保留描述的适用范围', '这次嘈杂不能推出巷子每天都嘈杂，也不能反推旧旅行册在所有时候都错。记录节日日期正是在补充时间限制。'),
                ],
                '答案：(1) C. noisy；(2) B. shouted。\n补全全文：An old guidebook called Willow Lane a quiet place to sketch. Ren chose it for that reason. On Saturday afternoon, however, a street festival filled the lane with drums and loud music. Ren could barely hear his companion. The lane was noisy that day, despite the description in the book. To make himself heard over the drums, Ren shouted that they should leave. They found another place, and he wrote the festival date beside the old description.\nquiet 是旧描述，noisy 是有现场证据支持的当日情况。',
                '在复现词旁标上“谁说的、何时成立”。如果主体、时间或否定范围变了，先重新核验，再决定能否沿用原词。'),
        ],
        [contrast('these buttons：同一批纽扣有明确指代与用途', 'quiet：只是旧旅行册中的描述', '重复词必须与当前空格的对象和事实对得上。'), contrast('none was missing：没有缺失', 'was missing：发生了缺失', '相同实词放在不同否定范围内，整句结论可以相反。')],
        ['不要按原词出现次数选答案，也不要要求每空都有原词复现。', '不要把人物最初的预期、旧评价和当前结果混为一谈。', '复现成立后仍要核对搭配、数和否定范围。'],
        ['找候选呼应 → 标清对象与时间 → 核对限制和搭配。', '能写出支持证据，也能指出什么新证据会让你放弃候选。'],
    ),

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

    'CLOZE-0005': guide(
        '“因为……所以……”连接的是事件，不是两个同为积极或同为消极的词。困难可以引出补救，受欢迎也可以带来额外开支；先说清哪件事导致哪件事。',
        [
            concept('先还原因果两端，再判断方向', '问“为什么采取这个行动”与“这个情况带来了什么结果”。because 后常给原因，so/therefore 常引出结果，但仍要读清主语、范围和事件；先后发生本身不能证明因果。'),
            concept('原因和结果没有固定的好坏配对', '场地被雨水淹湿可能促使人接受一个可用的新场地；报名人数增加可能使场租超出预算。词的正负感受不能替代这条具体事件链。'),
            concept('补充理由不等于程度升级', 'moreover 可增加支持同一判断的另一项信息。房租增加、设备运费增加，共同解释总支出增加；后一项不用比前一项更强烈，也不必重复前一项。'),
            concept('连接词的功能要连同句法核对', 'and 可连接并列事实或动作，不保证因果；since、as 也有时间等用法。so 与 therefore 都能表达结果，但不能忽略它们各自的句法位置与标点，不能仅凭中文意思原位替换。'),
        ],
        [
            example('坏天气为什么会引出接受帮助的动作？',
                '原创短文：A sudden shower left water across the courtyard where our drawing class was due to meet. The paper would have become wet if we had stayed there. The caretaker offered us an empty classroom nearby, so we (1) ___ his offer and moved our materials inside. The desks gave everyone a dry surface to work on. We were able to begin only ten minutes late. Afterwards, we (2) ___ the caretaker for finding a usable room at such short notice.\n(1) A. accepted  B. rejected  C. forgot  D. questioned\n(2) A. blamed  B. thanked  C. interrupted  D. avoided',
                [
                    ('找清需要解决的问题', '雨水让庭院潮湿，留下来会打湿画纸。这个条件解释为何需要更换地点，不能把“天气不好”转换成“后面必须选消极动作”。'),
                    ('把 so 两端连成行动链', '管理员提供空教室；后文 moved our materials inside 与实际使用课桌说明大家接受了提议。第一空选 A. accepted，而不是只凭 so 选一个语气相同的词。'),
                    ('拿结果反查干扰项', 'rejected 表拒绝，与按提议搬入冲突；forgot 不能解释据此马上行动。questioned 表提出疑问，但文中没有质疑过程，实际接受才由行动直接支持。'),
                    ('检查第二空的对象和理由', 'for finding a usable room 说明对管理员提供可用场地的回应，thanked 符合；没有管理员造成暴雨的证据，不能因开头坏天气就选 blamed。第二空选 B。'),
                    ('把成效说到文本允许的程度', '换场地后晚十分钟开课，说明补救起效，但并非完全没有损失，也没有证据说所有临时问题都能这样解决。'),
                ],
                '答案：(1) A. accepted；(2) B. thanked。\n补全全文：A sudden shower left water across the courtyard where our drawing class was due to meet. The paper would have become wet if we had stayed there. The caretaker offered us an empty classroom nearby, so we accepted his offer and moved our materials inside. The desks gave everyone a dry surface to work on. We were able to begin only ten minutes late. Afterwards, we thanked the caretaker for finding a usable room at such short notice.\n因果链：庭院积水 → 需要干燥场地 → 接受提供的教室 → 仍能开课 → 因帮助而致谢。',
                '用具体事件写箭头，尤其练习“困难引出有用行动”；如果只能写“前面消极，所以后面也消极”，就还没有解释因果。'),
            example('报名增多是好消息，却也能使支出增加',
                '原创短文：Bookings for our local history talk doubled in two days. The original room could no longer hold everyone, so we (1) ___ a larger hall. Its hire charge was higher than we had planned. Moreover, the hall had no sound equipment, and we had to pay to rent microphones. Our original budget was £100, but the projected total was now £125. These two additional expenses pushed the total cost (2) ___ our budget. We were pleased that people wanted to attend, but we had to reduce spending on refreshments.\n(1) A. hired  B. painted  C. sold  D. locked\n(2) A. within  B. beyond  C. below  D. towards',
                [
                    ('明确人数与换场地的关系', '报名翻倍，原房间容不下所有人，较大场地成为需求。后文 hire charge 证明实际采取租用，第一空选 A. hired；painted、sold、locked 都不表达取得更大场地的使用权。'),
                    ('把成功与新负担同时保留', '报名增加能让组织者高兴，但租更大的场地要更多钱。积极的前因完全可以引出开支增加，不能要求两端情绪同向。'),
                    ('指出 moreover 补充的具体理由', '较高场租是第一项额外支出，租麦克风是第二项；它们共同支持总支出上升。moreover 没有要求麦克风费用一定比场租更贵。'),
                    ('核对预算边界与后续行动', '原预算为100英镑，新的预计总支出为125英镑，明确超过25英镑，beyond our budget 选 B。within/below 表未超，towards 只说靠近，都没有表达这里已越过的界限；减点心支出是后续应对。'),
                    ('回读两条不同维度的评价', 'pleased 评价公众愿意参加，reduce spending 是应对费用。全文既承认受欢迎，也保留预算压力，不能只摘其中一面。'),
                ],
                '答案：(1) A. hired；(2) B. beyond。\n补全全文：Bookings for our local history talk doubled in two days. The original room could no longer hold everyone, so we hired a larger hall. Its hire charge was higher than we had planned. Moreover, the hall had no sound equipment, and we had to pay to rent microphones. Our original budget was £100, but the projected total was now £125. These two additional expenses pushed the total cost beyond our budget. We were pleased that people wanted to attend, but we had to reduce spending on refreshments.\n人数增加解释租厅；场租与设备费共同解释超支。moreover 是补充一项相关费用，不是把情绪再提高一级。',
                '遇到补充表达，给它写出“这一条也支持哪个判断”。若只能说“后面更积极”，请回到实际比较的数量、条件或事件。'),
        ],
        [contrast('积水 → 接受干燥场地：困难引出补救', '报名增加 → 超支：好消息带来负担', '因果依赖事件联系，不依赖词语好坏一致。'), contrast('moreover 补充另一项费用', 'and 仅列出两个事实时不保证因果', '说明信息共同支持什么，或是否只是并列。')],
        ['不要使用“因果取同”“and 后程度必须加强”等机械规则。', '不能从努力、善意或受欢迎直接推出成功和满意。', '不要把时间先后、共同出现和因果关系混为一谈。'],
        ['分别还原原因与结果，核对因果方向和具体动作。', '补充内容要能说明支持对象；最后检查搭配、否定和范围。'],
    ),
    'CLOZE-0006': guide(
        'while 两边可能是在比较两个人，也可能是在交代同一时段的分工。先找人物、时间和比较方面，别一见 while 就去选反义词。',
        [
            concept('while 的对照义与时间义', '对照义把两种情况并置，类似“而”；时间义说明一件事发生在另一件事进行期间。要用全文决定这里突出什么，有些句子也容许两层含义并存，不能只靠逗号位置硬分。'),
            concept('比较要在同一方面上找差异', '纸质保存与数字保存比较的是方式；轻重比较的是携带负担。不同方式都可以有效，对照也不要求其中一方不好；不同人物的偏好更不等于同一人物改了主意。'),
            concept('on the other hand 引出另一项考量', '同一方案可以有优点和限制，也可以从不同人的需要来评价。它没有取消前面已经成立的事实，要把两方面同时保留下来。'),
            concept('and 与 or 要看连接范围', 'and 可列举或顺接；or 可列出选择，在“照做，否则可能……”中也可给出不照做的后果。先划出完整成分，不能只比较连词左右最近两个词的正负。'),
        ],
        [
            example('纸质与数字：比较方式，再比较携带负担',
                '原创短文：Rui kept his research notes in paper folders, while Helen stored hers (1) ___. She typed every note into files and could open them on her laptop or phone. Both could find their records when needed. Rui liked being able to read without a charged device. On the other hand, his folders were (2) ___ to carry: together they weighed four kilograms. Before a trip, he decided which pages he actually needed and left the rest at home.\n(1) A. digitally  B. carelessly  C. temporarily  D. secretly\n(2) A. empty  B. heavy  C. missing  D. waterproof',
                [
                    ('先标清两个不同人物', 'Rui 用 paper folders，Helen 用 files，并在 laptop/phone 上读取。while 把两人的保存方式放在一起比较，不是在说 Rui 后来改用了手机。'),
                    ('用后文方式说明第一空', 'typed every note into files 和设备上读取明确支持 digitally，第一空选 A。其余副词分别说粗心、暂时或秘密，原文没有这些依据，也没有概括纸质与数字的差别。'),
                    ('保留两种方式都有效的事实', 'Both could find their records 说明都能找到记录；Rui 不依赖充电设备的好处仍成立，不能因后面指出限制就宣布纸质方式无效。'),
                    ('找出另一方面真正比较的属性', 'on the other hand 后转向携带重量，four kilograms 支持 heavy to carry，第二空选 B。empty 与已有研究笔记不符，missing 与实际携带不符，waterproof 没有防水材料证据。'),
                    ('用结尾行动反查理解', 'Rui 挑出旅行要用的页，留下其余内容，是在减轻负担；原文没说他全部改为数字保存，也没有给两种方式排出普遍优劣。'),
                ],
                '答案：(1) A. digitally；(2) B. heavy。\n补全全文：Rui kept his research notes in paper folders, while Helen stored hers digitally. She typed every note into files and could open them on her laptop or phone. Both could find their records when needed. Rui liked being able to read without a charged device. On the other hand, his folders were heavy to carry: together they weighed four kilograms. Before a trip, he decided which pages he actually needed and left the rest at home.\nwhile 比较保存方式；on the other hand 增加携带负担这一考量。',
                '为每个对照写出“谁、比较什么”。如果两端实际属于不同人物，就不要把它们画成同一个人的态度变化。'),
            example('while 交代同时分工，or 交代漏检的风险',
                '原创短文：At ten, Sam and I began checking the boxes for an exhibition. For the next fifteen minutes we worked together. While I read each box number aloud, Sam (1) ___ it against the list, putting a tick beside every match. “Check every number carefully, or we may (2) ___ a box that belongs in the van,” I said. When we reached the end, one number had no tick. We found that box under a table and loaded it before leaving.\n(1) A. checked  B. invented  C. erased  D. translated\n(2) A. overlook  B. decorate  C. label  D. open',
                [
                    ('用明确时间框架判断 while', 'At ten、For the next fifteen minutes、worked together 建立同时合作的时间段；一人读编号时另一人核对，while 在这里突出同时进行的分工。'),
                    ('依据动作细节选择第一空', 'against the list 与 putting a tick beside every match 表示逐项核对，checked 选 A；不是改编号、擦掉编号或翻译编号。'),
                    ('把 or 的隐含条件补全', '“仔细检查每个编号，否则可能……”隐含的是不仔细检查的后果。它没有在“检查”和“漏掉”之间提供两个同样可选的操作。'),
                    ('用结尾发现核对第二空', '一个编号没有勾，大家在桌下找到对应箱子，说明担心的是遗漏应装车的箱子，overlook 选 A。decorate、label、open 都不是这次核对要避免的遗漏。'),
                    ('保留可能性与实际结果的区别', 'may overlook 是提醒一种风险，不是宣布已经漏装。后文找到并装上箱子，实际避免了遗漏；同时关系也不要求 read 与 checked 意义相反。'),
                ],
                '答案：(1) A. checked；(2) A. overlook。\n补全全文：At ten, Sam and I began checking the boxes for an exhibition. For the next fifteen minutes we worked together. While I read each box number aloud, Sam checked it against the list, putting a tick beside every match. “Check every number carefully, or we may overlook a box that belongs in the van,” I said. When we reached the end, one number had no tick. We found that box under a table and loaded it before leaving.\nwhile 说明边读边核对；or 提示不仔细核对可能导致遗漏，结尾显示风险被发现并处理。',
                '把 while 暂译为“在……期间”或“而”，比较哪种更能解释时间与分工；把警告中的 or 暂译为“如果不这样做”，再核对后果。'),
        ],
        [contrast('Rui 用纸，while Helen 用电子文件：方式对照', 'While 我读编号，Sam 核对：同时分工', '主体、时间与任务决定 while 的实际作用。'), contrast('You can use a folder or a box.：列出选择', 'Check the list, or you may miss a box.：提示不照做的风险', '同一个 or 可以连接不同关系，不能只按字面二选一。')],
        ['不要把对照理解为一好一坏，也不要把不同人物当作同一人的前后阶段。', 'while 不自动要求反义答案；明确的同时动作应按时间关系理解。', 'but 或 on the other hand 增加限制时，前面的真实优点仍可以成立。'],
        ['圈出连接的完整成分，标清主体、时间和比较方面。', '区分对照、同时、并列与不照做的后果，再回读具体选项。'],
    ),

    'CLOZE-0007': guide(
        '人物感受必须连着一个对象：拿回相机可以让人放心，丢失照片又可以让人难过。故事到了结尾，也不需要把这些真实的感受统一改成高兴。',
        [
            concept('为感受写出人物、时间和对象', '问“谁现在因为什么而怎样”。旁人的祝贺属于旁人的反应；主人公是否 proud、relieved 或 disappointed，仍要看自己的处境、话语与行动。'),
            concept('情绪词需要各自的触发证据', 'relieved 常与担忧减轻相连，grateful 与受到帮助相连，disappointed 与愿望落空相连。它们不能因为都看起来积极或消极就互换，词后的介词与从句也会指明感受对象。'),
            concept('不同感受可以同时存在', '同一人物可以对物品找回感到放心，对资料丢失感到失望。but、although 等帮助组织这些方面，不要求情绪经历一条从坏到好的固定路线。'),
            concept('表情与结尾位置都不是万能线索', '微笑、哭泣、沉默可能来自不同原因，要看上下文。身体疲惫也不等于消极态度；原文明写任务未完成、结果不满意或疲惫时，应保留这些事实。'),
        ],
        [
            example('相机回来了，照片却没有回来',
                '原创短文：After losing her camera on a train, Asha worried all night. The next morning, a station worker called to say that it had been found. Asha was (1) ___ to have it back, and she thanked the worker. But the memory card was damaged. A technician explained that the photographs from her grandparents’ anniversary could not be recovered. Asha remained (2) ___ about losing those pictures. She put the camera away; getting the device back had not restored the memories recorded on it.\n(1) A. relieved  B. ashamed  C. jealous  D. puzzled\n(2) A. amused  B. disappointed  C. proud  D. indifferent',
                [
                    ('把第一空连到此前的担忧', 'Asha 因相机丢失担忧整夜，接到找回通知后拥有了相机，relieved to have it back 表示这项担忧缓解，第一空选 A。'),
                    ('区分放心与感谢的对象', 'thanked the worker 说明她感谢工作人员，但第一空直接接 to have it back，重点是物品失而复得的放心。不能把同一段里所有正面感受当成一个意思。'),
                    ('为第二空另找触发事实', '照片记录祖父母纪念日，技术员明说 cannot be recovered；about losing those pictures 把感受指向照片损失，第二空选 B. disappointed。'),
                    ('不让前一情绪覆盖后一事实', 'relieved 针对设备找回，disappointed 针对照片丢失，二者不冲突。amused、proud、indifferent 没有这种损失情境的支持，也不能因接近结尾而优先。'),
                    ('保留文本实际结束的地方', '末句明确设备回来没有恢复照片。故事没有后续找回数据的证据，因此结尾仍有失望；不能补写“终于所有东西都恢复了”。'),
                ],
                '答案：(1) A. relieved；(2) B. disappointed。\n补全全文：After losing her camera on a train, Asha worried all night. The next morning, a station worker called to say that it had been found. Asha was relieved to have it back, and she thanked the worker. But the memory card was damaged. A technician explained that the photographs from her grandparents’ anniversary could not be recovered. Asha remained disappointed about losing those pictures. She put the camera away; getting the device back had not restored the memories recorded on it.\n感受链不是“坏转好就结束”，而是相机找回带来的放心，与照片无法恢复带来的失望并存。',
                '为每个感受词各写一条“对象—证据”，不要用一个总体的“好结局”覆盖不同方面。'),
            example('观众鼓掌，也不能替跑者决定内心',
                '原创短文：When Uma crossed the finish line, the crowd applauded. “You must be proud,” her friend said. Uma had hoped to finish in under five minutes, but the clock showed five minutes thirty seconds. “I am glad I finished, but I am not satisfied with my time,” she replied. She felt (1) ___ about the result. Her legs shook, and she could barely walk to the bench. She was (2) ___ as well. On the journey home, she still wished she had run faster.\n(1) A. disappointed  B. grateful  C. curious  D. amused\n(2) A. jealous  B. careless  C. exhausted  D. confident',
                [
                    ('给引用中的 proud 找到说话者', '“You must be proud” 是朋友的推测，观众鼓掌也是旁人的行为。空格写的是 Uma 自己对结果的感受，应继续读她的目标和自述。'),
                    ('比较目标与实际成绩', '目标是五分钟以内，实际是五分三十秒，未达到目标；她又直接说 not satisfied with my time，第一空选 A. disappointed，有明确对象和证据。'),
                    ('保留她对完赛的另一种感受', 'glad I finished 评价完成比赛，不会取消对耗时的失望；不能把一人同一刻的两方面感受简化成只剩一种。'),
                    ('识别第二空问身体状态', 'legs shook、could barely walk to the bench 直接支持 exhausted，第二空选 C。这里不需要靠比赛名次、是否获奖或词语正负来猜。'),
                    ('让结尾继续服从原文', '回家途中仍希望跑快些，说明对成绩的遗憾未自动消失。文中没有说她不感激朋友，也没有说她会放弃跑步；不要从当前失望推到长期态度。'),
                ],
                '答案：(1) A. disappointed；(2) C. exhausted。\n补全全文：When Uma crossed the finish line, the crowd applauded. “You must be proud,” her friend said. Uma had hoped to finish in under five minutes, but the clock showed five minutes thirty seconds. “I am glad I finished, but I am not satisfied with my time,” she replied. She felt disappointed about the result. Her legs shook, and she could barely walk to the bench. She was exhausted as well. On the journey home, she still wished she had run faster.\n朋友的推测、Uma 对完赛的高兴、对耗时的失望和身体疲惫，各有不同依据，不能互相替代。',
                '把“别人以为怎样”与“本人说或表现怎样”分栏记录；结尾若没有改变感受的新证据，就不替人物制造积极转变。'),
        ],
        [contrast('对相机找回 relieved', '对照片丢失 disappointed', '同一人可以因不同结果同时产生不同感受。'), contrast('朋友说 You must be proud', 'Uma 说 I am not satisfied with my time', '区分旁人推测和当事人对具体对象的评价。')],
        ['不要按段落位置安排固定情绪曲线，结尾允许失望、疲惫与混合结果。', '不要仅凭笑、哭或掌声推断一种唯一情绪。', '不要把一次失望推成长期放弃，把身体疲惫推成不愿帮助。'],
        ['体验者 → 时间 → 感受对象 → 言语、处境和行动证据。', '比较具体词义与搭配，保留所有有依据的感受和状态。'],
    ),

    'CLOZE-0009': guide(
        '认识 take 或 cover，不等于已经读懂它在这段话里的意思。把短语、宾语和后续动作一起读，熟词才会落到这一次实际发生的事上。',
        [
            concept('短语要连着对象学习', 'take over responsibility 表接手责任，turn down an offer 表拒绝提议；不要把 over、down 当成可以随意替换的装饰。记录完整搭配、一个情境和一个易混表达，比只写孤立中文释义更容易核验。'),
            concept('先用句法确定可能词性，再选词义', 'book 可以是名词“书”，也可以作动词“预订”；address 可以作名词，也可以作动词表示处理问题。词在句中的位置限制可能意义，宾语与全文再进一步缩小范围。'),
            concept('熟词的新义仍有具体边界', 'cover 可以表示费用包括或足够支付某项开支；address a problem 表对问题采取处理或关注，不自动保证已经彻底解决。必须区分“开始处理”与“成功解决”。'),
            concept('通顺是检验，不是唯一答案保证', '多个选项有时都能组成通顺句子，仍需比较它们是否解释人物的行动、目的和结果。若完整语境仍容许多个选项，就应承认信息不足；背熟搭配也不能跳过语境。'),
        ],
        [
            example('接手已有工作，与拒绝额外邀请',
                '原创短文：The volunteer who normally managed the sign-in desk had to leave early. Hana knew the routine, so she (1) ___ responsibility for the desk until closing time. She checked names and handed out visitor badges. Impressed by her work, the organiser invited her to lead another session the following morning. Hana had an examination then, so she politely (2) ___ the invitation and explained the clash. Another volunteer agreed to lead that session instead.\n(1) A. took apart  B. took after  C. took over  D. took off\n(2) A. turned up  B. turned into  C. turned over  D. turned down',
                [
                    ('确定第一空接手的具体对象', '原负责人提前离开，Hana 熟悉流程并一直负责到关门；took over responsibility 表从原负责人手里接过职责，第一空选 C。'),
                    ('用后续动作核实短语义', 'checked names、handed out visitor badges 是签到台职责的实际履行，不是拆开某物、长得像某人或脱下物品；不能只看到 take 就忽略后半个短语。'),
                    ('找出第二次行动的时间冲突', '邀请是次日上午带活动，而她那个时间有考试；then 指向次日上午。第二空要表达如何回应这个邀请，不是评价此前做得好不好。'),
                    ('把短语、宾语与结果连起来', 'turned down the invitation 表拒绝邀请，与 politely、explained the clash 及另一个人接替吻合，选 D。turned up 不能当作“拒绝”的反义形式直接替换；turned into/over 也不表达这次回绝。'),
                    ('不把一次接手扩大成永久承诺', 'until closing time 限定第一次接手的时长；次日邀请被拒绝。她愿意完成当日工作，并不意味着所有后续安排都会接受。'),
                ],
                '答案：(1) C. took over；(2) D. turned down。\n补全全文：The volunteer who normally managed the sign-in desk had to leave early. Hana knew the routine, so she took over responsibility for the desk until closing time. She checked names and handed out visitor badges. Impressed by her work, the organiser invited her to lead another session the following morning. Hana had an examination then, so she politely turned down the invitation and explained the clash. Another volunteer agreed to lead that session instead.\n接手的是当日职责，拒绝的是次日邀请；短语意义由宾语、时间与实际行动共同确认。',
                '整理短语时写“完整表达 + 对象 + 这次发生的动作”，再换一个情境检验；不要把短语背熟等同于遇到任何宾语都适用。'),
            example('cover 涉及费用，address 不保证问题已解决',
                '原创短文：We booked a room for a debate. The manager said the fee would (1) ___ both room hire and the use of microphones; snacks would cost extra. During a rehearsal, people next door complained about the noise. The manager began to (2) ___ the problem by checking the speakers and moving them away from the shared wall. The noise became quieter, but it was still too loud next door. Further changes were needed before the event could go ahead.\n(1) A. hide  B. carry  C. cover  D. draw\n(2) A. ignore  B. address  C. predict  D. create',
                [
                    ('先由句法与宾语限定第一空', 'would 后需要动词原形；主语 the fee 和宾语 room hire/the use of microphones 指向费用包含哪些项目，cover 在这里不是拿物体把房间盖住，选 C。'),
                    ('用额外收费界定包含范围', 'snacks would cost extra 把点心排除在该费用外，强化“这笔钱包含房间与麦克风使用”的解释；不能扩大成所有活动开支都已支付。'),
                    ('用处理动作确定 address 的意义', '第二空在 began to ___ the problem 中，需要动词原形；checking the speakers、moving them 表明开始处理噪声，address 选 B，在这里不是名词“地址”。'),
                    ('区分处理与完全解决', '噪声有所减轻，但 still too loud 和 Further changes were needed 明说尚未处理好。began to address 与问题仍存在可以同时成立，不应把 address 固定译成“已彻底解决”。'),
                    ('比较其余选项是否解释实际行动', 'ignore 与主动检查、移动音箱冲突；predict 是预测，无法表达在收到投诉后采取这些补救动作；create 又把处理问题误写成制造问题。完整回读保留部分改善和未完成结果。'),
                ],
                '答案：(1) C. cover；(2) B. address。\n补全全文：We booked a room for a debate. The manager said the fee would cover both room hire and the use of microphones; snacks would cost extra. During a rehearsal, people next door complained about the noise. The manager began to address the problem by checking the speakers and moving them away from the shared wall. The noise became quieter, but it was still too loud next door. Further changes were needed before the event could go ahead.\ncover 表费用包含的项目；began to address 表开始处理，末尾仍需改进。',
                '遇到熟词先写出该句需要的词性，再用对象和行动验证词义；尤其检查这个词是否真的承诺“成功完成”。'),
        ],
        [contrast('turn down an invitation：拒绝邀请', 'turn down the volume：调低音量', '同一短语随宾语改变具体含义，不能只记一个中文词。'), contrast('began to address the problem：开始处理', 'completely solved the problem：已彻底解决', '处理过程与成功结果不能无条件互换。')],
        ['不要只用第一个中文释义硬套，也不要脱离宾语背介词或副词。', '某项语法通顺不等于它最符合整段；要比较全部选项的意义差别。', '不能把熟词生义等同于生僻释义，更不能用一个词替文本承诺圆满结果。'],
        ['词性与结构 → 完整短语与宾语 → 具体情境义 → 前后结果。', '记搭配时同时记情境与边界；若不能排除同样自然的项，说明缺少什么证据。'],
    ),

    'CLOZE-0010': guide(
        '“逻辑错三道，复现错两道”还不能直接说逻辑最弱：要知道各类一共做了多少道。错题分析还要区分当时怎样想、哪里读错，以及重做熟题和第一次做新题分别能说明什么。',
        [
            concept('保存原选择和当时理由', '复盘先记录原选项、正确或合理选项、触发错误的原话、原文证据和遗漏的限制。“我因为 hurried 出现过而选 rushed”比“粗心”具体；若不知道当时原因，就标待核实，不替自己编一个解释。'),
            concept('题型标签不等于错误机制', '一道题可同时有复现、逻辑、情感和搭配证据。为便于本次统计可约定一个主要标签，另记次要标签；错误机制则可能是漏看否定、混淆人物、词义不明或超时。多标签统计必须注明分母和重复计算方式。'),
            concept('同时报告错误数、尝试数和条件', '某类错误率 = 该类错误数 ÷ 该类有效作答数。作答数包含答对的题，不能只统计错题。比较时区分首次作答、看提示作答、读过解析后重做；空白或中断是否计错也应先固定口径。'),
            concept('小样本只能提供待验证的线索', '2/4 比 3/12 的观察错误率高，但四次作答很少，题目难度和内容也可能不同；同一短文的空共享语境，也不是完全独立的样本。错误数与比例都值得看，不能据此断言稳定能力，更不能自动许诺加练后提分。'),
            concept('重做是巩固，新语境才帮助检验迁移', '会重做原题可能来自记住答案，也可能来自理解改进，要听解释。之后用未见过、目标线索相近但内容不同的题，在不看提示的条件下检查；一次新题表现仍不足以宣布彻底掌握。本页展示的例子是讲解，不是读者的未见测验。'),
        ],
        [
            example('错得最多，和在已做题里错误比例最高，不是一回事',
                '原创短文：We wanted to put a notice where people would read it. Near the station, hundreds of people hurried past without stopping. At a small café, far fewer people passed, but many (1) ___ to read the menu outside. We watched them finish reading before going in. We chose the café wall because people there had (2) ___ to read our notice as well. The café owner agreed to display it for a week.\n(1) A. rushed  B. paused  C. shouted  D. struggled\n(2) A. permission  B. money  C. time  D. equipment\n学习者原选：(1) A，(2) C。他认识 rushed 与 paused，并写道：“我选 rushed，因为前面出现了 hurried。”\n同一批20道未看提示的首次作答，以每题一个主要线索标签统计：逻辑12道错3道；复现4道错2道；搭配4道错1道。请解题、定位可观察的错误，并解释下一步该怎样检查。',
                [
                    ('先把两个地点与行动分开', 'hurried past 属于车站附近的人；第一空属于咖啡馆外的人。but 和 watched them finish reading 都说明后者停下来读菜单，第一空选 B. paused。'),
                    ('用选址目的确定第二空', '选址目标是让人阅读，咖啡馆的行为显示他们会停留，因此有 time，第二空选 C；经营者同意张贴不是说所有路人都需要 permission 才能读通知。'),
                    ('用原理由诊断本题，而不臆测', '学习者已认识两词，自己说明因 hurried 复现而选 rushed；可观察错误是把不同地点的人混为同一行动，并漏掉 but 后的阅读行为。可记主要标签“复现”、次要标签“对照”，机制“未核验所指与地点”，不只写粗心。'),
                    ('把每类分母补齐再计算', '逻辑3/12=25%，复现2/4=50%，搭配1/4=25%；本口径每题只计一个主要标签，合计6/20=30%。逻辑错误数最多，复现观察错误率最高，两个结论回答不同问题。'),
                    ('给结论加上样本边界', '复现类只有四道，50% 不能证明它已是稳定最弱项；逻辑有三次错误也值得查看机制。下一步可先复查两道复现错题是否同样混淆所指，再用未见短文检查这种机制是否重现，同时继续记录各类分母和条件。'),
                ],
                '答案：(1) B. paused；(2) C. time。\n补全全文：We wanted to put a notice where people would read it. Near the station, hundreds of people hurried past without stopping. At a small café, far fewer people passed, but many paused to read the menu outside. We watched them finish reading before going in. We chose the café wall because people there had time to read our notice as well. The café owner agreed to display it for a week.\n诊断：本题有原理由支持的错误是把车站的 hurried 套到咖啡馆的人身上，未核验地点、对照与行动。统计：逻辑3/12=25%，复现2/4=50%，搭配1/4=25%，合计6/20=30%。应把复现当作优先核查的候选方向，不能直接宣告稳定最弱或保证加练效果。',
                '错题记录保留“原选择—当时理由—漏掉的证据—可练的动作”；统计同时给分子、分母和是否首次作答，随后用新语境验证怀疑的错误机制。'),
            example('原题全对以后，还要看新语境中的限制是否读清',
                '原创短文：Noor filmed a kite-making workshop outdoors. The wind drowned out the instructor’s voice, so she decided to (1) ___ the explanation again indoors the next day. She kept the outdoor images and asked the instructor to repeat the same instructions into a microphone. After combining the new sound with the images, she checked the whole video. Several instructions were still unclear. The video was (2) ___ ready for class, and another edit was needed.\n(1) A. record  B. erase  C. ignore  D. predict\n(2) A. already  B. always  C. not yet  D. fully\n复盘记录：学习者第一次把(2)选为 already，理由是“声音和画面合在一起就算做好了”，漏掉 still unclear 和 another edit。读过讲解后，他重做6道原错题，答对6道；后来独立首次作答5道未见过的相关新题，答对3道，另2道都漏读限制或否定。请解释这两组记录分别能证明什么。记录中的“未见过”是对该学习者当时而言，本页短文已向你展示，不能再算你的新题证据。',
                [
                    ('由缺陷与补救动作确定第一空', '原录音被风声盖住；让讲解者对着麦克风重复同样内容，是重新录制，第一空选 A. record。保留户外画面不等于删除或预测讲解。'),
                    ('让明确限制决定第二空', 'still unclear 与 another edit was needed 说明还没达到可用于上课的状态，not yet 选 C。already、always 和 fully 都把视频描述为已经、一直或完全就绪，与仍有讲解不清、必须再剪辑的证据冲突。'),
                    ('把错误写成可检查的阅读动作', '原理由把完成一道工序误当成完成全部作品，同时漏看质量检查后的限制。可练的动作是回填后圈出 still、not、yet 等词，再用一句话区分“做了什么”和“是否已达到目标”。'),
                    ('分别解释熟题与新题记录', '原错题6/6=100% 是读过讲解后的重做结果，说明能在熟悉材料中答对，不能单独排除答案记忆。新题3/5=60% 是该学习者当时首次独立作答；两组条件不同，不能直接把百分比涨跌当成能力升降。'),
                    ('用新题错误提出有限结论和下一步', '新题两次仍漏限制，说明这一错误机制在这五题中再次出现，尚需检查迁移；样本小、难度也未必相同，不能宣布稳定水平。回看两题的原理由，再在不同新语境中练习“完成一道工序与达到全部要求”的区分，并记录无提示解释。'),
                ],
                '答案：(1) A. record；(2) C. not yet。\n补全全文：Noor filmed a kite-making workshop outdoors. The wind drowned out the instructor’s voice, so she decided to record the explanation again indoors the next day. She kept the outdoor images and asked the instructor to repeat the same instructions into a microphone. After combining the new sound with the images, she checked the whole video. Several instructions were still unclear. The video was not yet ready for class, and another edit was needed.\n诊断：完成合成不等于视频已经合格；still unclear 和 another edit 限定了结果。熟题重做6/6与未见题首次3/5需分别记录；后者还有2道漏限制，提示迁移仍需核查。读懂本页或重做全对，都不会自动构成掌握或提分的证明。',
                '给每条成绩标明“熟题重做/未见首次、是否看提示、题数、主要错误机制”。选择新材料检查解释能否迁移，而不是把重复同题的正确率直接当能力结论。'),
        ],
        [contrast('逻辑3/12：错3道，观察错误率25%', '复现2/4：错2道，观察错误率50%', '错误数与错误率须一起看，小分母下的排序仍是暂时线索。'), contrast('读过解析后原题6/6：熟悉材料中的表现', '未见题首次3/5：不同条件下的初步迁移信息', '不可混算，也不能由任一小样本自动宣布掌握。')],
        ['不要只数错题而遗漏答对题作为分母，也不要把多标签重复计数藏起来。', '不要把一次观察到的较高错误率说成永久或稳定最弱项。', '不要用“粗心”代替能被原选择、原理由和证据核验的具体机制。', '不要把阅读讲解、重做熟题或一次小测直接等同于掌握，更不能据此承诺提分。'],
        ['保存原理由与证据 → 区分线索标签和错误机制 → 同时统计错误数与尝试数。', '把首次、提示后和重做分开解释；小样本先作假设，再用未见语境检查迁移。'],
    ),
}


CLOZE_COMPLETE_SOURCES = [
    {'title': 'Cambridge English Grammar Today · Such as', 'url': 'https://dictionary.cambridge.org/uk/grammar/british-grammar/such-as', 'scope': 'CLOZE-0003：such as 引入前述事物的例子；两侧空格的位置判断与多解示例均为原创教学分析。'},
    {'title': 'Cambridge English Grammar Today · While and whilst', 'url': 'https://dictionary.cambridge.org/grammar/british-grammar/while-and-whilst', 'scope': 'CLOZE-0006：while 可表示同时发生或对照；原创短文根据人物、时间和比较方面判断具体作用。'},
    {'title': 'Cambridge Dictionary · Take over', 'url': 'https://dictionary.cambridge.org/dictionary/english/take-over', 'scope': 'CLOZE-0009：take over 可表示开始承担原由他人负责的工作或责任；签到台短文原创。'},
    {'title': 'Oxford Advanced Learner’s Dictionary · Turn down', 'url': 'https://www.oxfordlearnersdictionaries.com/definition/english/turn-down', 'scope': 'CLOZE-0009：turn down 可表示拒绝提议或邀请，也可表示调低设备音量等；邀请与复习对照原创。'},
    {'title': 'Cambridge Dictionary · Cover', 'url': 'https://dictionary.cambridge.org/dictionary/english/cover', 'scope': 'CLOZE-0009：cover 的费用及包含相关用法；房间和麦克风收费情境原创。'},
    {'title': 'Cambridge Advanced Learner’s Dictionary · Address (publisher sample)', 'url': 'https://assets.cambridge.org/97805215/31054/sample/9780521531054ws.pdf', 'scope': 'CLOZE-0009：address 作动词表示关注或处理问题，并非无条件保证解决；噪声处理过程与结果分析原创。'},
]
