"""Whole meanings and sentence roles for existing word-form examples.

Sentences are copied exactly from the current FILL-0005/6/7 worked answers.
These maps explain the already-shown examples; they add no exercise or score.
AI-authored explanations remain subject to independent content review.
"""


def part(text, role, note):
    return {'text': text, 'role': role, 'note': note}


def sentence(text, meaning, parts):
    return {'sentence': text, 'meaning': meaning, 'parts': parts}


WORD_FORM_SENTENCE_MAPS = {
    'FILL-0005': [
        [
            sentence(
                'The accuracy of the measurements mattered because a small error could change the result.',
                '测量的准确性很重要，因为一个小误差就可能改变结果。',
                [
                    part('The accuracy ', '主句主语的中心', 'accuracy 是名词，表示“准确性”；这里谈论的是一种性质，不是直接说某次测量“准确”。'),
                    part('of the measurements ', '说明是哪方面的准确性', '表示“这些测量的”；与前面的 The accuracy 合在一起构成主句主语。'),
                    part('mattered ', '主句谓语', 'matter 在这里是动词，表示“有关系、很重要”；过去式 mattered 对应这次测量情境。'),
                    part('because ', '引出原因从句', '说明为什么测量准确性重要；原因是误差可能影响结果。'),
                    part('a small error ', '原因从句主语', '表示“一个小误差”；error 是可数名词，这里用单数。'),
                    part('could change ', '原因从句的完整谓语', 'could 加动词原形 change，表示可能改变；没有说这次已经出现了误差或结果已经改变。'),
                    part('the result.', '原因从句宾语', '表示这项测量相关的结果，是可能被改变的对象。'),
                ],
            ),
            sentence(
                'The students therefore measured each length accurately.',
                '因此，学生们准确地测量了每一段长度。',
                [
                    part('The students ', '主语', '指前文科学社团的学生，是进行测量的人。'),
                    part('therefore ', '承接前句的结果关系', '表示“因此”，把重视准确性与后面的测量做法联系起来。'),
                    part('measured ', '谓语', 'measure 的过去式，表示“测量了”；句子已经有这个谓语，不需要把准确性再写成一个动作。'),
                    part('each length ', '宾语', '表示“每一段长度”，是被测量的对象；each 后使用单数名词 length。'),
                    part('accurately.', '修饰测量方式的状语', '副词 accurately 说明测量做得准确；与前一句作主语中心的名词 accuracy 职能不同。'),
                ],
            ),
        ],
        [
            sentence(
                'Their advice was helpful, so we found the right entrance.',
                '他们的建议很有帮助，因此我们找到了正确的入口。',
                [
                    part('Their advice ', '第一个分句的主语', '指前文两位志愿者给的建议；advice 在这里是不可数名词，并非因给建议的人有两位就加 s。'),
                    part('was ', '连系动词', '把建议与它的性质连接起来；这里不是“was 加过去分词”的被动结构。'),
                    part('helpful, ', '表语：说明建议的性质', '形容词 helpful 表示“有帮助的”；它说明 advice 怎么样，不说明某个动作怎样做。'),
                    part('so ', '连接结果分句', '表示前面的帮助带来后面的找到入口；这里两个分句都有各自的主语与谓语。'),
                    part('we ', '第二个分句的主语', '指前文在服务台询问的人，与提供建议的两位志愿者分开。'),
                    part('found ', '第二个分句的谓语', 'find 的过去式，表示“找到了”，是已经发生的结果。'),
                    part('the right entrance.', '第二个分句的宾语', '表示“正确的入口”；right 在这里不是“右边的”。'),
                ],
            ),
            sentence(
                'They also helpfully drew the route on our map instead of merely pointing outside.',
                '他们还帮忙在我们的地图上画出了路线，而不是只朝外指一指。',
                [
                    part('They ', '主语', '指前文两位志愿者，是画路线的人。'),
                    part('also ', '表示补充的副词', '表示除了前句给建议外，他们还做了后面的事。'),
                    part('helpfully ', '修饰画路线这一做法的副词', '说明这一做法给人帮助；这里用副词帮助描述动作，与 advice was helpful 中的形容词不同。'),
                    part('drew ', '谓语', 'draw 的过去式，表示“画出了”；不要把不规则过去式 drew 误认成别的词。'),
                    part('the route ', '宾语', '表示去正确入口的路线，是画出的内容。'),
                    part('on our map ', '说明画在哪里', '路线画在询问者的地图上；our 与前句 we 指同一方。'),
                    part('instead of merely pointing outside.', '说明没有采用的简单做法', 'instead of 表示“而不是”；of 后用 pointing。merely 是“只是”，outside 是“朝外面”，并没有给出具体方向。'),
                ],
            ),
        ],
    ],
    'FILL-0006': [
        [
            sentence(
                'Route B is shorter than Route A, while Route C is the shortest of all four.',
                'B 路线比 A 路线短，而 C 路线是四条路线中最短的。',
                [
                    part('Route B ', '第一个分句主语', '这里先谈 B 路线；前文给出 B 为 4 km，A 为 6 km。'),
                    part('is ', '第一个分句的连系动词', '把 B 路线与后面较短的性质联系起来。'),
                    part('shorter ', '表语：比较级', '表示“更短”，这一处比较的是 B 与 A，不因全文一共出现四条路线就改成最高级。'),
                    part('than Route A, ', '明确比较对象', '说明 B 与 A 比，而不是此处同时与其余三条都比。'),
                    part('while ', '引出对比性从句', '这里用来对照两个判断：B 比 A 短，以及 C 在四条中最短；不是要求后句选择相反性质。'),
                    part('Route C ', '第二个分句主语', '前文给出 C 为 3 km，比 A、B、D 的 6、4、5 km 都短。'),
                    part('is ', '第二个分句的连系动词', '把 C 路线与后面的最短这一性质联系起来。'),
                    part('the shortest ', '表语：最高级', '表示“最短的”；本句在四条路线内比较，用 the shortest。'),
                    part('of all four.', '限定最高级的比较范围', '这里省略重复的 routes，指前文的全部四条路线；没有比较世界上所有路线。'),
                ],
            ),
        ],
        [
            sentence(
                'She read more carefully than before, and the second recording was much clearer than the first.',
                '她比先前读得更仔细了，而且第二次录音比第一次清楚得多。',
                [
                    part('She ', '第一个分句主语', '指前文的 Ada；比较的是她两次朗读的表现，不需要换成两个人。'),
                    part('read ', '第一个分句谓语', '这里是过去时，拼写与原形相同；前文已经说明她在第二次放慢速度并检查每个词尾。'),
                    part('more carefully ', '修饰朗读方式的比较形式', 'carefully 是副词，more carefully 整体表示“更仔细地”；原题的 more 已给出，空格只填 carefully。'),
                    part('than before, ', '说明朗读方式的比较对象', '表示与她先前那次相比，联系前文第一次录音的情境理解。'),
                    part('and ', '连接两个分句', '把朗读方式与录音清楚程度两个判断接起来；后一个分句有自己的主语。'),
                    part('the second recording ', '第二个分句主语', '这里评价的是第二次录音，主语不再是 She。'),
                    part('was ', '第二个分句的连系动词', '将录音与后面的清楚程度联系起来。'),
                    part('much clearer ', '表语：形容词比较级及程度', 'clearer 说明录音更清楚；much 修饰比较级，表示“……得多”，不写成 much more clearer。'),
                    part('than the first.', '说明录音的比较对象', 'the first 指第一次录音，省略了已能明确知道的 recording。'),
                ],
            ),
        ],
    ],
    'FILL-0007': [
        [
            sentence(
                'At the craft workshop, three boxes of paper were placed on the table.',
                '在手工活动中，三盒纸被放在了桌上。',
                [
                    part('At the craft workshop, ', '交代活动情境', 'workshop 这里指手工实践活动，不必理解成生产车间。'),
                    part('three boxes ', '主语的中心：计数容器', '数的是三个盒子，box 的复数写 boxes；不能因纸不可数就把 boxes 也改为单数。'),
                    part('of paper ', '说明盒中装的东西', '这里是“三盒纸”，不是“三个纸做的盒子”；与 three boxes 一起构成完整主语。'),
                    part('were placed ', '完整谓语：过去时被动', '表示这些盒子被放置；主语中心是复数 boxes，使用 were。句子没有交代是谁放的。'),
                    part('on the table.', '放置地点', '表示放在桌面上；the table 是这次活动情境中的桌子。'),
                ],
            ),
            sentence(
                'Before they started, the teacher gave them some advice about using scissors.',
                '他们开始前，老师给了他们一些关于使用剪刀的建议。',
                [
                    part('Before ', '引出时间从句', '表示后面这件开始的事之前；不是说老师等他们开始后才给建议。'),
                    part('they started, ', '时间从句中的事件', 'they 指前文分享材料的六个孩子，started 是这个从句的谓语；句子没有另给具体开始时刻。'),
                    part('the teacher ', '主句主语', '给建议的人是老师。'),
                    part('gave ', '主句谓语', 'give 的过去式，表示“给了”。'),
                    part('them ', '间接宾语：接受者', '指那些孩子；在 gave 后使用宾格 them，不用主格 they。'),
                    part('some advice ', '直接宾语：给予的内容', 'advice 是不可数名词，这里不加 s；some 可以表示“一些”，不要求它后面的名词一律用可数复数。'),
                    part('about using scissors.', '说明建议的主题', 'about 后接 using scissors，表示“关于使用剪刀”；这里没有声称所有孩子已经实际使用了剪刀。'),
                ],
            ),
        ],
        [
            sentence(
                'The teacher’s bag was blue, and the two teachers’ coats were grey.',
                '那位老师的包是蓝色的，而另外两位老师的外套是灰色的。',
                [
                    part('The teacher’s bag ', '第一个分句主语：一位老师的包', 'teacher’s 是单数名词 teacher 加 ’s，指前文高老师的；主语中心是单数 bag。'),
                    part('was ', '第一个分句的连系动词', '与单数 bag 搭配使用 was。'),
                    part('blue, ', '第一个分句表语', '说明包是蓝色的。'),
                    part('and ', '连接并列分句', '继续说明另两位老师的外套颜色。'),
                    part('the two teachers’ coats ', '第二个分句主语：两位老师的外套', 'teachers 已是以 s 结尾的规则复数，表示所属时在后面加撇号；主语中心是复数 coats。'),
                    part('were ', '第二个分句的连系动词', '与复数 coats 搭配使用 were；不是只看撇号前的词就决定整个分句。'),
                    part('grey.', '第二个分句表语', '说明外套是灰色的，没有给出每位老师各带几件。'),
                ],
            ),
            sentence(
                'The children’s hats stayed there until lunch.',
                '孩子们的帽子一直留在那里，直到午餐时。',
                [
                    part('The children’s hats ', '主语：孩子们的帽子', 'children 是 child 的不规则复数，本身不以 s 结尾，表示所属再加 ’s；主语中心是 hats。'),
                    part('stayed ', '谓语', 'stay 的过去式，表示一直留在某处；没有另增加一个动作“取回”。'),
                    part('there ', '地点状语', '指前文孩子们放帽子的那条长凳；原文没有交代老师的包或外套放在哪里。'),
                    part('until lunch.', '说明持续到的时间界限', '表示持续到午餐时；句子没有具体叙述午餐时是谁拿走帽子。'),
                ],
            ),
        ],
    ],
}
