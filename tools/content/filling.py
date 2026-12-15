from .common import fill, material
MATERIALS=[]
REVISED_AT='2026-09-30'
QUESTION_REVISIONS={
    'CF-01-Q08':'补充were filled和had filled；区分截止时的状态、过去完成被动与fill的不及物用法。',
    'CF-02-Q01':'将篇章首句recently改为last month，明确已结束的过去时间；参考答案仍为invited。',
    'CF-02-Q08':'补充同样表示“在……之后”的单词following。',
    'CF-03-Q02':'补充表示便条用途的to explain，不把现在分词当作唯一可用结构。',
    'CF-03-Q08':'补充has been respecting，允许强调持续、反复遵守安排。',
    'CF-04-Q01':'补充had asked，允许强调在决定布局之前已征询意见。',
    'CF-04-Q06':'补充较正式的搭配focused upon。',
    'CF-04-Q09':'补充表示补充关系的and，并与but/yet的转折关系区分。',
    'CF-05-Q06':'补充in time，区分“及时赶上活动”与on time“按时”。',
    'CF-05-Q09':'补充how和why，区分事实内容、情形与原因三种合理读法。',
    'CF-05-Q10':'补充benefit；both...and连接两个名词短语，不强制每个名词都用复数。',
    'CF-06-Q03':'补充泛指同类可数事物的one，纠正旧解析对one的排除。',
    'CF-06-Q08':'补充have been keeping，允许强调持续、反复保持问题清单简短。',
}
def add(mid,title,body,rows):
    qs=[]
    for i,(kid,answer,why,*accepted) in enumerate(rows,1):
        q=fill(f'{mid}-Q{i:02}',kid,f'第 {i} 空：根据括号提示填适当形式；无提示词的空填一个单词。',answer,why,accepted[0] if accepted else None,mid)
        if q['id'] in QUESTION_REVISIONS:
            q.update(version='2',correction_note=QUESTION_REVISIONS[q['id']],revised_at=REVISED_AT)
        qs.append(q)
    m=material(mid,title,'filling',body,list(dict.fromkeys(q['knowledge_id'] for q in qs)),qs,estimated_minutes=15,instructions='先通读了解事件，再判断每空的句法位置。提交后按时态、语态、非谓语、词性、名词数、关系词等归因；不要只抄正确答案。')
    if mid=='CF-02':
        m['context_revision']={
            'version':'2','revised_at':REVISED_AT,
            'correction_note':'第1句将recently改为last month，明确已结束的过去时间；材料ID和空格顺序不变。',
            'previous_fragment':'Our town museum recently [1] (invite)',
            'replacement_fragment':'Last month, our town museum [1] (invite)',
        }
    MATERIALS.append(m)
add('CF-01','A Pocket Garden', '''Last spring, a group of students [1] (turn) an unused corner of their school into a small garden. At first, they knew very little about [2] (grow) vegetables. Their teacher introduced them to a gardener [3] lived nearby. She advised them to begin with plants that were easy [4] (care) for.

The students divided the land into several [5] (section). Each group was responsible [6] watering one section and keeping a notebook. After a few weeks, they noticed that some plants grew [7] (quickly) than others. Instead of changing everything at once, they compared the amount of sunlight each section received.

By the end of the term, the notebooks [8] (fill) with drawings and observations. The project was [9] useful experience because it taught students to ask questions before drawing conclusions. Looking back, they agreed that patience was just as important [10] knowledge.''',[
('FILL-0002','turned','Last spring 给过去时间锚点，且句子缺谓语；用一般过去时。'),
('FILL-0004','growing','about 为介词，其后动词用-ing形式，不能直接grow。'),
('FILL-0011','who','先行词 gardener 指人，从句缺主语；限制性定语从句可用who/that。',['who','that']),
('FILL-0004','to care','be easy to do 结构；植物是照料对象，for保留在句末。'),
('FILL-0007','sections','several 修饰复数可数名词。'),
('FILL-0009','for','be responsible for 是对某事负责。'),
('FILL-0006','more quickly','than 引出比较，两组生长速度比较；quickly副词比较级more quickly。'),
('FILL-0003','had been filled','had been filled强调截至过去学期结束时已被写满。were filled可描述那时已写满的状态；fill也可作不及物动词表示“变满”，所以had filled也成立。by给出截止点，不独自限定唯一时态或语态。',['had been filled','were filled','had filled']),
('FILL-0008','a','useful以辅音音素 /j/ 开头；泛指一次有用的经历，用a。'),
('FILL-0006','as','as ... as 同级比较结构，第二个as后接比较对象knowledge。')])
add('CF-02','The Recorded Walk', '''Last month, our town museum [1] (invite) students to record short descriptions of local buildings. I chose a bridge [2] name appeared in an old family letter. Before writing the script, I searched the museum records and spoke to two people who remembered the bridge in [3] (they) childhood.

I soon discovered that the accounts were [4] (slight) different. One person remembered a wooden surface, while [5] other described stone. A dated photograph helped me understand that the bridge had been rebuilt. Without that evidence, I might have treated two memories as a [6] (disagree).

The script had to be clear enough for visitors [7] (follow) while walking. After several revisions, I recorded it in a quiet room. The museum asked me to leave a pause [8] each important instruction so listeners had time to respond.

My recording is now available on the museum website. [9] (listen) to it still makes me nervous, but I am proud that a small piece of local history can [10] (share) with a wider audience.''',[
('FILL-0002','invited','last month给出已结束的过去时间，后文chose、searched、spoke延续过去叙事，用一般过去时invited。'),
('FILL-0011','whose','从句 name 所属为bridge；whose可以指物，whose name作从句主语。'),
('FILL-0010','their','childhood前作限定语，需形容词性物主代词their。'),
('FILL-0005','slightly','修饰形容词different，用副词slightly。'),
('FILL-0008','the','前文two people，one ... the other，特指两人中另一个。'),
('FILL-0005','disagreement','a后需要可数名词，disagree转为disagreement。'),
('FILL-0004','to follow','clear enough for sb to do，补出不定式to follow。'),
('FILL-0009','after','指令给出后暂停让听众反应，用after。following也可作介词表示“在……之后”，且是一个单词，同样接受。',['after','following']),
('FILL-0004','Listening','动词短语作主语可用动名词；本句To listen也语法成立，接受这两个答案。',['Listening','To listen']),
('FILL-0003','be shared','can后动词原形；history承受分享，情态动词被动can be shared。')])
add('CF-03','An Exchange Shelf', '''In our classroom, there is a shelf for books that students no longer need. The idea [1] (suggest) by our monitor at a class meeting last month. Anyone can leave a book, but each book must include a note [2] (explain) why its owner recommends it.

At first, the shelf held only five books. Now it contains more than thirty, [3] makes choosing something new much easier. The notes are often [4] (interesting) than the covers. A quiet student, for example, wrote [5] honest description of a story that had helped him speak to a new classmate.

We do not record [6] has borrowed each book, so this is not a formal library. Instead, students are asked to return books [7] they have finished reading them. So far, everyone [8] (respect) the arrangement.

The shelf has also encouraged conversations between students with different [9] (interest). A borrowed book can become the beginning [10] a friendship, even when two readers disagree about the ending.''',[
('FILL-0003','was suggested','last month定过去时；idea为被提出，单数主语was suggested。'),
('FILL-0004','explaining','explaining作后置定语，说明便条解释推荐理由；to explain表示便条的用途“用来解释”，在此也成立。已有must include说明这里不用另一个独立谓语，并不只允许-ing形式。',['explaining','to explain']),
('FILL-0011','which','逗号后非限制性定语从句指前句情况，缺主语用which，不能that。'),
('FILL-0006','more interesting','than比较，interesting比较级more interesting。'),
('FILL-0008','an','honest首音素元音，泛指一份描述，用an。'),
('FILL-0011','who','record后宾语从句缺“谁”作主语，用who；此处没有先行词，不能当关系代词that套用。'),
('FILL-0011','after','读完之后归还；when/once也表达合理完成关系，一并接受。',['after','when','once']),
('FILL-0002','has respected','So far以现在为截止点；everyone视为单数，用has respected概括至今的遵守情况。这里respect表示遵守安排，has been respecting也可强调持续、反复遵守的行为。',['has respected','has been respecting']),
('FILL-0007','interests','不同的多种兴趣；different修饰复数interests。'),
('FILL-0009','of','the beginning of a friendship，of说明开始的是什么。')])
add('CF-04','An Accessible Exhibition', '''When our class began preparing an art exhibition, we wanted it to be open to everyone. We [1] (ask) several visitors about their needs before deciding on the layout. One visitor explained that small labels were difficult for her [2] (read), while another needed enough space to move a wheelchair.

Their suggestions helped us see the room [3] (different). We placed the pictures at several heights and printed the labels in [4] (large) letters than before. A student recorded short descriptions for people [5] preferred listening. Each description focused [6] what could actually be seen rather than telling visitors what they should feel.

On the opening day, a volunteer stood near the entrance [7] (offer) help when it was requested. We learned that offering help did not mean making every decision for someone else. Visitors could choose [8] own route through the room.

The exhibition was not perfect, [9] the feedback gave us a clearer direction for next time. Good planning begins with [10] (listen), not with assuming that everybody experiences a place in the same way.''',[
('FILL-0002','asked','asked顺着过去活动叙事说明征询意见；had asked可强调在决定布局之前已经征询过意见。before deciding给出先后关系，两种形式均可。',['asked','had asked']),
('FILL-0004','to read','difficult for sb to do，标签难读，to read。'),
('FILL-0005','differently','修饰动词see，用副词differently。'),
('FILL-0006','larger','than before引出比较，large去e加-er为larger。'),
('FILL-0011','who','先行词people，从句缺主语，who/that均可。',['who','that']),
('FILL-0009','on','focus on表示把注意力集中在……；focused upon是较正式的同义搭配，upon也是一个单词。',['on','upon']),
('FILL-0004','to offer','说明站在入口的目的，不定式to offer。offering作伴随也可成立，接受并区分分析。',['to offer','offering']),
('FILL-0010','their','主语visitors，their own route是他们自己的路线。'),
('FILL-0012','but','but/yet突出“虽不完美，却指明方向”的转折；and可把“不完美”和“反馈提供方向”作为两项事实相连。原文未限定必须表达转折，因此三者均接受。',['but','yet','and']),
('FILL-0004','listening','with为介词，后接动名词listening，与assuming形式平行。')])
add('CF-05','Fixing the Timetable', '''Our school bus used to arrive at the sports centre too early for the first activity. Students often spent twenty minutes [1] (wait) outside. Instead of simply complaining, a group of volunteers collected arrival times for two weeks. The information [2] (show) that the delay was not the same every day.

On Mondays, traffic was usually [3] (heavy) than on Fridays. The group presented its findings to the driver, [4] explained that changing one stop could affect the rest of the journey. Together, they designed a revised timetable [5] (test) for a week.

During the trial, each student recorded whether the bus arrived [6] time. Most journeys improved, but one change caused [7] unexpected problem: a student from a distant village could no longer reach the stop early enough. The team adjusted the timetable again rather than ignoring [8] (he).

The final arrangement required a small compromise from everyone. It reminded us [9] a useful solution is not always the one that looks simplest on paper. Decisions become better when people are willing to examine both the [10] (benefit) and the costs.''',[
('FILL-0004','waiting','spend time doing sth，故waiting。'),
('FILL-0002','showed','具体过去两周收集结果，叙事过去式showed；information不可数不能据此误填show。'),
('FILL-0006','heavier','than比较，heavy变y为i加-er。'),
('FILL-0011','who','逗号后指人非限制性定语从句，缺主语用who，不用that。'),
('FILL-0004','to be tested','时间表是待试行对象，不定式被动to be tested；to test也可按“供人试行”理解，此处接受两者并以被动为教学目标。',['to be tested','to test']),
('FILL-0009','on','on time表示按预定时间到达；in time表示及时赶上活动。试行时记录是否按时或是否来得及都符合篇章，两种介词均接受。',['on','in']),
('FILL-0008','an','unexpected以元音音素起首，单数可数problem前用an。'),
('FILL-0010','him','ignoring后作宾语，用宾格him。'),
('FILL-0011','that','that引出被提醒的事实内容；how可引出“解决办法并不总是最简单的”这一情形，why可引出其原因，前文的权衡也支持这些读法。从句成分完整不等于只能填that；三者均为一个单词。',['that','how','why']),
('FILL-0007','benefits','benefits表示多项益处，与costs相对；benefit可表示一项或总体益处，也合乎语境。both...and连接两个名词短语，不要求两边名词都用复数。',['benefits','benefit'])])
add('CF-06','Learning to Ask', '''During my first interview for the school newspaper, I prepared a long list of questions. I was so worried about forgetting them [1] I hardly listened to the answers. When the interview ended, I had several pages of notes but very little [2] (understand) of the person's experience.

My editor suggested that I try again with fewer questions. “A good question should open a conversation,” she said, “not close [3].” Before the next interview, I practised [4] (respond) to what someone had actually said. I also learned to leave a short silence instead of immediately asking something else.

The second interview was [5] (successful) than the first. When our guest mentioned an old photograph, I asked her to describe it. Her answer led to a story [6] I had not expected. For the first time, I felt curious rather than merely [7] (nerve).

Since then, I [8] (keep) my question lists short. The lists are still useful, but they are not a substitute [9] attention. Listening [10] (require) practice, just as writing does.''',[
('FILL-0011','that','so +形容词+that结果从句，成分完整。'),
('FILL-0005','understanding','little后不可数名词understanding，表理解。'),
('FILL-0010','it','it可承接前面的a conversation；one可代替可数名词conversation，泛指一场交谈。这里是一般性建议，“open a conversation, not close one”也自然成立。',['it','one']),
('FILL-0004','responding','practise后动名词responding。'),
('FILL-0006','more successful','than比较，successful比较级more successful。'),
('FILL-0011','that','先行词story，从句expected缺宾语，that/which皆可；练习要求一词所以不能留空。',['that','which']),
('FILL-0005','nervous','felt后表语，与curious对应，形容词nervous。'),
('FILL-0002','have kept','Since then由过去延续至今；have kept概括一直保持简短的结果，keep过去分词为kept。have been keeping强调持续、反复这样做，也符合清单至今仍在使用的语境。',['have kept','have been keeping']),
('FILL-0009','for','a substitute for ...，某事物的替代品。'),
('FILL-0013','requires','动名词Listening作单数主语；普遍性陈述一般现在时requires。')])
