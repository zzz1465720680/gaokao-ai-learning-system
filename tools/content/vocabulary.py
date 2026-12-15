from .common import mcq
# Context sentences and contrast sets are original; one distinct task for every VOC ID.
DATA=r'''0001|The students raised enough money to replace the broken windows.|raised|筹集|上升~引起~饲养|宾语 money 与 replace windows 的用途构成「筹钱」语境。rise 不及物，不能直接接 money；arouse 常接情绪或兴趣。
0002|The road closure affected attendance, but the organisers expected its effect to be temporary.|affected / effect|影响了 / 影响|效果 / 影响了~接受 / 效果~筹集 / 结果|第一空位置是谓语，affect 作动词；its 后接名词 effect。先定句法位置，再判断词义。
0003|Mia received the job offer on Monday but declined to accept it because of the long journey.|received / accept|收到 / 接受|接受 / 收到~寄出 / 拒绝~拒绝 / 寄出|收到通知是客观事实，是否接受是决定；declined 和 long journey 说明她没有答应任职。
0004|The school adopted a new timetable, and students needed a week to adapt to it.|adopted / adapt|采用 / 适应|适应 / 采用~调整 / 收养~收养 / 调整|adopt a timetable 表采纳方案；adapt to 表适应，to 后接所适应的事物。
0005|It took Leo two hours to build the shelf; he spent another hour painting it.|took / spent|花费时间 / 花费时间|支付金钱 / 花费时间~花费金钱 / 支付金钱~拿走 / 度过假期|It takes sb time to do；人作主语用 spend time doing。两句描述同一类耗时但结构不同。
0006|I borrowed the novel last Friday. May I keep it until next Monday?|borrowed / keep|借入 / 保留使用|借出 / 借入~保留 / 借出~租出 / 保留|borrow 是借入这一动作，keep 与一段持有时间连用；lend 强调借出方。
0007|I advised him to apply, but I could not persuade him to change his mind.|advised / persuade|建议 / 说服|说服 / 建议~通知 / 强迫~请求 / 允许|could not 表没有达成改变主意的结果；advise 给出建议，不保证对方照做。
0008|Our team beat the favourites and won the final by two points.|beat / won|击败对手 / 赢得比赛|赢得对手 / 击败比赛~击打 / 获奖~跳动 / 得到|beat 后接对手，win 后接比赛、奖项或胜利，不能只按中文「赢」替换。
0009|All tables are taken tonight, so please book one for tomorrow.|book|预订|书本~出版~记录犯罪|tables are taken 表满座，book one 指预订桌位，one 回指 table。
0010|The bridge cannot bear the weight of the loaded truck.|bear|承受|熊~生育~携带礼物|weight 和 bridge 建立承重语境，不是动物，也不是情绪上的忍耐。
0011|The report addresses the problem of food waste rather than blaming individual pupils.|addresses|着手处理|写地址~向观众演讲~寄信给|宾语是 problem，rather than 后排除只责备个人的做法，address 指处理问题。
0012|The entrance fee covers the exhibition and a guided tour, but not lunch.|covers|包含费用|遮盖~报道~行走路程|fee 与 but not lunch 限定了所包含的项目，不是新闻报道。
0013|The battery lasted through the entire camping trip.|lasted|持续可用|最后一个~最近的~坚持争论|battery 是主语，through the entire trip 给出持续时间，last 在此作动词。
0014|Her grandfather lives alone, so she visits twice a week to keep him company.|company|陪伴|公司~队伍~商业合作|keep someone company 是陪伴某人；lives alone 进一步限定语境。
0015|It was mean of him to laugh at a beginner's mistake.|mean|刻薄的|意味着~平均数~打算|It was + 形容词 + of sb 评价行为；laugh at a beginner 是不友善的行为。
0016|Only after organising the event did I appreciate how much work volunteers do.|appreciate|充分认识到|提高价格~只表示道谢~欣赏外貌|宾语从句 how much work 说明认识到劳动量；并非直接向谁致谢。
0017|Visitors must observe the laboratory's safety rules.|observe|遵守|观察~庆祝~评论|宾语 safety rules 决定用「遵守」，不能机械套用观察。
0018|We have reserved two places on the afternoon tour.|reserved|预订|保护区~储备物~保守的|two places on a tour 是可预订名额；完成时中的 reserved 是动词。
0019|The latest figures show that fewer students drive to school.|figures|数字或统计数据|人物~身材~认为|show that 与 latest 修饰复数名词，指提供结论的数据。
0020|We discovered the old photograph by accident while sorting a drawer.|by accident|偶然地|及时~故意地~另外|sorting a drawer 是另一项活动，discover 表意外发现；by accident 与 on purpose 相反。
0021|Please turn down the music; the interview is being recorded next door.|turn down|调低音量|拒绝邀请~出现~翻转物体|直接宾语 music，加上录音原因，限定为调低，不是拒绝申请。
0022|The discussion brought about a useful change in the club's rules.|brought about|导致|带回~抚养~出版|宾语 a change，构成原因与结果关系；bring about changes 是引起变化。
0023|The improvement in her writing came from careful revision, not luck.|improvement|改善，名词|改进，动词~改善的，形容词~改善地，副词|The 后接名词主语，-ment 是常见名词后缀；句子中的 came 才是谓语。
0024|The instructions were unclear, so we asked for an explanation.|unclear|不清楚的|有用的~不能改变的~不公平的|un- 在 clear 前构成否定；asked for explanation 提供原因验证。
0025|As the results appeared on the screen, her hands trembled and her heart raced.|hands trembled and heart raced|用身体反应表现紧张或激动|直接说明天气寒冷~证明她在跑步~说明她生病|results 的情境支持期待中的生理反应，但仅凭这句不能诊断疾病，也不能唯一断言是恐惧。
0026|I would appreciate it if you could confirm your attendance by Friday.|would appreciate it if|礼貌请求对方确认|责备对方迟到~宣布活动结束~表示自己已到场|could 与 would 使请求委婉；confirm attendance 是所希望对方做的事。
0027|Please fasten your seat belt and return your seat to the upright position.|seat belt / upright|交通工具上的安全指令|图书馆借阅规定~餐厅点餐要求~旅馆退房流程|seat belt 与座椅直立是场景线索；仅凭此句不能判断具体航空公司。
0028|The results suggest a possible link, but more evidence is needed before drawing a conclusion.|evidence / conclusion|证据 / 结论|设备 / 竞争~经验 / 机会~影响 / 发明|more ... needed 表尚缺证据；possible 和 before 限制结论强度，不能读成已证实因果。
0029|The return trip took three hours, although we had planned to travel by a faster route.|trip / travel|一次行程 / 旅行这一活动|航海 / 一次行程~活动 / 生命~航程 / 旅行团|trip 可数，指一次行程；to travel 是不定式，travel 在这里为动词。
0030|The principal announced the results over the school radio.|announced|公开通知消息|正式宣战~私下猜测~反复争论|results 和 school radio 适合 announce 公布消息；declare 常用于正式立场或状态的宣告。
0031|The workshop gave me an opportunity to practise speaking, although I had little chance of winning the prize.|opportunity / chance|机会 / 可能性|可能性 / 机会~偶然 / 计划~职业 / 奖励|an opportunity to do 是做某事的机会，little chance of doing 在此指成功可能性很小。
0032|Please ensure that every window is closed before you leave.|ensure|确保|向某人保证~给财产投保~怀疑|ensure that + 事实要求，assure 常接人，insure 通常指保险业务。
0033|Meal prices vary from day to day because the menu changes.|vary|有差异，变化|交换~兑换~改变身份|from day to day 强调价格并不固定；vary 在此不及物。
0034|Take a paper map in case your phone battery runs out.|in case|以防|如果发生，后接名词~绝不~既然|后接完整从句，说明预防性准备；in case of 要接名词或名词短语。
0035|The paper is made from recycled plant fibres.|made from|由原料加工制成|由成员组成~被制成某种成品~看得见原状的简单组装|纸张加工后不直接保留原料形状，made from 表原料来源；made into 后接成品。
0036|A fallen tree held up traffic for more than an hour.|held up|延误|坚持住~伸出~抑制感情|traffic 和 for more than an hour 说明造成交通延误；不是举起交通。
0037|The number of applications has doubled, but the amount of work has not.|number / amount|可数数量 / 不可数数量|不可数数量 / 可数数量~工作岗位 / 工人~资金 / 年龄|applications 可数复数，用 number；work 此处不可数，用 amount。
0038|The new heater is economical because it uses less electricity.|economical|节约的|经济领域的~历史性的~历史有关的|uses less electricity 是耗能少，economical 强调节省资源，不是 economic 经济的。
0039|It was considerate of you to lower your voice while she was resting.|considerate|体贴的|数量很大的~敏感的~可感知的|评价为他人着想的行为；considerable 表相当大的，不能形容这种品质。
0040|He laid the wet coats on the bench and then lay down beside the fire.|laid / lay|放置 / 躺下|躺下 / 放置~说谎 / 放置~放置 / 说谎|lay-laid-laid 是及物动词；lie-lay-lain 表躺，不接宾语。两者过去式不同。
0041|It is common practice here to repair damaged books instead of throwing them away.|practice|惯常做法|音乐练习~医生诊所~操场训练|common practice + to do 表惯例，具体行为由后面的不定式说明。
0042|Each group will present its findings to the class tomorrow.|present|展示或汇报|礼物~在场的~当前的|will 后接动词原形，findings 是汇报内容，不能按名词礼物理解。
0043|She was content with a small part in the play as long as she could join the team.|content|满意的|内容~含量~目录|be content with 是对……满意；as long as 交代她满足的条件。
0044|Checking the measurements is critical to the success of the experiment.|critical|至关重要的|爱挑剔的~批评文章~不感兴趣的|critical to success 表对成功关键，不是在评价某人尖刻。
0045|The museum tour is free of charge, but booking is required.|free|免费的|不受束缚的~有空的~释放|of charge 限定不收费；但 booking is required 说明仍需预约。
0046|The coach wanted a just decision, not one that favoured the home team.|just|公正的|仅仅~刚才~恰好|a 后修饰 decision，是形容词；not favoured the home team 与公平形成对照。
0047|Her proposal is based on sound evidence rather than a single rumour.|sound|可靠的|声音~听起来~海峡|修饰 evidence，rather than rumour 表可靠证据和传闻的对比。
0048|Could you spare ten minutes to check my application?|spare|抽出|备用的~多余的~饶恕|spare time to do 表抽时间做事；这里不是形容词。
0049|I cannot stand people talking loudly during a film.|stand|忍受|站立~架子~位于|cannot stand + 人/doing 表无法忍受；不描述姿势。
0050|All outdoor events are subject to weather conditions.|subject to|受……影响或限制|学校学科~研究对象~使别人遭受|天气可能改变安排，be subject to 在这里表取决于条件。
0051|The guide treated every question as an opportunity to explain more.|treated ... as|把……看作|治疗~请客~加工材料|as 后是身份或看法，treat A as B 表把 A 当作 B。
0052|We tried a different password, but it still did not work.|work|奏效|作品~工作岗位~劳动|password 是主语，表示尝试是否有效；不是人在工作。
0053|I second the suggestion that we begin with a small trial.|second|附议，支持|第二的~一秒钟~次要的|I 后需要谓语，宾语 suggestion 指支持刚提出的建议。
0054|What matters most is whether the information is accurate.|matters|重要，要紧|物质~事件~麻烦|What matters most 作为主语从句，matter 是动词，强调准确性的重要性。
0055|Would you mind opening the window a little?|mind|介意|头脑~留心照看~改变主意|Would you mind doing 是礼貌请求，后接动名词。
0056|We missed the last bus because the meeting finished late.|missed|没赶上|想念~未击中目标~丢失物品|last bus 与 meeting finished late 建立迟到错过交通工具的语境。
0057|After several interviews, she finally landed a job at the museum.|landed|获得|着陆~土地~靠岸|job 作宾语，land a job 为成功获得工作。
0058|The teacher is on leave, so another member of staff will take the class.|leave|休假|离开，动词~留下的东西~允许，动词|on leave 是介词短语，表休假；代课信息提供语境。
0059|The community centre is run entirely by volunteers.|run|经营管理|跑步~流淌~竞选|centre 与被动语态说明由志愿者运营，不是中心在跑步。
0060|When the discussion turned to transport, several students raised their hands.|turned to|转向话题|变成颜色~轮流~拒绝|discussion 为主语，transport 是新话题；不是把物体转身。
0061|After checking the map, we headed towards the nearest village.|headed|前往|头部~标题~居于榜首|towards 给出方向，check the map 支持行进语境。
0062|Could you give me a hand with these boxes?|hand|帮助|手表指针~手写~递交文件|give sb a hand with sth 是帮忙处理某事。
0063|The club faces a difficult choice between raising fees and reducing activities.|faces|面临|脸部~面向建筑~给表面涂层|choice 是面对的难题，不是身体部位。
0064|Several local businesses backed the plan by offering free materials.|backed|支持|后退~背部~返回|by offering materials 说明具体支持方式，back 是及物动词。
0065|We picked the quieter room so that everyone could hear the speaker.|picked|挑选|采摘~啄食~挑毛病|room 是选择对象，so that 给出选择理由。
0066|Please place the completed forms in the box by the door.|place|放置|地方~名次~空位|祈使句中 place 作动词，forms 是宾语，in the box 给位置。
0067|The report points out that the sample is too small for a firm conclusion.|points out|指出|指向道路~得分~尖端|宾语 that 从句是指出的内容，out 与 point 组成固定短语。
0068|The editor pressed us to submit the article before noon.|pressed|催促|按压按钮~新闻界~熨烫|press sb to do 表催促某人做事；宾语是 us 不是按钮。
0069|Two students stayed to clean up; the rest went home.|rest|其余的人|休息~支撑~剩余时间|the rest 回指除两人之外的学生，went 表复数人群的动作。
0070|Every member has the right to speak, even when others disagree.|right|权利|右边~正确的~立即|has the right to do 表拥有做某事的权利。
0071|The second round of interviews will take place next week.|round|轮次|圆形的~围绕~附近|second 与 interviews 限定选拔的第二轮。
0072|The documents were locked in a safe behind the desk.|safe|保险箱|安全的~平安地~可靠的人|a 后为可数名词，locked in 限定盛放重要物品的保险箱。
0073|The company ships replacement parts to remote schools.|ships|运送|轮船，名词~搭船旅行~沉没|主语 company，parts 是宾语，ships 为第三人称单数动词。
0074|Older students should not have to shoulder all the responsibility.|shoulder|承担|肩膀~推挤~背包带|宾语 responsibility，shoulder 表承担责任。
0075|A sudden silence can be a sign that the audience is confused.|sign|迹象|签名~路牌~手语动作|a sign that 从句表某种情况的迹象，注意 can be 并非一定如此。
0076|Since nobody objected, we agreed to try the new arrangement.|Since|既然，因为|自从~从那以后~虽然|从句给出达成同意的原因，没有作为时间起点。
0077|The form asks applicants to state why they want to join.|state|陈述|州~状态~国家|to 后接动词，why 从句是陈述的内容。
0078|Please keep the camera still while I take the photograph.|still|静止不动的|仍然~尽管如此~更|keep + 宾语 + 补语，still 描述相机的状态，防止画面晃动。
0079|The device stores a copy of every recording for later review.|stores|储存|商店~物资~出售|recording 与 for later review 表保存数据，不是购物。
0080|Our classroom is on the third story of the building.|story|楼层|故事~新闻报道~借口|third 和 of the building 限定楼层；story 是美式拼写，英式常写 storey。
0081|What struck me most was how patiently the guide answered repeated questions.|struck|给人强烈印象|罢工~撞击身体~敲响时钟|What struck me most 表最令我印象深刻的是；后面的从句解释原因。
0082|Before the interview, my teacher gave me a useful tip: pause before answering.|tip|实用建议|小费~尖端~倾倒|冒号后的 pause before answering 是具体建议，不涉及付费。
0083|The number of entries topped five hundred for the first time.|topped|超过|顶部~盖子~最高的|entries 和 five hundred 表数量超过阈值；不是物体的顶部。
0084|The volunteers were trained to check the equipment before each session.|trained|接受培训|乘火车~一连串~拖行|be trained to do 表被训练做某事，equipment 是培训内容。
0085|Could you watch my bag while I get the tickets?|watch|照看|手表~观看比赛~持续等待|宾语 bag，加上临时离开的请求，表示帮忙看管。
0086|She waved to us from the other side of the square.|waved|挥手示意|波浪~一轮热潮~放弃权利|wave to sb 表向某人挥手；放弃权利通常拼作 waive。
0087|Even after several setbacks, he never lost the will to continue.|will|意志|将要~遗嘱~强迫命令|the will to do 表做某事的意志，setbacks 提供坚持的语境。
0088|The project needs more capital before it can buy the machines.|capital|资金|首都~大写字母~极好的|buy machines 说明项目需要资金投入，不是城市。
0089|The repaired bridge now meets the required safety standards.|meets|符合，满足|见面~迎接~遭遇对手|meet standards 表达到标准；bridge 不是参加会面的主体。'''
QUESTIONS=[]
for line in DATA.strip().splitlines():
    n,sentence,target,answer,distractors,why=line.split('|')
    kid='VOC-'+n
    QUESTIONS.append(mcq('CX-'+kid+'-01',kid,sentence+'\n根据上下文，'+target+' 在这里最恰当的意思是？',[answer]+distractors.split('~'),answer,why))
