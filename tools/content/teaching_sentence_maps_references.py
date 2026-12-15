"""Source-anchored meanings for articles, prepositions and pronoun references.

The existing examples and their accepted alternatives remain unchanged. Each
map copies one complete answer sentence, with at most two maps per example.
"""
from .teaching_sentence_maps_word_forms import part, sentence

REFERENCE_SENTENCE_MAPS = {
    'FILL-0008': [
        [
            sentence('At a community fair, I met a university student I had never met before.',
                     '在一次社区集市上，我遇到了一位以前从未见过的大学生。', [
                part('At a community fair, ', '交代见面的情境', '本例指一次社区集市；a 在这里引入此前没有特指的一次活动。'),
                part('I ', '主句主语', '指讲述这件事的人，是遇见大学生的人。'),
                part('met ', '主句谓语', 'meet 的过去式，表示这次遇见。'),
                part('a university student ', '主句宾语的中心', '表示一位大学生；university 的开头是辅音音素/j/，所以这里用 a。不能只看字母 u 就选 an。'),
                part('I had never met before.', '修饰 student 的定语从句', '从句中的 I 仍是叙述者，had never met 表示此前从未遇见；被遇见的对象是前面的 student，作宾语的关系词省略了。before 指这次见面以前。'),
            ]),
            sentence('She showed me an unusual instrument from her collection.',
                     '她给我展示了一件自己收藏的不寻常的乐器。', [
                part('She ', '主语', '指前句遇到的那位大学生。'),
                part('showed ', '谓语', 'show 的过去式，这里表示“展示”；没有说她把乐器送给了叙述者。'),
                part('me ', '间接宾语：展示给谁', '指叙述者，用宾格 me。'),
                part('an unusual instrument ', '直接宾语：展示的东西', '表示一件不寻常的乐器；unusual 开头是元音音素，a/an 要按紧接词的读音选，这里用 an。'),
                part('from her collection.', '说明这件乐器的来源', '来自她的收藏，her 仍指那位大学生。原例下一句的 The instrument 就回指这件刚展示的乐器。'),
            ]),
        ],
        [
            sentence('Please close the window.', '请把那扇窗户关上。', [
                part('Please ', '使请求礼貌的用语', '在这里与祈使句配合使用，不是动作的执行者。'),
                part('close ', '祈使句谓语', '用动词原形提出关窗请求；通常省略的主语是听话人 you。'),
                part('the window.', '宾语：双方都能识别的窗户', '前文说明房间只有这一扇窗，而且两人都在窗边；即使这个名词在对话中首次出现，对象仍可识别。'),
            ]),
            sentence('I used a pencil for the sketch, then borrowed a pencil from Mia because mine broke.',
                     '画那幅素描时，我先用了一支铅笔，后来因为我的那支坏了，就向Mia借了另一支。', [
                part('I ', '共用的主语', '前后两个主要动作都是叙述者做的。'),
                part('used ', '第一个主要动作', 'use 的过去式，表示使用了前一支铅笔。'),
                part('a pencil ', 'used 的宾语', '介绍最初使用的一支铅笔。'),
                part('for the sketch, ', '说明使用目的', 'for 引出用途，表示这支铅笔用于画那幅素描。'),
                part('then borrowed ', '接着发生的第二个动作', 'borrowed 也是过去时，与 used 共用 I；then 表示随后，不需要再增加一个主语才能表达第二个动作。'),
                part('a pencil ', 'borrowed 的宾语', '原题明确这是另一支铅笔，不是原来那支；再次出现 pencil 并不强制用 the。'),
                part('from Mia ', '说明向谁借', '表示向Mia借用，说明取得这支铅笔的来源。'),
                part('because ', '引出借笔的原因', '后面的损坏解释为何后来要借另一支。'),
                part('mine broke.', '原因从句', 'mine 相当于 my pencil，作从句主语；broke 是 break 的过去式，这里表示我的那支铅笔坏了。'),
            ]),
        ],
    ],
    'FILL-0009': [
        [
            sentence('Submit the file by 4 p.m.', '最晚在下午4点提交文件；这份通知明确包含正好4点。', [
                part('Submit ', '祈使句谓语', '表示“提交”，向读通知的人提出要求，通常省略主语 you。'),
                part('the file ', '宾语', '指通知要求上传的文件。'),
                part('by 4 p.m.', '截止时间', 'by 在此表示不晚于下午4点；题面特别说明正好4点上传也接受，因此这里的边界包含4点。'),
            ]),
            sentence('Close it before 4 p.m.', '在下午4点以前把门关上。', [
                part('Close ', '祈使句谓语', '表示“关上”，仍是给读通知的人提出要求。'),
                part('it ', '宾语及指代', '回指原通知说的 the door，不是前面的文件或服务台。'),
                part('before 4 p.m.', '关门的时间限制', '本通知要求到4点时门已经关上，这里用 before 表示4点以前，不把正好4点也包括进来。'),
            ]),
        ],
        [
            sentence('After adjusting the lamp, they succeeded in reading it.',
                     '调整灯以后，他们成功读出了标签上的文字。', [
                part('After adjusting the lamp, ', '时间背景', '表示调整灯之后；结合主句，做调整的人是 they 所指的团队。adjusting 不是主句的时态谓语。'),
                part('they ', '主句主语', '指前文试图读清褪色标签的团队。'),
                part('succeeded ', '主句谓语', 'succeed 的过去式，表示成功做到了后面所说的事。'),
                part('in reading it.', '说明成功做到了什么', 'in 后用 reading；it 指前文褪色的标签，不因 lamp 离它更近就指灯。本题也接受 at reading it，本图展示 in 的写法。'),
            ]),
            sentence('They improved the photograph by moving the lamp to one side, so the letters became clearer.',
                     '他们把灯移到一侧，改善了照片的效果，因此字母变得更清楚了。', [
                part('They ', '第一个分句主语', '仍指前文的团队。'),
                part('improved ', '第一个分句谓语', '表示改善了；与后面的 clearer 一起说明效果比先前更好。'),
                part('the photograph ', '第一个分句宾语', '指被改善的照片，是 improved 的动作对象。'),
                part('by moving the lamp to one side, ', '说明采用的方式', 'by 加 moving 短语说明怎样改善；to one side 表示把灯移到一侧，没有指定左边还是右边。原题也接受 through moving...。'),
                part('so ', '连接结果分句', '后面的字母更清楚是前述改善带来的结果。'),
                part('the letters ', '第二个分句主语', '指照片中的文字或字母。'),
                part('became ', '第二个分句的连系动词', 'become 的过去式，表示状态发生了变化。'),
                part('clearer.', '表语：形容词比较级', '表示比先前更清楚；这里说明 letters 的状态，不用修饰动作方式的 clearly。'),
            ]),
        ],
    ],
    'FILL-0010': [
        [
            sentence('We tested them before putting both lamps on the desks.',
                     '把两盏灯放到桌上之前，我们先测试了它们。', [
                part('We ', '主语', '指收到灯并进行测试的人。'),
                part('tested ', '谓语', 'test 的过去式，表示进行了测试，没有给出两盏灯各自的测试结果。'),
                part('them ', '宾语及指代', '指前文的两盏灯，作 tested 的宾语时用 them；不能仅因 one box 更近就改成 it。'),
                part('before putting ', '引出后续放置动作', 'before 后的 putting 不是主句谓语；结合本句，执行测试与放灯的人都是 we。'),
                part('both lamps ', 'putting 的宾语', 'both 表示两盏都包括在内，再次确认 them 指的是灯。'),
                part('on the desks.', '放置地点', '表示放在桌面上；desks 是复数，句子没有说每张桌子放几盏。'),
            ]),
            sentence('Each lamp had a label showing its power rating.',
                     '每盏灯都有一张显示其额定功率的标签。', [
                part('Each lamp ', '主语', '逐一谈每一盏灯，中心名词 lamp 为单数。'),
                part('had ', '主句谓语', 'have 的过去式，表示每盏灯都带有后面的标签。'),
                part('a label ', '宾语', '指灯上的一张标签。'),
                part('showing ', '修饰 label 的分词', '说明标签显示什么；逻辑上是标签显示信息，showing 不是与 had 拼成的完成时谓语。'),
                part('its power rating.', 'showing 的宾语', 'its 表示每一盏灯各自的，不是标签的功率；power rating 表示标签标注的额定功率。'),
            ]),
        ],
        [
            sentence('No teacher was available, so she taught herself by following an illustrated guide.',
                     '当时没有可以请教的老师，所以她按照一本带插图的指南自学。', [
                part('No teacher ', '第一个分句主语', '在当时这个学习情境中，没有可提供帮助的老师。'),
                part('was ', '第一个分句的连系动词', '与单数 teacher 搭配，把主语与 available 的状态连接起来。'),
                part('available, ', '第一个分句表语', '在这个学习情境中表示能提供帮助或可请教。'),
                part('so ', '连接结果分句', '交代她因此选择后面的自学方式。'),
                part('she ', '第二个分句主语', '指Rina，是进行学习的人。'),
                part('taught ', '第二个分句谓语', 'teach 的过去式；taught herself 表示自学。'),
                part('herself ', '反身代词作宾语', '与主语 she 指同一个人Rina，不能用表示物品的 it 来代替。'),
                part('by following an illustrated guide.', '说明自学的方法', '表示照着有插图的指南学习；illustrated 是“带插图的”，following 的执行者仍是Rina。'),
            ]),
            sentence('After several attempts, she found it useful to check the folds before adding glue.',
                     '尝试几次之后，她发现先检查折痕、再加胶水这一做法很有用。', [
                part('After several attempts, ', '时间背景', '表示经过几次尝试后；several 没有给出确切次数。'),
                part('she ', '主语', '仍指学习装订的Rina。'),
                part('found ', '谓语', 'find 的过去式，这里表示发现或认为某种做法怎么样，并非找到一件物品。'),
                part('it ', '形式宾语', '先占住宾语位置，真正被评价的内容由后面的 to check...说明；这里的 it 不指前面的指南。'),
                part('useful ', '宾语补足语', '评价后面检查折痕这件事“有用”；useful 是形容词，作宾语补足语。'),
                part('to check the folds ', '说明被评价的具体做法', '要说的是检查折痕这件事；folds 指装订过程中的折痕。'),
                part('before adding glue.', '限定检查的先后顺序', 'before 引出加胶这一步，表示检查在前、加胶在后。'),
            ]),
        ],
    ],
}
