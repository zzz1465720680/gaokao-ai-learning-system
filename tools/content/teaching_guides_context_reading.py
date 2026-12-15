"""CONTEXT RECONSTRUCTION: two complete visible lesson entries only.

READ-0007 and READ-0016 are transcribed from source text visible in the old tool
results. The full original module and its references array are not recovered.
"""

from .teaching_guides import concept, example, contrast, guide


CONTEXT_READING_GUIDES = {
    # 标题判断
    'READ-0007': guide(
        '标题像给整篇文章写一个短短的名字。它不用把每个细节塞进去，却要让人猜对文章主要在讲什么、重点是什么，以及结论有多大。某个词出现很多次，只能帮你找方向，不能替你选标题。',
        [
            concept('先写一句自己的概括，再看标题', '可以从“谁/什么，遇到什么情况，发生什么变化或得到什么解释”入手。叙事可能重点在变化，说明文可能重点在机制，讨论文可能重点在比较与限制。概括以实际全文为准，不先套固定文体结论。'),
            concept('覆盖主线，不等于列全细节', '标题可以抓住组织全文的一条线，把一项活动的目的、过程和结果包在里面。它不必写出每个人名、每件工具或每段中的一个名词；只概括偶然小细节才可能过窄。'),
            concept('既查范围，也查结论有没有被加大', '一间修理室的尝试，不能命名成世界修理业的全部历史；有人学会一点技巧，也不能改成所有居民都成为专家。过宽与夸大相关，却不完全一样：一个是范围失焦，一个是声称了未被证明的结果。'),
            concept('同义概括可以胜过原词堆叠', '标题可以用新的词组概括全文，不要求复制高频词。生动标题或比喻也可能合适，但必须说得出它对应哪条主线；“听着好看”或“词都认识”都不能单独决定答案。'),
        ],
        [
            example('一张修理桌的主线，不只是一罐胶水',
                '''原创完整示范短文。
[1] On the first Sunday of each month, a corner of Brook Lane Hall becomes a repair table. Residents bring small household objects and work beside volunteers. The organisers ask visitors to stay with their own object, so the session is more than a place to leave something broken.
[2] When Ellen brought a wooden toy with a loose wheel, a volunteer showed her how to find the worn part before choosing a repair. At another table, neighbours compared ways of stitching torn bags. They explained each step and let the owners try it themselves.
[3] Some objects could not be repaired with the tools available. Their owners still left with a clearer idea of the problem. The organisers kept a list of skills people wanted to share at the next session. They described the table as a way to care for objects and learn from one another, not as a promise to fix everything.
示范问题：Which title best represents the passage?
A. The Complete History of Household Repairs
B. Checking the Loose Wheel of a Wooden Toy
C. A Repair Table Where Neighbours Learn Together
D. How Every Resident Became a Repair Expert
读词提示：household＝家用的；worn＝磨损的；stitch＝缝补；expert＝专家。''',
                [
                    ('用一句话收拢三段', '居民带物品来，与志愿者一起查问题、尝试修理并交流技巧；即使修不好，也可多理解问题。主线是共同修理中的学习，而不只统计修好多少件。'),
                    ('给各段找在主线中的位置', '第一段介绍参与方式，第二段用玩具与袋子展示共同操作，第三段说明限制及延续交流的计划。C 能把这些作用连起来，不必列出所有物品。'),
                    ('核对过宽的选项', 'A 扩大成全部家用品修理史；文中没有历史发展过程，范围远超过一个地点的活动。不是因为 history 这个词难，而是文章没有相应内容。'),
                    ('核对真实细节是否足够', 'B 的松动轮子确实出现在第二段，所以很容易让人觉得对得上；但它只是参与者共同查问题的一个例子，不能涵盖缝包、参加方式和邻里分享。真实不等于适合做全文标题。'),
                    ('核对夸大结果', 'D 的 every、expert 将参与学习变成全体成专家；末段还明确说不能修好所有物品。C 的 learn together 描述实际过程，没有承诺全能结果。'),
                ],
                '选 C：A Repair Table Where Neighbours Learn Together。它既点明修理活动，也点明全文反复展开的共同学习方式。A 过宽，B 只概括真实的局部细节，D 夸大结果。',
                '比较标题时给它配一句话：“这篇文章主要是关于……”。如果配出来只剩一段细节，或变成文章没有讨论的大领域，就回到全文主线。'),
            example('合适的标题，可以不重复文章里的物品名',
                '''原创完整示范短文。
[1] When the handle broke off Mina's favourite mug, she left it beside the sink for several days. Her grandfather had painted its blue birds, and she did not want to throw the mug away. Yet she no longer trusted the damaged handle for carrying a hot drink.
[2] One afternoon, she noticed pencils rolling across her desk. She cleaned the mug and placed it on a low shelf within easy reach. The round opening held her pencils, and the birds faced the chair where she drew. She did not glue the handle back or pretend the mug was ready for tea again.
[3] The change did not erase the damage. It gave a valued object a different place in her everyday life. Mina later said that keeping something did not always mean using it exactly as before.
示范问题：Which title best fits the whole passage?
A. A New Use for an Old Favourite
B. The Blue Birds Painted by a Grandfather
C. A Method for Repairing Every Broken Handle
D. Why New Cups Are Always Better
读词提示：mug＝马克杯；handle＝把手；valued＝珍爱的；erase＝消除。''',
                [
                    ('先追踪变化，不只数名词', '杯子原先盛热饮，把手坏后闲置，后来装铅笔。祖父画的鸟解释她为何珍爱它，但主要事件是旧物得到新用途。'),
                    ('检查标题 A 的同义概括', 'old favourite 指珍爱的旧杯，new use 指装铅笔；没有照抄 mug、pencils，也仍准确命名全篇的变化。不能因标题缺高频词 mug 而排除。'),
                    ('解释熟悉细节为何不够', 'B 几乎全是文中出现的词，却只描述图案和来历，遗漏把手损坏、改作笔筒以及最后的想法；词汇重合高不等于范围合适。'),
                    ('分别核对另外两项的错误', 'C 声称教修所有把手，可正文明确没有把把手粘回去；D 把故事变成赞美新杯子的普遍判断，正文没有购买新杯，更没有 always 的依据。'),
                    ('保留结局的限定', '新用途不等于杯子修好，也不等于破损没有影响。A 只说改变用途，符合第三段“损伤仍在”的限制，比“恢复如新”准确。'),
                ],
                '选 A：A New Use for an Old Favourite。一个珍爱的旧杯虽然损坏，仍能通过新用途留在生活里。标题可作同义概括，不必复制 mug 或 pencils。',
                '对于故事类标题，试着写“开始怎样→后来怎样”。再检查候选是否抓住这个变化，以及有没有把有限结果说成彻底修好或普遍规律。'),
        ],
        [contrast('涵盖主要对象与贯穿全文的变化', '罗列每段出现过的全部名词', '全文概括需要组织主线，不需要把标题写成目录。'), contrast('A New Use for an Old Favourite：同义概括', 'The Blue Birds ...：原词很多但只抓细节', '看意义覆盖，不凭原词数量决定。')],
        ['标题不一定包含高频原词，也不一定复述最后一句。', '过窄、过宽、夸大和无依据是不同问题，说明具体错在哪里。', '带有限定或较朴素的标题仍可能准确，不要仅按新颖程度选择。'],
        ['概括全文主线 → 比较候选范围 → 检查限制与新增结论。', '标题可以换词，但不能把文章换成另一篇。'],
    ),

    # 逻辑关系·因果
    'READ-0016': guide(
        '“这之后发生了那件事”和“这导致了那件事”不一样。阅读里先看作者到底给了哪一种关系，再判断选项有没有把时间顺序、同时变化或某人的猜测偷偷升级成原因。',
        [
            concept('先按意义画出原因到结果的方向', 'A caused B 与 B resulted from A 都表示 A → B，词序却不同。because 常引出原因，so/therefore 常引出结果或推论；不能把排在前面的句子永远当原因，也不能见 therefore 就默认后面的结论已经被充分证明。'),
            concept('时间先后和相关都不自动证明因果', '一项活动开始后借书增加，可能与活动有关，也可能同时有其他变化。两组人表现不同，还要问分组前是否已不同、参加是否自选、测的是否同一指标。指出这些缺口，不是在断言活动完全没有作用。'),
            concept('文本说谁导致了什么，仍要保留范围', '“这次报告认为纸张卡住导致延迟”可回答报告中的原因；不能自行扩大成这台机器所有故障都由纸张造成。contributed to 表示起了作用，不自动等于唯一原因；may 表示可能，也不等于已证明。'),
            concept('因果链可以跨句，但不能倒推唯一原因', 'A 导致 B，B 又导致 C，文本证据充分时可以连成 A → B → C。只看到 C，并不就能排除其他原因；也不能把结果反写成原因。每一根箭头都要能找到证据。'),
        ],
        [
            example('纸张卡住，怎样一步步影响通知分发？',
                '''原创完整示范短文。
[1] The drama club planned to hand out its programmes at five. At four, the printer stopped while the club secretary was producing the final copies. The front desk received the programmes twenty minutes later than planned.
[2] The technician's report explained what had happened. Several curled sheets had jammed the paper feeder, preventing more sheets from entering. Clearing them and restarting the print job took extra time, so the secretary could not send the programmes to the front desk by five.
[3] The report identified this paper jam as the cause of that day's printing delay. It did not say that the printer was permanently damaged. The club kept the remaining paper flat and tested a few sheets before the next print job.
示范问题：According to the report, why did the front desk receive the programmes late?
A. The secretary decided to cancel the play.
B. A paper jam interrupted printing and took time to clear.
C. The late delivery caused the sheets to become curled.
D. The printer could never produce another programme.
读词提示：programme＝演出节目单；curled＝卷曲的；paper feeder＝进纸器；jam＝卡住。''',
                [
                    ('先分开时间描述与原因证据', '第一段只说打印停止、节目单晚到，给了事件时间线；第二段才由技术报告解释卡纸和处理时间，不能只因先停机后晚到就完成因果判断。'),
                    ('逐条连出已有箭头', '卷曲纸卡住进纸器 → 无法继续进纸 → 清理和重启花额外时间 → 无法在五点前送到。每步都在报告中有对应内容。'),
                    ('核对选项 B 的概括', 'interrupted printing 对应停止进纸，took time to clear 对应清理耗时，两项共同说明这次延迟。它没有额外增加秘书动机或机器长期状态。'),
                    ('检查因果倒置和无依据', 'C 把晚送达反写成纸张卷曲的原因，方向与报告相反；A 引入取消演出，完全没有证据。迟到不意味着取消。'),
                    ('限制结论适用范围', 'D 的 never 声称机器此后永久不能打印，与报告明确未判断永久损坏不同。当前答案只解释这一天的延迟，不能用于所有以后故障。'),
                ],
                '选 B。根据这份报告，卡纸中断打印，清理及重启所需时间造成了本次送达延迟。因果链方向是“卡纸→打印延误→送达晚”，不能倒过来。',
                '问 why 时先找真正解释原因的句子，再把中间步骤连接起来。若只是前后发生而无解释证据，就先保留因果上的不确定。'),
            example('读书活动参加者读得更多，能证明活动造成差异吗？',
                '''原创完整示范短文；以下数字是教学情境设定，不是真实研究数据。
[1] A library invited adults to join an optional reading circle. Ten joined and twenty declined. In the following month, members of the circle reported finishing an average of three books, while the other group reported one. A notice called the difference “a useful starting point for discussion”.
[2] The organiser checked an earlier questionnaire. Before the circle began, the people who later joined had already reported reading more often. Participants had chosen whether to join; the library had not assigned them to comparable groups. Both sets of figures came from the readers' own reports.
[3] The organiser said the circle might encourage reading, but this comparison alone did not show how much of the difference it caused. She suggested gathering more information before making a stronger claim. The report did not measure reading comprehension or examination scores.
示范问题：Which conclusion is supported by this comparison?
A. Joining the circle caused every member to read exactly two extra books.
B. The circle could not possibly help anyone read more.
C. Members reported a higher average, but the comparison does not establish how much the circle caused it.
D. The circle proved that all readers would understand every book better.
读词提示：optional＝自愿的；average＝平均数；questionnaire＝问卷；comparable＝可比较的；comprehension＝理解。''',
                [
                    ('先照原样读出观察结果', '后一个月，参加者自报平均三本，未参加者自报平均一本。平均差两本是组间汇总差，不是说每个人都恰好差两本。'),
                    ('找不能忽略的先前差异', '参加者是自己选择加入的，而且活动前已报告更常读书。两组起点不同，不能把活动后的全部差异都归给活动。'),
                    ('保留数据来源和测量对象', '数据来自自报的读完本数，不是独立核实的阅读时长，更不是理解力或考试成绩。D 既更换指标，又扩大到 all/every。'),
                    ('区分证据不足与效果为零', 'A 把组间差额改成每个人由活动造成的增长；B 则走向另一极端，声称绝无帮助。当前比较不足以确定因果大小，不等于证明没有作用。'),
                    ('核对 C 的两部分', '前半保留已观察到的平均数差异，后半保留作者对因果的限制。两部分合起来，既不丢数据，也不把 may 升级为 proved。'),
                ],
                '选 C。参加者报告了更高的平均读书本数，但自选参加和已有差异使这项比较不能确定活动造成了多少变化。不能推出每人增加两本，也不能推出活动毫无作用。',
                '遇到“参加者比未参加者更好”，检查起点、分组方式、同一时期的其他变化和所测指标。把“看见差异”与“解释差异的原因”分开写。'),
        ],
        [contrast('The feeder jammed, so printing stopped.：文中给出因果解释', 'Printing stopped after the meeting.：只给时间先后', 'after 不单独承担 because 的因果含义。'), contrast('当前比较未证明活动造成差异', '当前比较证明活动没有任何作用', '证据不足不能被反写成效果为零。')],
        ['不要把 therefore 后的任何内容都当正确答案或已被证明的结论。', '组平均差异不等于每个人的变化，更不自动等于干预效果。', '有因果标记也要看是谁提出判断、结论覆盖谁以及语气有多强。'],
        ['事件/数据 → 文本给出的关系 → 每步证据 → 因果方向与范围。', '相关、先后、可能原因和已支持的原因分别表达。'],
        [{'text': 'Several curled sheets', 'role': '报告中的起因', 'note': '几张卷曲的纸'}, {'text': 'had jammed the paper feeder', 'role': '发生的故障', 'note': '卡住进纸器'}, {'text': 'preventing more sheets from entering', 'role': '解释后果', 'note': '使后面的纸无法进入；需连同清理耗时理解送达延迟'}],
    ),
}
