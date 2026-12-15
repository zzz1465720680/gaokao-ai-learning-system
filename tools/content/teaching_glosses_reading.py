"""Contextual reading help for five reading-comprehension lessons.

Each outer list follows the existing guide's example order. Every text anchor
is an exact, contiguous excerpt from that example's problem or answer. Empty
lists preserve slots where the existing explanation needs no new word help.
These AI-authored glosses are not independently teacher-reviewed.
"""


READING_GLOSSES = {
    'READ-0002': [
        [
            {'text': 'beekeepers', 'meaning': '养蜂人', 'note': ''},
            {'text': 'wooden boxes', 'meaning': '木箱', 'note': 'wooden 说明箱子的材料是木头。'},
        ],
        [
            {'text': 'during the move', 'meaning': '搬运东西的过程中', 'note': 'move 在这里是名词，指这次搬运。'},
            {'text': 'up three flights of stairs', 'meaning': '沿楼梯向上搬过三段楼梯', 'note': 'flight 在这里指一段楼梯；原文没有说最终到了几楼。'},
        ],
    ],
    'READ-0005': [
        [],
        [
            {'text': 'him', 'meaning': '他，即前面的退休机械修理工', 'note': '学生帮这位机械修理工扫描旧照片。'},
            {'text': 'he showed her', 'meaning': '男孩向那位居民示范', 'note': 'he 指男孩，her 指教他缝纽扣的居民；后面说示范怎样放大手机文字。'},
        ],
    ],
    'READ-0006': [
        [
            {'text': 'searched by date', 'meaning': '按日期查找', 'note': '这里说学生查找通知的方式。'},
            {'text': 'It kept the longer notices below', 'meaning': '团队把较长的通知保留在下方', 'note': 'It 指学生团队；below 说的是布告栏上短变更清单下方的位置。'},
        ],
        [],
    ],
    'READ-0007': [
        [
            {'text': 'stay with their own object', 'meaning': '留在自己带来的物品旁参与', 'note': '访客要留下来一起参与，而不是只把坏东西放下就走。'},
            {'text': 'let the owners try it themselves', 'meaning': '让物主亲自尝试刚示范的修理操作', 'note': 'themselves 强调物主自己动手；it 指前面讲解的操作。'},
            {'text': 'Their owners still left with a clearer idea of the problem', 'meaning': '那些物主离开时仍更明白物品的问题', 'note': 'Their 指前面未能修好的物品；left 是“离开”，不是“剩下”。'},
        ],
        [
            {'text': 'no longer trusted the damaged handle for carrying a hot drink', 'meaning': '不再放心用损坏的把手端热饮', 'note': 'no longer 是“不再”。'},
            {'text': 'keeping something did not always mean using it exactly as before', 'meaning': '留着一件东西，不一定意味着还要完全照以前的方式使用它', 'note': 'it 指留着的那件物品；not always 是“不一定、并非总是”，不是“一定不”。'},
        ],
    ],
    'READ-0008': [
        [
            {'text': 'seedlings', 'meaning': '幼苗', 'note': ''},
            {'text': 'bent their stems', 'meaning': '把它们的茎吹弯了', 'note': '动作的施加者是前面的 strong wind（强风）；their 指这些幼苗。'},
            {'text': 'stood upright again', 'meaning': '重新挺立起来', 'note': '这里说多数幼苗的状态。'},
            {'text': 'within a day', 'meaning': '在一天之内', 'note': '说明重新挺立所用的时间。'},
        ],
        [
            {'text': 'tablet', 'meaning': '平板电脑', 'note': '这里是电子设备，不是药片。'},
            {'text': 'its battery', 'meaning': '这台平板电脑的电池', 'note': 'its 指前面的平板电脑。'},
            {'text': 'After being connected to the charger for a while, it worked again.', 'meaning': '接上充电器一会儿后，它又能工作了。', 'note': 'it 指平板电脑；for a while 是“一会儿”。'},
        ],
    ],
}
