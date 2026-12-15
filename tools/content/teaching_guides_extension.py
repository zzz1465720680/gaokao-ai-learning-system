"""CONTEXT RECONSTRUCTION: READ-0005 only, not the full original module.

The complete visible entry incorporates the authorized meaning bridge and the
evidence-strict reciprocal-sharing correction. Other original lessons and the
EXTRA_SOURCES array are not reconstructed from unseen text.
"""

from .teaching_guides import concept, example, contrast, guide


EXTRA_GUIDES = {
    'READ-0005': guide(
        '段落主旨不是把最长的一句抄出来，也不只是找出现最多的名词。读完后要能说：“这一段围绕谁或什么，主要告诉我哪一件事？”',
        [
            concept('主题对象 + 主要陈述，才接近主旨', '“学校图书馆”只是话题，范围太空；“学校图书馆通过三项小调整方便学生找书”才说清本段的主要内容。概括时既要有谈论对象，也要有作者围绕它做出的核心说明。'),
            concept('细节各有任务：举例、原因、结果或对比', '出现 for example、because、as a result 等时，辨认后面是在支撑哪句话。一个有趣的数字或故事不一定就是主旨；多条细节若共同说明一个做法或变化，需要把它们归在同一个上位意思下。'),
            concept('主题句可能在开头、结尾，也可能没有明说', '段首常提供方向，但可能只是背景或旧问题；转折后、总结句或全段共同信息也可能承担核心。把候选主旨放回每一句，看是否能解释主要细节，不按固定位置押答案。'),
            concept('范围要刚好：不过窄，不过宽，不增补', '只概括一种方法会遗漏其他并列方法；写成“科技改变所有学校”又超出一个班级的小实践。主旨可以压缩细节，不能扩大对象、改变态度，或加上没有证据的效果。'),
        ],
        [
            example('三项改变共同在解决什么？', '原创段落：At Westfield School, students often struggled to find suitable books. The librarian added coloured labels to show reading levels. She also placed short book reviews beside the shelves and set up a table where students could exchange recommendations. These small changes helped students choose books with less confusion.\n词语提示：suitable 合适的；shelves 书架；recommendations 推荐。\n示范任务：概括全段主要内容。', [
                ('先读懂发生了什么', '学生常常难以找到合适的书。图书管理员加上彩色标签，标示阅读级别；还在书架旁放了简短书评，并设了一张桌子，让学生交流荐书意见。She 指这位图书管理员，These small changes 指标签、书评和交流桌这几项调整。它们让学生选书时少些困惑。'),
                ('逐句写一个功能标签', '首句提出选书困难；第二句介绍分级颜色标签；第三句再介绍短书评和推荐交流台；末句总结小调整的效果。'),
                ('合并并列细节', '标签、书评、交流台是三项具体做法，不能只挑颜色标签当主旨。共同目的都是让学生更容易选到合适的书。'),
                ('用覆盖范围检验概括', '“图书管理员的小调整帮助学生选书”能覆盖问题、做法与结果；“学校增加了藏书量”文中未说；“图书馆的历史”也没有依据。'),
            ], '主旨：Small changes in a school library made choosing books easier.\n学校图书馆通过几项小调整，让学生更容易选书。', '遇到一段连续列出两三项做法，先找它们共同服务的对象和目的。概括可省略具体方法名，但不能省掉共同中心。'),
            example('没有主题句时，从共同信息归纳', '原创段落：During the school repair day, a retired mechanic showed the students how to mend a bicycle chain. In return, the students helped him scan several old photographs. At the next table, a local resident taught a boy to sew on a button, and he showed her how to enlarge the text on her phone.\n词语提示：mechanic 机械修理工；in return 作为回报；enlarge 放大。\n示范任务：概括这段为什么并列写两组活动。', [
                ('先列出两组具体事件', '第一组：退休机械修理工教学生修车链，学生帮他扫描旧照片；第二组：本地居民教男孩缝纽扣，男孩教她放大手机文字。'),
                ('寻找共同方向而不是共同名词', '每组都有一方示范修理或缝补，另一方回报以扫描照片或放大手机文字的帮助；共同点是参与者相互分享技能，而不只是有人修东西。'),
                ('检查是否概括过头', '可以说活动中的参与者互教技能；不能说年轻人技术一定更好，也不能说所有居民因此形成终身友谊，这些比较和后果都没写。'),
            ], '主旨：Participants shared useful skills with one another at the event.\n活动中的参与者相互分享实用技能。', '没有现成主题句时，用“几件事共同证明了什么”归纳；不要为了寻找首句答案，把后面的反向帮助丢掉。'),
        ],
        [
            contrast('“图书馆用了彩色标签”：只覆盖一个细节', '“几项调整帮助学生选书”：覆盖全段主要信息', '把候选主旨逐句对照，检查是否漏掉并列的重要信息。'),
            contrast('“参与者相互分享技能”：贴近两组证据', '“年轻人比成年人更有能力”：强加比较', '概括允许压缩，不能把互补关系改成高低评判。'),
        ],
        ['不要把背景句、举例句和主题句一律按位置判定。', '不要因选项重复原文某个醒目词就认为它覆盖全段。', '段落主旨只需覆盖这一段，不必强行概括尚未读到的全文。'],
        ['逐句辨功能 → 找共同中心 → 写出对象与主要陈述。', '用“覆盖主要信息、不扩大范围、不增补结论”检验概括。'],
    ),
}
