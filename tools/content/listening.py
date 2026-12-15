"""Four original listening sets: 5 short conversations + 5 three-question passages each.
Audio is locally synthesised by build_course_content.py, never presented as exam recordings.
"""
from .common import mcq,material
MATERIALS=[]; AUDIO=[]
def clip(setno,no,title,script,rows):
    mid=f'CL-{setno:02}-{no:02}'
    qs=[mcq(f'{mid}-Q{i+1:02}',kid,prompt,opts,ans,why,mid) for i,(kid,prompt,opts,ans,why) in enumerate(rows)]
    path=f'assets/audio/{mid}.mp3'
    m=material(mid,title,'listening',script,list(dict.fromkeys(q['knowledge_id'] for q in qs)),qs,audio=path,transcript=script,
      set_id=f'CL-SET-{setno:02}',set_order=no,estimated_minutes=3 if no<=5 else 5,
      instructions='先读问题，再播放两遍后作答；提交后再展开原文精听。音频为本地合成的原创训练材料，语调较机械，不等同真人高考听力。')
    MATERIALS.append(m);AUDIO.append(m)
# Set 1: revised times, implied intentions, places, evidence.
clip(1,1,'A Changed Meeting Time','''F: Is our project meeting still at half past three?
M: It has been moved to four because the classroom is in use. But please arrive ten minutes early so we can set up the projector.
F: All right. I'll be there at ten to four.''',[
('LISTEN-0002','When should the woman arrive?',['3:30.','3:50.','4:00.'],'3:50.','会议改到4:00，但要求提前10分钟，3:50是到场时间；不要把原时间或开会时间作答。')])
clip(1,2,'A Book on Hold','''M: I found the book in the catalogue, but it isn't on the shelf.
F: Someone returned it this morning. It may still be at the desk. Let me check before you place a reservation.
M: Thanks. I'd rather collect it today if possible.''',[
('LISTEN-0003','Where are the speakers most likely talking?',['In a library.','At a travel agency.','In a restaurant.'],'In a library.','catalogue、shelf、returned book、reservation共同指向图书馆；不能只听desk判断酒店。')])
clip(1,3,'Choosing a Route','''F: The riverside path is shorter. Shall we cycle that way?
M: Usually I'd agree, but part of it is closed for repairs today. The route through the park takes another five minutes.
F: Let's use the park route, then.''',[
('LISTEN-0006','What will the speakers do?',['Cycle through the park.','Wait beside the river.','Use the shorter path.'],'Cycle through the park.','but后指出河边封闭；最终 Let us use the park route才是决定。')])
clip(1,4,'The Missing Paragraph','''M: Your article explains the problem clearly, but the ending feels sudden.
F: I was trying to keep it within the word limit.
M: You could shorten the introduction and use the space to explain what readers can do next.''',[
('LISTEN-0004','What is the man most likely doing?',['Giving feedback on writing.','Booking an interview.','Announcing a competition result.'],'Giving feedback on writing.','article、ending、introduction及修改建议表明给文章反馈；没有预订或宣布名次。')])
clip(1,5,'The Ticket Price','''F: Two adult tickets, please, and one for my twelve-year-old brother.
M: Adults pay twelve pounds each. Children under fourteen pay half price.
F: Here are thirty pounds.
M: That's exactly right.''',[
('LISTEN-0002','How much does the child’s ticket cost?',['Six pounds.','Twelve pounds.','Thirty pounds.'],'Six pounds.','问儿童单张票；12÷2=6。30是两成人加一儿童总额，不是儿童票价。')])
clip(1,6,'Repair Workshop Registration','''F: I'd like to join Saturday's bicycle repair workshop. Do I need to bring my own bike?
M: You can, but it isn't required. We have two practice bikes. Please bring a notebook, though.
F: The website says the session begins at nine.
M: That was the original plan. It now starts at nine thirty and finishes at eleven. The instructor has another class afterwards.
F: I'm mainly interested in fixing a flat tyre.
M: We'll cover that, then show you how to check the brakes. We won't be replacing any major parts.
F: Is there a fee?
M: The teaching is free. You only pay for materials if you choose to use them on your own bike.''',[
('LISTEN-0001','What are participants asked to bring?',['A notebook.','Two bicycles.','Replacement brakes.'],'A notebook.','自带车可选，notebook为明确要求。'),
('LISTEN-0002','How long will the workshop last?',['Ninety minutes.','Two hours.','Thirty minutes.'],'Ninety minutes.','9:30开始11:00结束共90分钟；原9:00已更改。'),
('LISTEN-0012','What might participants have to pay for?',['Materials used on their own bikes.','The instructor’s lesson.','Use of the practice bikes.'],'Materials used on their own bikes.','teaching free，但自车使用的材料可能收费；不是完全所有免费。')])
clip(1,7,'A Group Presentation','''M: We need to decide how to present our survey results.
F: I could make a slide for every question, but that would give us fifteen slides.
M: We only have eight minutes. Let's group the questions under three main themes instead.
F: Good idea. I'll prepare the charts. Could you explain how we collected the responses?
M: Yes. We should mention that only students from our year took part, so the results don't represent the whole school.
F: Shall we finish with our recommendation?
M: Just one recommendation, and we should explain which result supports it.
F: I'll send you the draft tonight. Can we rehearse tomorrow lunchtime?
M: I have a club meeting then. How about after school in the library?
F: That works.''',[
('LISTEN-0009','What are the speakers mainly discussing?',['How to organise a presentation.','How to recruit survey participants.','How to extend a school holiday.'],'How to organise a presentation.','全段讨论幻灯、主题、分工和排练，是组织展示，不是尚未开展调查。'),
('LISTEN-0007','What limitation will they mention?',['The responses came from only one school year.','Every question was left unanswered.','The survey included no students.'],'The responses came from only one school year.','only students from our year，同义替换为one school year，限制代表范围。'),
('LISTEN-0013','When will they rehearse?',['After school tomorrow.','Tomorrow lunchtime.','Tonight.'],'After school tomorrow.','lunchtime因社团会议被否定；最后约明日放学后图书馆。')])
clip(1,8,'A Nature Walk','''F: Have you signed up for Sunday's nature walk?
M: Not yet. I'm not sure whether it will be too difficult for my younger cousin.
F: The morning route is mostly flat and takes about an hour. The longer hill route is only in the afternoon.
M: That sounds suitable. Do we meet at the visitor centre?
F: We did last month, but this time the group meets by the east gate. The visitor centre is being painted.
M: What happens if it rains?
F: Light rain won't stop the walk, but the organisers will cancel it if there's a storm warning. They'll email everyone by seven that morning.
M: I'll check the forecast and register tonight.''',[
('LISTEN-0006','Why is the man considering the morning route?',['It is easier for his cousin.','It is the only free activity.','It begins at the visitor centre.'],'It is easier for his cousin.','担心难度，flat一小时适合年轻表亲；未谈费用。'),
('LISTEN-0003','Where will the group meet?',['By the east gate.','At the visitor centre.','On top of the hill.'],'By the east gate.','过去visitor centre，this time east gate，注意时间转换。'),
('LISTEN-0012','Under what condition will the walk be cancelled?',['If a storm warning is issued.','If there is any light rain.','If the visitor centre is painted.'],'If a storm warning is issued.','light rain不会停，storm warning才取消条件。')])
clip(1,9,'A New Role','''M: You seem pleased with your new volunteer role.
F: I am. I thought I'd spend the whole day sorting donations, but I actually help visitors find items they need.
M: Was it difficult at first?
F: Remembering where everything belonged was easy. The hard part was asking useful questions without making people uncomfortable.
M: How did you learn?
F: I watched an experienced volunteer. She didn't assume what someone wanted just because of their age or appearance. She asked and then listened.
M: Do you work every weekend?
F: Usually one Saturday a month. I'd like to do more, but I need to leave time for schoolwork too.''',[
('LISTEN-0013','What does the woman mainly do?',['Help visitors find suitable items.','Repair donated furniture.','Deliver goods to schools.'],'Help visitors find suitable items.','实际actually help visitors，与预想sorting donations区分。'),
('LISTEN-0005','What did she initially find difficult?',['Asking questions sensitively.','Remembering item locations.','Travelling to the centre.'],'Asking questions sensitively.','remembering easy；hard part问得有用又不令人不适，属同义概括。'),
('LISTEN-0002','How often does she usually volunteer?',['One Saturday each month.','Every Saturday.','Every school day.'],'One Saturday each month.','明确usually one Saturday a month，愿望do more不等于实际频率。')])
clip(1,10,'Museum Audio Guide','''M: Welcome to the local history museum. Before you begin, here are a few details about our new audio guide. You can borrow a device at the information desk, or use your own phone to scan the codes beside the displays. The guide is free, but borrowed devices must be returned before the desk closes at four forty-five. Most descriptions last about two minutes. You do not have to listen in a fixed order, and printed transcripts are available for visitors who prefer reading. Please keep the volume low when using speakers; headphones are recommended. The final room is temporarily closed while new lighting is installed, but the rest of the exhibition remains open. A member of staff will be happy to suggest an alternative route.''',[
('LISTEN-0008','Where can visitors borrow a device?',['At the information desk.','In the closed final room.','At the café counter.'],'At the information desk.','开头清楚说明借设备地点。'),
('LISTEN-0002','When must borrowed devices be returned?',['Before 4:45.','Before 4:15.','Before 5:00.'],'Before 4:45.','desk closes at four forty-five，须在此前归还。'),
('LISTEN-0014','Which statement summarises the guide arrangements correctly?',['Visitors can choose the order and use written transcripts.','Everyone must use a borrowed device in a fixed order.','The entire museum is closed for lighting work.'],'Visitors can choose the order and use written transcripts.','not fixed order与transcripts对应正确；只final room关闭。')])
# Set 2
clip(2,1,'A Different Entrance','''M: The main entrance is locked. Are we too early?
F: No, the workshop has already started. The notice says to use the side door while the steps are being repaired.
M: I should have read the email more carefully.''',[
('LISTEN-0006','What should the speakers do?',['Use the side door.','Wait for the main steps to be repaired.','Go home and return tomorrow.'],'Use the side door.','通知指明侧门，门锁并非来太早。')])
clip(2,2,'An Unfinished Review','''F: Did you like the new film?
M: The photography was wonderful, but I couldn't follow the last part of the story.
F: So would you recommend it?
M: For the images, yes. For a clear plot, probably not.''',[
('LISTEN-0005','How does the man feel about the film?',['He has mixed feelings about it.','He dislikes every part of it.','He thinks the plot is especially clear.'],'He has mixed feelings about it.','画面好，剧情末段难懂，有褒有贬，不能只取but后否定整片。')])
clip(2,3,'The Shared Document','''M: I can't open the file you sent.
F: I may have forgotten to change the access setting. Give me a moment.
M: It works now. Thanks.
F: Please add comments rather than changing the original text directly.''',[
('LISTEN-0007','What does the woman ask the man to do?',['Leave comments on the document.','Rewrite the original immediately.','Send a different file.'],'Leave comments on the document.','add comments rather than change text；权限问题已解决，不是下一步仍发新文件。')])
clip(2,4,'A Train Connection','''F: Our train reaches the city at eleven twenty. Will we catch the bus at eleven thirty?
M: The bus stop is a fifteen-minute walk from the station, so that is too tight. Let's take the one at noon.
F: Agreed. We shouldn't have to run with our bags.''',[
('LISTEN-0002','Which bus will they take?',['The noon bus.','The 11:30 bus.','The 11:20 bus.'],'The noon bus.','11:20到，步行15分钟赶不上11:30；决定take the one at noon。')])
clip(2,5,'A Helpful Question','''M: I thought your question during the talk was excellent.
F: Really? I was afraid it was too basic.
M: Several people were wondering the same thing. It helped the speaker explain the diagram more clearly.''',[
('LISTEN-0006','What does the man mean?',['The question was useful to other listeners.','The speaker should have avoided diagrams.','The woman asked too many questions.'],'The question was useful to other listeners.','其他人也困惑且促使更清楚解释，安慰其问题有帮助；不是批评数量。')])
clip(2,6,'A School Podcast','''F: We need a topic for the next school podcast.
M: How about interviewing students about their favourite lunch?
F: We covered food last month. I'd rather talk about places where people feel comfortable studying.
M: Good idea. We could compare the library, the courtyard and the empty classrooms.
F: Let's not declare one place the best. Different people may need different conditions.
M: I'll collect short interviews. Can you edit the recording?
F: Yes, but please ask everyone for permission before recording, and let them know where the podcast will appear.
M: Of course. Should we publish on Friday?
F: The interviews may take two days. Monday would give us time to check the final version together.''',[
('LISTEN-0009','What topic do they choose?',['Preferred study spaces.','Favourite lunches.','The history of podcasts.'],'Preferred study spaces.','food已做过，被否；新选places comfortable studying。'),
('LISTEN-0013','What must the man do before recording people?',['Ask for their permission.','Choose the best classroom for them.','Publish the questions online.'],'Ask for their permission.','明确ask permission并告知发布处。'),
('LISTEN-0002','Why do they prefer publishing on Monday?',['It allows time for a joint final check.','The school is closed on Friday.','No interviews are needed.'],'It allows time for a joint final check.','Monday给收集及双方核对时间；未说学校周五关闭。')])
clip(2,7,'An Exhibition Visit','''M: I'd like to visit the photography exhibition this weekend.
F: Saturday morning would be less crowded, but I'm helping at the community centre then.
M: Sunday afternoon?
F: That works. The ticket includes a short guided introduction at two. We could arrive at one forty-five.
M: Do we have to book the introduction separately?
F: No, but we do need to reserve exhibition tickets online. There are limited places each hour.
M: I'll book two. Are photographs allowed inside?
F: According to the website, yes, but without flash. The temporary display near the exit is the exception; no photography there.
M: Thanks. I'll make sure I check the signs.''',[
('LISTEN-0013','When will they visit?',['Sunday afternoon.','Saturday morning.','Sunday morning.'],'Sunday afternoon.','先推荐周六不拥挤但女方忙，最后Sunday afternoon。'),
('LISTEN-0001','What must they book in advance?',['Exhibition tickets.','A separate guided-introduction ticket.','A camera permit for every room.'],'Exhibition tickets.','introduction无需另订，但展览票limited需线上预订。'),
('LISTEN-0012','Where is photography not allowed?',['In the temporary display near the exit.','In every part of the exhibition.','Only at the information desk.'],'In the temporary display near the exit.','一般无闪光可拍，near exit特例不能拍。')])
clip(2,8,'Learning to Cook','''F: How is your cooking course going?
M: Better now. At first, I tried to follow every instruction as quickly as the teacher spoke.
F: Was that difficult?
M: Yes. I kept missing steps. The teacher suggested reading the whole recipe before starting and preparing the ingredients first.
F: Did it help?
M: A lot. I still work slowly, but I make fewer mistakes. Last week, we cooked a vegetable soup. I added too much salt, and the teacher showed me how to improve it without throwing everything away.
F: So speed isn't the main goal?
M: Exactly. Understanding what each step does matters more. Next week we're learning to plan a simple meal within a budget.''',[
('LISTEN-0005','What was the man’s initial problem?',['He tried to work too quickly and missed steps.','He refused to read any recipes at home.','He had no interest in food.'],'He tried to work too quickly and missed steps.','跟老师说话速度做而漏步骤，不能扩大成毫无兴趣。'),
('LISTEN-0007','What improved his performance?',['Preparing before cooking.','Using more salt in every dish.','Buying expensive equipment.'],'Preparing before cooking.','先读全食谱、备材料，对应preparing before cooking。'),
('LISTEN-0013','What is the next lesson about?',['Planning a meal within a budget.','Photographing restaurant dishes.','Growing all the ingredients.'],'Planning a meal within a budget.','末句next week...budget明确主题。')])
clip(2,9,'A Flexible Role','''M: We still need someone to welcome guests at the open day. Would you be interested?
F: I'd like to help, but I'm nervous about speaking to large groups.
M: You wouldn't need to make a speech. You'd greet visitors individually and show them where to go.
F: That sounds more manageable. Would I work alone?
M: For the first hour, you'll be with an experienced volunteer. After that, you'll still be able to ask the information desk for help.
F: I can arrive at nine, but I need to leave by twelve.
M: Perfect. The first shift ends at eleven thirty, so you'll have time to pack up.
F: Then please put my name down.''',[
('LISTEN-0006','Why does the woman hesitate at first?',['She worries about speaking to a large group.','She dislikes meeting visitors individually.','She cannot arrive before noon.'],'She worries about speaking to a large group.','nervous speaking large groups为顾虑，后面解释无需演讲解除顾虑。'),
('LISTEN-0004','Who will work with her initially?',['An experienced volunteer.','The entire audience.','A bus driver.'],'An experienced volunteer.','first hour experienced volunteer。'),
('LISTEN-0002','When does her shift end?',['11:30.','12:00.','9:00.'],'11:30.','12:00是必须离开的最晚时间，shift ends11:30。')])
clip(2,10,'Community Sports Centre Announcement','''F: This is a notice for members of the community sports centre. From next Monday, the swimming pool will close for five days while the changing rooms are repaired. The gym and badminton courts will remain open at their usual times. Members with booked swimming lessons will receive an email offering a replacement session or a refund. Please do not book a replacement until you have read that message, as the available times vary by class. During the closure, the reception desk will open at eight rather than seven thirty. Equipment can still be borrowed, but it must be returned on the same day. We apologise for the inconvenience and thank you for checking which facilities are affected before travelling to the centre.''',[
('LISTEN-0008','Which facility will close?',['The swimming pool.','The gym.','The badminton courts.'],'The swimming pool.','只泳池关五天，另两设施正常。'),
('LISTEN-0006','What should people with booked swimming lessons do first?',['Read the email about alternatives.','Immediately book any available session.','Go to reception at 7:30.'],'Read the email about alternatives.','先读邮件再选替代，available times依班而异。'),
('LISTEN-0012','What remains possible during the closure?',['Borrowing equipment for same-day return.','Keeping equipment for five days.','Using the swimming pool as usual.'],'Borrowing equipment for same-day return.','equipment still borrowed但same day returned，不能把闭馆五天当借期。')])
# Set 3
clip(3,1,'Lunch Before a Talk','''M: The talk begins at one, so shall we eat at twelve thirty?
F: That may leave us rushing. The café is busy at lunchtime. Let's meet at twelve instead.
M: Fine. I'll reserve a table.''',[
('LISTEN-0002','When will they meet for lunch?',['12:00.','12:30.','1:00.'],'12:00.','12:30提议被修改为12点；1点是讲座。')])
clip(3,2,'A Clearer Chart','''F: Does this chart need more colours?
M: I don't think so. The problem is that the labels are too small. If you make those larger, the comparison will be much easier to follow.
F: I'll change the labels first.''',[
('LISTEN-0006','What change does the man recommend?',['Enlarging the labels.','Adding several colours.','Removing the comparison.'],'Enlarging the labels.','不赞成添颜色，问题标签小，行动make larger。')])
clip(3,3,'A Returned Camera','''M: I'd like to return this camera. The screen doesn't turn on.
F: Do you have the receipt?
M: Yes. I bought it here last Friday.
F: Thank you. We can test it first and then discuss a replacement or refund.''',[
('LISTEN-0003','Where does the conversation probably take place?',['In an electronics shop.','In a photography exhibition.','At a railway station.'],'In an electronics shop.','购买凭据receipt，坏屏return/replacement/refund指售后商店。')])
clip(3,4,'The Indoor Plan','''F: The weather looks fine now. Can we move the performance outside?
M: The forecast still shows heavy rain later. We've already set up the hall, so I'd rather keep the original indoor arrangement.
F: All right. We won't change it.''',[
('LISTEN-0005','What does the man prefer?',['Keeping the performance indoors.','Waiting outside for the rain.','Cancelling the performance.'],'Keeping the performance indoors.','宁愿保持室内不是取消；现在晴不等于后面无雨。')])
clip(3,5,'Choosing a Gift','''M: I was going to buy Dad another notebook, but he already has several unused ones.
F: What about tickets to the local history walk? He enjoyed the museum visit last month.
M: That's a better idea. I'll check the dates.''',[
('LISTEN-0007','What gift does the man decide to consider?',['Tickets for a history walk.','Another notebook.','A new museum guidebook.'],'Tickets for a history walk.','notebook因已有未用被换掉；history walk是最终考虑选项。')])
clip(3,6,'A Reading Challenge','''F: Our class wants to start a reading challenge. Should we count the number of books each person finishes?
M: That might encourage people to choose the shortest books, even if they aren't interested in them.
F: True. What could we record instead?
M: Perhaps one interesting idea from each reading session. It could come from a book, an article or a poem.
F: Then students wouldn't be competing only on speed.
M: Exactly. We could have a ten-minute sharing session every Friday. Nobody would have to reveal private notes.
F: I'll write the proposal. We should ask the class for suggestions before deciding on the rules.
M: Yes. Let's try it for two weeks first, then discuss what needs changing.''',[
('LISTEN-0005','What concern does the man have about counting books?',['It may reward choosing short books rather than meaningful reading.','It will prevent anyone from finishing a book.','It will make poems unavailable.'],'It may reward choosing short books rather than meaningful reading.','count numbers可能诱导只选最短，不是说不能完成书。'),
('LISTEN-0013','What do they suggest recording?',['An interesting idea from each session.','Every private thought in a notebook.','Only the number of pages.'],'An interesting idea from each session.','one interesting idea；private notes不必公开。'),
('LISTEN-0012','How will they begin?',['With a two-week trial and class feedback.','With permanent rules decided immediately.','With a competition judged by reading speed.'],'With a two-week trial and class feedback.','先征求建议，试两周，再议改，非永久规则。')])
clip(3,7,'A Travel Connection','''M: I'm planning how to get to the university open day. The coach is cheaper than the train, but it arrives only fifteen minutes before the first tour.
F: That sounds risky if traffic is bad. Is there an earlier coach?
M: Yes, but it leaves at six in the morning.
F: What about taking the train and sharing a taxi from the station with the other students?
M: The station is close enough to walk from. That would keep the cost down.
F: Good. Have you booked the tour?
M: The general tour doesn't need booking, but the engineering workshop does. I've reserved a place in the afternoon.
F: Then you can explore the campus in the morning without rushing.''',[
('LISTEN-0006','Why is the later coach less attractive?',['It leaves little time before the first tour.','It costs more than the train.','It goes to the wrong city.'],'It leaves little time before the first tour.','只提前15分钟，交通延误风险；coach其实更便宜。'),
('LISTEN-0007','How can the man reduce the cost after taking the train?',['Walk from the station.','Share an expensive hotel room.','Cancel the open day.'],'Walk from the station.','对出租车提议，答station close enough to walk，省费用。'),
('LISTEN-0013','What has he reserved?',['An engineering workshop.','A general campus tour.','An early coach ticket.'],'An engineering workshop.','general tour不用约，已订下午engineering workshop。')])
clip(3,8,'A Lost Folder','''F: Have you seen a blue folder? I left it near the printer.
M: I took a blue folder to the office because I thought someone had forgotten it.
F: Does it have a white label on the front?
M: No, the one I found had no label.
F: Then it may belong to someone else. Mine contains the interview permission forms.
M: Let's ask at reception. Someone may have handed it in.
F: I have digital copies, so the project isn't lost, but I still need the original signed forms.
M: I'll help you check the room first. What time did you last use it?
F: Around ten, just before the class break.''',[
('LISTEN-0012','How is the woman’s folder identified?',['It has a white label.','It has no label.','It is red rather than blue.'],'It has a white label.','两只蓝文件夹用label区分；男方拿到无标签不是她的。'),
('LISTEN-0013','Why does she need the folder even though she has digital copies?',['It contains original signed forms.','She has no copy of her entire project.','It contains her train tickets.'],'It contains original signed forms.','digital项目不丢，但original signed forms仍要找。'),
('LISTEN-0006','What will they do first?',['Check the room.','Print every digital file.','Buy another folder.'],'Check the room.','有ask reception建议，后面first check room才是第一步。')])
clip(3,9,'A New Practice Method','''M: You sounded more confident in English class today.
F: Thanks. I've changed how I practise. I used to memorise a long paragraph and repeat it exactly.
M: What do you do now?
F: I choose three key ideas, explain them aloud, and then listen to a recording of myself. If I get stuck, I practise just that sentence rather than starting the whole speech again.
M: Doesn't listening to yourself feel awkward?
F: At first it did. Now I treat it as information, not a judgement of my personality.
M: How long do you practise each time?
F: Usually fifteen minutes. I don't aim to remove every hesitation. I want to make the message easier to understand.''',[
('LISTEN-0007','What is the woman’s current approach?',['Speaking from key ideas and reviewing a recording.','Repeating a memorised paragraph without changes.','Avoiding any recording of her voice.'],'Speaking from key ideas and reviewing a recording.','过去memorise，现选三观点+录音回听。'),
('LISTEN-0005','How does she now view her recordings?',['As useful information.','As proof of a bad personality.','As something too embarrassing to hear.'],'As useful information.','now information not personality judgement，对比最初awkward。'),
('LISTEN-0006','What is her main goal?',['To communicate more clearly.','To remove every hesitation.','To speak for longer than an hour.'],'To communicate more clearly.','末句not every hesitation / easier understand，清晰沟通。')])
clip(3,10,'Science Fair Instructions','''M: Here is some information for teams entering the school science fair. Each team may have up to four members. Your display should explain your question, method, findings and any limitations. A surprising result is not required; clear reasoning matters more than an impressive claim. Please submit the title of your project by Tuesday and the final display file by Friday. These are two separate deadlines. Electrical equipment must be checked by a teacher before use. The hall will open for setup at eight thirty on the day of the fair, but visitors will not enter until ten. Each team will give a three-minute introduction, followed by questions. You may bring notes, but please avoid reading the entire display aloud.''',[
('LISTEN-0008','What does the organiser value most?',['Clear reasoning.','A surprising claim at any cost.','The largest possible team.'],'Clear reasoning.','明确clear reasoning matters more impressive claim。'),
('LISTEN-0002','What is due on Tuesday?',['The project title.','The final display file.','A complete spoken presentation.'],'The project title.','title Tuesday / final file Friday两截止分开。'),
('LISTEN-0012','When may visitors enter the hall?',['At 10:00.','At 8:30.','At 9:00.'],'At 10:00.','8:30只setup，visitors10:00。')])
# Set 4
clip(4,1,'A Different Responsibility','''F: Can you take photographs at the event?
M: I can help, but I promised to manage the welcome desk for the first hour.
F: Then start taking photographs after ten. I'll ask someone else to cover the opening.''',[
('LISTEN-0013','What will the man do first?',['Work at the welcome desk.','Photograph the opening.','Leave the event at ten.'],'Work at the welcome desk.','已有首小时接待承诺，10点后摄影。')])
clip(4,2,'A Suggested Revision','''M: Should I add another example to this paragraph?
F: You already have two good ones. What is missing is a sentence explaining how they support your main point.
M: So I need a clearer connection, not more detail.''',[
('LISTEN-0007','What does the paragraph need?',['An explanation linking evidence to the main point.','Several additional examples.','A different page number.'],'An explanation linking evidence to the main point.','缺支持关系解释不是例子数量；最后connection同义复述。')])
clip(4,3,'The Earlier Collection','''F: I booked the equipment until Friday, but the event has finished early.
M: You can return it tomorrow, then. Just come before three because the office closes early on Thursdays.
F: I'll be there at two thirty.''',[
('LISTEN-0002','When will the woman return the equipment?',['Thursday at 2:30.','Friday at 3:00.','Thursday at 3:30.'],'Thursday at 2:30.','tomorrow为周四，计划2:30；Friday原借期并非实际归还。')])
clip(4,4,'A Museum Question','''M: This label says the bowl may have been used by travellers. Why doesn't it just say that it was?
F: Because the museum has some clues but not enough evidence to be certain.
M: I see. The wording shows how confident they can be.''',[
('LISTEN-0009','What are the speakers discussing?',['Why a museum label uses cautious wording.','Why the bowl is too expensive to display.','Why all historical evidence has disappeared.'],'Why a museum label uses cautious wording.','may与was的确定程度，证据不足需谨慎措辞。')])
clip(4,5,'A Useful Break','''F: You've been working on that question for twenty minutes.
M: I keep repeating the same calculation and getting nowhere.
F: Why not work on another problem for a while and return to this one later?
M: You're right. I need a fresh look.''',[
('LISTEN-0006','What does the woman suggest?',['Temporarily switching to another problem.','Repeating the calculation faster.','Giving up the whole assignment.'],'Temporarily switching to another problem.','先做其他题再回来，不是整体放弃；fresh look说明暂时转换。')])
clip(4,6,'A Student Survey','''M: We've received eighty responses to our transport survey.
F: That sounds promising. Did students from every year take part?
M: Mostly students from our own year. We sent the link to the whole school, but younger students rarely answered.
F: Then we should describe the sample carefully. We can't assume it represents everyone.
M: Agreed. The most common request was for a later bus after club activities.
F: Can we recommend that immediately?
M: We can suggest investigating it. We'd still need information about costs and how many students would actually use the service.
F: I'll add those missing questions to the report. That should make the recommendation more useful, not weaker.''',[
('LISTEN-0012','What is a limitation of the survey?',['Most respondents belong to one year group.','The link was never sent to the school.','No students answered it.'],'Most respondents belong to one year group.','邀请范围全校不等于回答样本全校均衡；实际mostly own year。'),
('LISTEN-0013','What did respondents most often request?',['A later bus after clubs.','A larger school library.','Fewer club activities.'],'A later bus after clubs.','most common request later bus after club，明确。'),
('LISTEN-0005','How does the woman view identifying missing information?',['It makes the recommendation more useful.','It should be hidden from readers.','It proves the entire survey has no value.'],'It makes the recommendation more useful.','末句more useful not weaker，承认证据边界非完全无价值。')])
clip(4,7,'A Shared Garden','''F: We have enough volunteers to water the garden during term time, but what about the holiday?
M: I can come on Mondays and Thursdays. Could we ask the neighbours to help on the other days?
F: Perhaps, but we shouldn't assume they're available. I'll send a message asking who is interested.
M: Good. We also need to explain that the amount of water depends on the weather. A fixed bucket every day could be too much after rain.
F: Let's leave a simple record sheet in the shed. Each person can note what they did and whether the soil was dry.
M: That will stop two people watering the same section without realising.
F: I'll prepare the sheet before we contact the volunteers.''',[
('LISTEN-0009','What problem are they planning for?',['Caring for the garden during the holiday.','Choosing a site for a new school.','Selling all the garden tools.'],'Caring for the garden during the holiday.','term time有人，holiday缺安排为核心。'),
('LISTEN-0012','Why should watering not follow a fixed daily amount?',['Weather conditions change the need for water.','The garden will always be dry.','Volunteers are not allowed to use buckets.'],'Weather conditions change the need for water.','雨后固定一桶可能过量，依天气调整。'),
('LISTEN-0007','What is the purpose of the record sheet?',['To coordinate volunteers’ work.','To rank volunteers by age.','To replace all watering.'],'To coordinate volunteers’ work.','记做了什么、土干否，防重复浇同块，概括为协调。')])
clip(4,8,'Choosing an Internship Visit','''M: I can visit either a design studio or a newspaper office next week. I'm not sure which to choose.
F: What do you want to learn from the visit?
M: I'm interested in how a team turns an initial idea into something people can use.
F: Both places could show that. Have you checked the activities planned for visitors?
M: The studio offers a tour and a short practical task. At the newspaper, visitors mostly observe a meeting.
F: If you want to try part of the process yourself, the studio may suit you better.
M: I think so too. It is farther away, but the journey is manageable.
F: Then choose according to the learning opportunity rather than distance alone.''',[
('LISTEN-0006','What does the woman first encourage the man to clarify?',['His learning goal.','The colour of the buildings.','The number of newspaper readers.'],'His learning goal.','先问want to learn，目标驱动选择。'),
('LISTEN-0013','What does the design studio offer?',['A tour and a practical task.','Only a meeting to observe.','A guaranteed job.'],'A tour and a practical task.','studio tour+practical，报社mostly observe；没有岗位承诺。'),
('LISTEN-0005','Why does the man favour the studio?',['He can try part of the work himself.','It is the closest option.','It requires no travel.'],'He can try part of the work himself.','可亲自操作最合目标；虽farther仍可接受。')])
clip(4,9,'Checking a Translation','''F: Could you check my translation of the exhibition notice?
M: The grammar looks fine, but this sentence may confuse visitors.
F: Which one?
M: You wrote that the tickets are available until Friday. Do you mean people can buy them on Friday too, or that sales stop before Friday?
F: They can buy them until five on Friday afternoon.
M: Then give the exact time. That will be clearer in either language.
F: Good point. Anything else?
M: The original says children under twelve need an adult with them. Your version says children under ten.
F: I'll correct the age. I was concentrating so much on natural wording that I missed the number.
M: It helps to check factual details separately after reviewing the style.''',[
('LISTEN-0012','What is unclear in the first sentence discussed?',['The exact ticket-sales deadline.','The exhibition’s colour scheme.','The price of an adult ticket.'],'The exact ticket-sales deadline.','until Friday边界不清，改周五5点准确。'),
('LISTEN-0002','Which children need an accompanying adult?',['Children under twelve.','Children under ten.','Only children aged five.'],'Children under twelve.','原文12，译错10，要按原文事实。'),
('LISTEN-0007','What checking method does the man recommend?',['Review facts separately from style.','Ignore numbers if the grammar is correct.','Translate without reading the original.'],'Review facts separately from style.','末句factual details separately after style，是独立两遍核查。')])
clip(4,10,'An Oral History Project','''F: Thank you for joining our oral history project. We are collecting memories of the neighbourhood, but we are not trying to make every account sound the same. Different people may remember an event differently. Your job is to ask open questions, listen carefully and note when a detail needs checking against another source. Before recording, explain how the material may be used and obtain the speaker's permission. If someone does not want a particular story included, respect that choice. After the interview, label the recording with the date and the speaker's agreed name. Do not publish the raw file immediately. The project team will review it, check permissions and offer the speaker an opportunity to correct factual details. Our aim is to preserve voices responsibly, not simply to collect the largest number of recordings.''',[
('LISTEN-0008','How should interviewers deal with different memories?',['Listen and identify details needing further checks.','Force everyone to give the same account.','Assume the longest account is always correct.'],'Listen and identify details needing further checks.','接受记忆可能不同，对待核细节交叉证据验证。'),
('LISTEN-0006','What must happen before recording?',['The use must be explained and permission obtained.','The raw file must be published.','The speaker must agree with all other accounts.'],'The use must be explained and permission obtained.','before recording明确解释用途和取得许可。'),
('LISTEN-0014','What best describes the project’s aim?',['Preserving people’s voices with responsible procedures.','Collecting as many files as possible regardless of permission.','Replacing every written historical source.'],'Preserving people’s voices with responsible procedures.','末句responsibly not simply largest number概括主旨。')])
