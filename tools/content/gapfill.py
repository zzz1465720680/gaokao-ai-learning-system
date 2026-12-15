from .common import mcq,material
MATERIALS=[]
def add(mid,title,body,options,keys,reasons):
    qs=[]
    for i,(a,why) in enumerate(zip(keys,reasons),1):
        kid='READ-0021' if i%2==0 else 'READ-0020'
        qs.append(mcq(f'{mid}-Q{i:02}',kid,f'第 {i} 空：从七个句子中选择最合适的一句（全文两项多余，每项最多用一次）。',options,a,why,mid))
    MATERIALS.append(material(mid,title,'gapfill',body,['READ-0020','READ-0021'],qs,estimated_minutes=15,instructions='先判断每空在段落中的作用，再核对前后代词与逻辑。每题界面显示同一组七句话，但显示顺序可能不同，请以完整句子为准；全篇每句最多使用一次。'))
a=[
'Start by deciding what you want the notebook to help you remember.',
'These details make the record useful when you look back.',
'However, copying everything can prevent you from thinking.',
'Leave some space for questions you cannot answer yet.',
'This turns old notes into a guide for your next attempt.',
'A beautiful cover is the only thing a successful notebook needs.',
'You should throw away every page as soon as a lesson ends.'
]
add('CG-01','A Notebook That Works', '''A notebook can be more than a place to store sentences from a lesson. Used thoughtfully, it can show how your understanding changes.

[1] If your aim is to remember a method, write the steps and explain why each one matters. If your aim is to explore a question, collect different explanations rather than forcing an immediate answer.

Add the date and enough context to identify the activity. A page of numbers without a question may mean very little a month later. [2]

Sometimes a clear example is worth keeping exactly as it was shown. [3] After recording it, close the source and explain the idea in your own words. That small effort reveals what you do and do not understand.

[4] You can return to them after another lesson or ask someone for help. An unfinished thought is not a failure when it points you towards something worth investigating.

Finally, review a few earlier pages before beginning similar work. Notice which mistakes have disappeared and which still occur. [5] The notebook becomes useful through repeated use, not simply through the number of pages you fill.''',a,a[:5],[
'空后分别解释method和question两种目标，空处需总领“先确定记什么”，不是先谈封面。',
'These details指date/context；空后转下一个要点，句子总结细节为何有助回看。',
'前句允许保留清晰示例，后句要求用自己的话解释；However引出不能只照抄的转折。',
'后句them需要复数先行词questions；空处要求留空间记录待解问题。',
'This概括review earlier pages及检查反复错误，结尾落到指导下一次尝试。'])
a=[
'Choose a task small enough to complete in one short session.',
'This makes the first step easier to see.',
'If that happens, reduce the task rather than abandon it.',
'A visible record can help you notice this progress.',
'What matters is returning to the activity after a break.',
'Only people who never miss a day can learn a new skill.',
'Buying expensive equipment will remove the need to practise.'
]
add('CG-02','Beginning a Small Habit', '''Starting a new habit often feels exciting. Keeping it going after the first week can be harder. A manageable beginning is usually more useful than an ambitious promise.

[1] For example, a learner might practise describing one picture instead of planning an hour of speaking every evening. The smaller task gives them something definite to begin.

Prepare whatever you need before the planned session. Put the picture beside your notebook and decide where you will practise. [2] You spend less effort deciding what to do and more effort doing it.

Even a modest plan may prove too demanding on a busy day. [3] Describing two objects in the picture still keeps you involved, whereas waiting for a perfect free hour may mean doing nothing.

Improvement can be difficult to notice from one session to the next. Keep a brief sample of your work every week. [4] Comparing two recordings a month apart may reveal changes that daily practice hides.

Finally, do not treat a missed session as proof that the whole plan has failed. [5] A habit is supported by repeated decisions, including the decision to begin again.''',a,a[:5],[
'后文one picture对比hour说明“小而明确的任务”，例子支持段首建议。',
'This指提前备好图片、笔记和地点，后文less effort deciding说明降低启动难度。',
'that happens指忙碌时任务过难，reduce与后文two objects对应；不能直接放弃。',
'记录weekly sample使progress可见；比较录音是具体做法。',
'前文missed session，后文begin again；空处强调中断后返回而不是完美连续。'])
a=[
'First, check whether the claim is actually supported by the material provided.',
'They may refer to different groups, periods or conditions.',
'An example shows that something happened, not how often it happens.',
'Look for what was not measured as well as what was.',
'Being careful does not mean refusing to reach any conclusion.',
'The most confident sentence is always the most reliable one.',
'A large number printed in bold needs no explanation.'
]
add('CG-03','Reading a Claim Carefully', '''A short report may offer a clear answer to a complicated question. Before accepting that answer, spend a little time examining how it was reached.

[1] A statement about every student, for instance, requires more support than a report about six students in one club. The size of the claim should match the reach of the evidence.

Next, examine comparisons. Two numbers can look convincing without describing the same thing. [2] Comparing a whole year's sales with one month's sales tells you little unless the time difference is explained.

Stories also deserve attention. A person's experience can help you understand a problem, but one story cannot establish its frequency. [3] You may need information from a wider group before making that judgement.

[4] A trial that records speed but not mistakes cannot, by itself, show that a new method improves all aspects of performance. Missing information may change how strongly you should accept a recommendation.

Finally, make a judgement that fits the available evidence. [5] It means being clear about what you know, what remains uncertain and what might change your mind.''',a,a[:5],[
'后文every student与six students比较证据覆盖范围，段首应要求检查支持关系。',
'They指two numbers，举例year/month解释periods差异。',
'前后谈单个故事与发生频率，选区分存在性和频率的一句。',
'后句速度测了但错误没测，正是已测/未测变量。',
'结尾先要求judgement，再防止误解为永不下结论，It means承接Being careful。'])
