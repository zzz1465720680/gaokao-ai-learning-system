"""CONTEXT RECONSTRUCTION: six visible foundation examples only.

This is not the full original module or three complete guide entries. Only
example fields are retained; incomplete/unverified surrounding lesson text is
excluded. There is no historical per-example or whole-file hash for this file.
"""

FOUNDATION_EXAMPLE_FRAGMENTS = {'GRAM-0001': {'examples': [{'title': '把修饰先放在一边',
                             'problem': 'The young volunteers at the station gave the visitors a clear map.',
                             'steps': [{'title': '先找动作',
                                        'body': 'gave 是 give 的过去式，先问“谁给？”得到 The young volunteers at the '
                                                'station。'},
                                       {'title': '认出两个对象', 'body': 'the visitors 是接收者；a clear map 是给出的事物。'},
                                       {'title': '还原骨架',
                                        'body': 'Volunteers gave visitors a map. → 主语 + 谓语 + 间接宾语 + 直接宾语；at '
                                                'the station 修饰 volunteers。'}],
                             'answer': '这句话核心意思是：志愿者给游客一张地图。',
                             'transfer': '遇到两个名词短语，不急着认成两个宾语；先问它们是否是“接收者 + 事物”。'},
                            {'title': '为什么 useful 不是第二个宾语？',
                             'problem': 'We found the map useful.',
                             'steps': [{'title': '定位动作与对象', 'body': 'found 表示“发现/认为”，the map 是被评价的对象。'},
                                       {'title': '检验后项关系',
                                        'body': 'useful 在说地图的性质；可以理解为 the map was useful。它不是另一个被找到的东西。'},
                                       {'title': '确定职能', 'body': 'useful 补充说明宾语 the map，因此是宾语补足语。'}],
                             'answer': 'We / found / the map / useful：S + V + O + C。',
                             'transfer': '再比较 We found a map in the drawer.，in the drawer '
                                         '交代发现地图的位置，不是“地图具有的性质”。'}]},
 'GRAM-0002': {'examples': [{'title': '先抓外层，再读内层',
                             'problem': 'The book that my teacher recommended last week has changed my view '
                                        'of science.',
                             'steps': [{'title': '圈出从句范围',
                                        'body': 'that my teacher recommended last week 从 that 开始，补充说明 '
                                                'book；从句内 my teacher 是主语，recommended 是谓语。'},
                                       {'title': '读出主句骨架',
                                        'body': 'The book has changed my view. 注意 has changed 是现在完成时的完整谓语。'},
                                       {'title': '补回信息',
                                        'body': '哪本书？老师上周推荐的。改变了什么？我对科学的看法。last week 属于推荐事件，不要求主句改成一般过去时。'}],
                             'answer': '老师上周推荐的那本书改变了我对科学的看法。',
                             'transfer': '先按分句归属分配时间状语，不能看到 last week 就决定整句所有动词时态。'},
                            {'title': '介词短语再长也不抢主语位置',
                             'problem': 'The quality of the answers from the two groups was different.',
                             'steps': [{'title': '找中心词',
                                        'body': '主语中心词是 quality；The quality 是保留限定词的简化主语，of the answers 和 from the two groups '
                                                '提供限定。'},
                                       {'title': '核对谓语',
                                        'body': '系表结构 was different 描述质量；was 是系动词，与单数 quality 保持一致，different '
                                                '是表语。'},
                                       {'title': '检验缩句',
                                        'body': 'The quality was different. 骨架成立；不能因紧邻 groups 就用 were。'}],
                             'answer': '两组答案的质量不同。',
                             'transfer': '主谓一致看主语中心与语法结构，而不是看离谓语最近的名词。'}]},
 'GRAM-0004': {'examples': [{'title': '同一动作，三个观察窗口',
                             'problem': '比较：I read the report yesterday. / I was reading it at eight '
                                        'yesterday evening. / I have read it, so I can discuss it now.',
                             'steps': [{'title': '定位三个参照点',
                                        'body': '第一句把事件放进已结束的昨天；第二句选取昨晚八点的过程；第三句从现在回看阅读经历。'},
                                       {'title': '解释选择',
                                        'body': 'read（过去式）记录事件；was reading 描述当时正在读；have read 强调现在已有讨论所需的信息。'},
                                       {'title': '避免机械规则', 'body': '第三句不是因为中文有“已经”才用完成时，而是语境将过去阅读和现在联系起来。'}],
                             'answer': '时间点 + 动作视角 + 当前语境，一起决定时态。',
                             'transfer': '“昨天读过”与“现在知道内容”都可能涉及同一事件，但说话者表达重点不同。'},
                            {'title': '在过去的某点向前回看',
                             'problem': 'When we reached the cinema, the film had already started.',
                             'steps': [{'title': '找到过去锚点', 'body': 'reached 是“我们到达”这个过去时点。'},
                                       {'title': '给动作排序', 'body': '电影开始早于我们到达，也早于现在；本句的过去完成时以“到达”为参照，说明到达时电影已经开始。'},
                                       {'title': '选用形式', 'body': '先发生的 start 用 had started；到达用 reached。'}],
                             'answer': '过去更早：had started → 过去参照：reached → 现在。',
                             'transfer': '只说 The film started at seven yesterday. 时，用一般过去时就够了。'}]}}
