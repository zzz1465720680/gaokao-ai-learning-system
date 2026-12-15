/* ==========================================================================
   word-lookup-dict.js — 英语离线词典索引、词义清洗与精确词形还原引擎
   ---------------------------------------------------------------------------
   1. 零 DOM 依赖纯词典引擎，由 word-lookup.js 调用并对外保持 WordLookup API 兼容。
   2. 索引顺序：高考 3500 核心词库 + 700 基础词表 + 精校纠偏与高频补充词；
      自动合并大小写冲突词头（如 may/May、march/March、china/China），杜绝专名覆盖常用词。
   3. 精确词形还原：遵守英语正字法与词性守卫（-es 仅 s/x/z/ch/sh/o 才去 es、-ves 先试 -ve、
      -ed/-ing/-er/-est 防单辅音闭音节截胡 -e 原型、-er/-est/-ly 校验词性、支持 -ically/-lly
      与双向英美拼写互转），从根源消除张冠李戴。
   ========================================================================== */
(function (global) {
  'use strict';

  var CACHE_KEY = 'gkEnAi.wordDictCache.v1';
  var CACHE_LIMIT = 400;

  /* 高考 3500 源词表（GaoZhong_2）遗漏的常用词、大小写冲突纠偏、同形异义双义合并与语法术语 */
  var EXTRA_CORE_WORDS = {
    /* 大小写冲突、源表残缺与同形异义纠偏（显式 override） */
    a: { pos: 'art.', phonetic: 'eɪ; ə', meaning: '一（个、件……），用于辅音音素开头的单数可数名词前', override: true },
    am: { pos: 'v.', phonetic: 'æm; əm', meaning: '是（be 的第一人称单数现在时）', override: true },
    pm: { pos: 'abbr.', phonetic: 'ˌpiːˈem', meaning: '下午，午后（p.m. / Post Meridiem）', override: true },
    dr: { pos: 'n.', phonetic: 'ˈdɒktər', meaning: '医生，大夫；博士（Doctor 的缩写）', override: true },
    may: { pos: 'modal v. / n.', phonetic: 'meɪ', meaning: '可以，可能，也许；祝愿；n. (May) 五月', override: true },
    march: { pos: 'v. / n.', phonetic: 'mɑːrtʃ', meaning: '行军，前进，游行；n. (March) 三月', override: true },
    miss: { pos: 'v. / n.', phonetic: 'mɪs', meaning: '错过，未赶上；想念，怀念；n. (Miss) 小姐，女士', override: true },
    china: { pos: 'n.', phonetic: 'ˈtʃaɪnə', meaning: '瓷器；n. (China) 中国', override: true },
    pop: { pos: 'n. / adj. / v.', phonetic: 'pɒp', meaning: '流行音乐（的），大众的；汽水；v. 突然出现，发出砰的一声', override: true },
    found: { pos: 'v.', phonetic: 'faʊnd', meaning: '建立，创办；find 的过去式/过去分词（找到，发现）', override: true },
    bent: { pos: 'v. / adj.', phonetic: 'bent', meaning: 'bend 的过去式/过去分词（弯曲）；adj. 弯曲的；下定决心的', override: true },
    bit: { pos: 'n. / v.', phonetic: 'bɪt', meaning: '一点，少量；[计] 比特；v. bite 的过去式（咬）', override: true },
    leaves: { pos: 'v. / n.', phonetic: 'liːvz', meaning: 'leave 的三单形式（离开；留下）；leaf 的复数（树叶）', override: true },
    lives: { pos: 'v. / n.', phonetic: 'laɪvz; lɪvz', meaning: 'live 的三单形式（居住；生活）；life 的复数（生命，生活）', override: true },
    saw: { pos: 'v. / n.', phonetic: 'sɔː', meaning: 'see 的过去式（看见）；n. / v. 锯，锯开', override: true },
    rose: { pos: 'v. / n.', phonetic: 'roʊz', meaning: 'rise 的过去式（上升，升起）；n. 玫瑰，蔷薇', override: true },
    left: { pos: 'adj. / adv. / v.', phonetic: 'left', meaning: '左边的，向左；n. 左边；v. leave 的过去式/过去分词（离开；留下）', override: true },
    felt: { pos: 'v. / n.', phonetic: 'felt', meaning: 'feel 的过去式/过去分词（感觉，觉得）；n. 毛毡', override: true },
    bore: { pos: 'v. / n.', phonetic: 'bɔːr', meaning: 'bear 的过去式（忍受，承受）；v. 使厌烦；n. 令人厌烦的人或事', override: true },
    bound: { pos: 'adj. / v.', phonetic: 'baʊnd', meaning: '必然的，有义务的；开往……的；v. bind 的过去式/过去分词（捆绑，约束）', override: true },
    /* 高频基础功能词与缩写 */
    from: { pos: 'prep.', phonetic: 'frʌm; frəm', meaning: '从……起；来自；出于；距' },
    can: { pos: 'modal v. / n.', phonetic: 'kæn; kən', meaning: '能，能够；可以；罐头' },
    do: { pos: 'v. / aux.', phonetic: 'duː', meaning: '做，干；构成疑问/否定/强调的助动词' },
    does: { pos: 'v. / aux.', phonetic: 'dʌz', meaning: 'do 的第三人称单数形式' },
    did: { pos: 'v. / aux.', phonetic: 'dɪd', meaning: 'do 的过去式' },
    done: { pos: 'v. / adj.', phonetic: 'dʌn', meaning: 'do 的过去分词；完成的，做完的' },
    is: { pos: 'v.', phonetic: 'ɪz', meaning: '是（be 的第三人称单数现在时）' },
    an: { pos: 'art.', phonetic: 'æn; ən', meaning: '一个（用于元音音素开头的单数可数名词前）' },
    are: { pos: 'v.', phonetic: 'ɑːr; ər', meaning: '是（be 的复数及第二人称现在时）' },
    was: { pos: 'v.', phonetic: 'wɒz; wəz', meaning: '是（be 的过去式单数）' },
    were: { pos: 'v.', phonetic: 'wɜːr; wər', meaning: '是（be 的过去式复数或虚拟语气）' },
    been: { pos: 'v.', phonetic: 'biːn; bɪn', meaning: 'be 的过去分词（常构成完成时或被动语态）' },
    has: { pos: 'v. / aux.', phonetic: 'hæz; həz', meaning: '有；吃（have 的三单）；构成现在完成时' },
    had: { pos: 'v. / aux.', phonetic: 'hæd; həd', meaning: 'have 的过去式/过去分词；构成过去完成时' },
    "don't": { pos: 'aux.', phonetic: 'doʊnt', meaning: 'do not 的缩写（一般现在时否定：不）', lemma: 'do' },
    "doesn't": { pos: 'aux.', phonetic: 'ˈdʌznt', meaning: 'does not 的缩写（三单一般现在时否定：不）', lemma: 'do' },
    "didn't": { pos: 'aux.', phonetic: 'ˈdɪdnt', meaning: 'did not 的缩写（一般过去时否定：没有，不曾）', lemma: 'do' },
    "haven't": { pos: 'aux.', phonetic: 'ˈhævnt', meaning: 'have not 的缩写（完成时否定：还没有，未曾）', lemma: 'have' },
    "hasn't": { pos: 'aux.', phonetic: 'ˈhæznt', meaning: 'has not 的缩写（三单完成时否定：还没有）', lemma: 'have' },
    "hadn't": { pos: 'aux.', phonetic: 'ˈhædnt', meaning: 'had not 的缩写（过去完成时否定：此前未曾）', lemma: 'have' },
    "can't": { pos: 'modal v.', phonetic: 'kænt', meaning: 'cannot 的缩写（不能，不会，不可能）', lemma: 'can' },
    "couldn't": { pos: 'modal v.', phonetic: 'ˈkʊdnt', meaning: 'could not 的缩写（过去不能，不可能）', lemma: 'could' },
    "won't": { pos: 'modal v.', phonetic: 'woʊnt', meaning: 'will not 的缩写（将不会，不愿意）', lemma: 'will' },
    "wouldn't": { pos: 'modal v.', phonetic: 'ˈwʊdnt', meaning: 'would not 的缩写（过去不会，不肯）', lemma: 'would' },
    "shouldn't": { pos: 'modal v.', phonetic: 'ˈʃʊdnt', meaning: 'should not 的缩写（不应该）', lemma: 'should' },
    "mustn't": { pos: 'modal v.', phonetic: 'ˈmʌsnt', meaning: 'must not 的缩写（禁止，千万不要）', lemma: 'must' },
    "isn't": { pos: 'v.', phonetic: 'ˈɪznt', meaning: 'is not 的缩写（不是，不在）', lemma: 'be' },
    "aren't": { pos: 'v.', phonetic: 'ɑːrnt', meaning: 'are not 的缩写（不是，不在）', lemma: 'be' },
    "wasn't": { pos: 'v.', phonetic: 'ˈwɒznt', meaning: 'was not 的缩写（过去不是/不在）', lemma: 'be' },
    "weren't": { pos: 'v.', phonetic: 'wɜːrnt', meaning: 'were not 的缩写（过去不是/不在）', lemma: 'be' },
    "o'clock": { pos: 'adv.', phonetic: 'əˈklɒk', meaning: '……点钟' },
    us: { pos: 'pron.', phonetic: 'ʌs; əs', meaning: '我们（we 的宾格）' },
    mr: { pos: 'n.', phonetic: 'ˈmɪstər', meaning: '先生（Mister 的缩写）' },
    mrs: { pos: 'n.', phonetic: 'ˈmɪsɪz', meaning: '夫人，太太' },
    ms: { pos: 'n.', phonetic: 'mɪz', meaning: '女士（不指明婚否）' },
    /* 源词库遗漏的高频核心词与常见复合词 */
    tear: { pos: 'v. / n.', phonetic: 'teər; tɪər', meaning: 'v. 撕裂，扯破（过去式 tore，过去分词 torn）；n. 眼泪，泪水' },
    bind: { pos: 'v.', phonetic: 'baɪnd', meaning: '捆绑，束缚；装订；使结合（过去式/过去分词 bound）' },
    travel: { pos: 'v. / n.', phonetic: 'ˈtrævl', meaning: '旅行，游历；行进，传播' },
    freshman: { pos: 'n.', phonetic: 'ˈfreʃmən', meaning: '（大学或中学的）一年级新生（复数 freshmen）' },
    cope: { pos: 'v.', phonetic: 'koʊp', meaning: '应对，处理，克服困难（常与 with 连用）' },
    turtle: { pos: 'n.', phonetic: 'ˈtɜːrtl', meaning: '海龟，龟' },
    cafe: { pos: 'n.', phonetic: 'kæˈfeɪ', meaning: '咖啡馆，小餐馆（亦作 café）' },
    'e-mail': { pos: 'n. / v.', phonetic: 'ˈiːmeɪl', meaning: '电子邮件；发电子邮件' },
    't-shirt': { pos: 'n.', phonetic: 'ˈtiːʃɜːrt', meaning: 'T 恤衫，短袖汗衫' },
    'x-ray': { pos: 'n. / v.', phonetic: 'ˈeksreɪ', meaning: 'X 射线，X 光片；用 X 光检查' },
    'well-known': { pos: 'adj.', phonetic: 'ˌwelˈnoʊn', meaning: '众所周知的，著名的' },
    'up-to-date': { pos: 'adj.', phonetic: 'ˌʌptəˈdeɪt', meaning: '最新的，现代的，跟上时代的' },
    'non-profit': { pos: 'adj. / n.', phonetic: 'ˌnɒnˈprɒfɪt', meaning: '非营利的；非营利组织' },
    'state-of-the-art': { pos: 'adj.', phonetic: 'ˌsteɪtəvðiˈɑːrt', meaning: '最先进的，达到最高技术水平的' },
    'self-control': { pos: 'n.', phonetic: 'ˌselfkənˈtroʊl', meaning: '自我控制，自制力' },
    specific: { pos: 'adj.', phonetic: 'spəˈsɪfɪk', meaning: '具体的，明确的；特定的，特有的' },
    inner: { pos: 'adj.', phonetic: 'ˈɪnər', meaning: '内部的，里面的；内心的' },
    liver: { pos: 'n.', phonetic: 'ˈlɪvər', meaning: '肝脏' },
    flatter: { pos: 'v. / adj.', phonetic: 'ˈflætər', meaning: 'v. 奉承，讨好，阿谀；使感到荣幸；adj. flat 的比较级（更平坦的）' },
    desk: { pos: 'n.', phonetic: 'desk', meaning: '书桌，课桌，办公桌' },
    despite: { pos: 'prep.', phonetic: 'dɪˈspaɪt', meaning: '尽管，不管（后接名词/动名词，不接从句）' },
    warn: { pos: 'v.', phonetic: 'wɔːrn', meaning: '警告，告诫；提醒注意' },
    serve: { pos: 'v.', phonetic: 'sɜːrv', meaning: '服务；招待，端上（饭菜）；充当，起……作用' },
    display: { pos: 'v. / n.', phonetic: 'dɪˈspleɪ', meaning: '展示，陈列；显露；展览' },
    launch: { pos: 'v. / n.', phonetic: 'lɔːntʃ', meaning: '发起，启动（项目/活动）；发射；上市' },
    restore: { pos: 'v.', phonetic: 'rɪˈstɔːr', meaning: '修复，恢复；归还' },
    donate: { pos: 'v.', phonetic: 'ˈdoʊneɪt', meaning: '捐赠，捐献' },
    invest: { pos: 'v.', phonetic: 'ɪnˈvest', meaning: '投资；投入（时间、精力等）' },
    exhaust: { pos: 'v. / n.', phonetic: 'ɪɡˈzɔːst', meaning: '使精疲力竭；耗尽；废气' },
    exhausted: { pos: 'adj.', phonetic: 'ɪɡˈzɔːstɪd', meaning: '精疲力竭的；耗尽的' },
    verify: { pos: 'v.', phonetic: 'ˈverɪfaɪ', meaning: '核实，验证，查证' },
    update: { pos: 'v. / n.', phonetic: 'ˌʌpˈdeɪt', meaning: '更新，使现代化；最新进展' },
    upload: { pos: 'v. / n.', phonetic: 'ˌʌpˈloʊd', meaning: '上传（文件、数据等）' },
    scatter: { pos: 'v.', phonetic: 'ˈskætər', meaning: '撒，播撒；驱散；散开' },
    spill: { pos: 'v. / n.', phonetic: 'spɪl', meaning: '（使）洒出，溢出，泼出' },
    community: { pos: 'n.', phonetic: 'kəˈmjuːnəti', meaning: '社区；群体，界；共同体' },
    resident: { pos: 'n. / adj.', phonetic: 'ˈrezɪdənt', meaning: '居民，住户；居住的，常驻的' },
    professor: { pos: 'n.', phonetic: 'prəˈfesər', meaning: '教授' },
    survey: { pos: 'n. / v.', phonetic: 'ˈsɜːrveɪ', meaning: '民意调查，勘测；审视，调查' },
    marine: { pos: 'adj. / n.', phonetic: 'məˈriːn', meaning: '海洋的，海生的；海运的' },
    coastal: { pos: 'adj.', phonetic: 'ˈkoʊstl', meaning: '沿海的，海岸的' },
    wetland: { pos: 'n.', phonetic: 'ˈwetlænd', meaning: '湿地，沼泽地' },
    trail: { pos: 'n. / v.', phonetic: 'treɪl', meaning: '小径，山间步道；踪迹；拖拉' },
    hiker: { pos: 'n.', phonetic: 'ˈhaɪkər', meaning: '徒步旅行者，远足者' },
    workshop: { pos: 'n.', phonetic: 'ˈwɜːrkʃɒp', meaning: '研讨会，工作坊；车间，作坊' },
    laboratory: { pos: 'n.', phonetic: 'ˈlæbrətɔːri', meaning: '实验室，研究室' },
    signpost: { pos: 'n.', phonetic: 'ˈsaɪnpoʊst', meaning: '路标，指示牌' },
    porcelain: { pos: 'n.', phonetic: 'ˈpɔːrsəlɪn', meaning: '瓷器，瓷' },
    observatory: { pos: 'n.', phonetic: 'əbˈzɜːrvətɔːri', meaning: '天文台，气象台，观测站' },
    dense: { pos: 'adj.', phonetic: 'dens', meaning: '密集的，稠密的；（雾等）浓重的' },
    campus: { pos: 'n.', phonetic: 'ˈkæmpəs', meaning: '（大学或中学）校园' },
    cultural: { pos: 'adj.', phonetic: 'ˈkʌltʃərəl', meaning: '文化的，与文化有关的' },
    responsible: { pos: 'adj.', phonetic: 'rɪˈspɒnsəbl', meaning: '负责任的；作为原因的（be responsible for）' },
    essential: { pos: 'adj. / n.', phonetic: 'ɪˈsenʃl', meaning: '必不可少的，极其重要的；本质的；必需品' },
    unexpected: { pos: 'adj.', phonetic: 'ˌʌnɪkˈspektɪd', meaning: '出乎意料的，未预料到的' },
    outdoor: { pos: 'adj.', phonetic: 'ˈaʊtdɔːr', meaning: '户外的，露天的' },
    recyclable: { pos: 'adj.', phonetic: 'ˌriːˈsaɪkləbl', meaning: '可回收利用的' },
    upcoming: { pos: 'adj.', phonetic: 'ˈʌpkʌmɪŋ', meaning: '即将到来的，将要发生的' },
    species: { pos: 'n.', phonetic: 'ˈspiːʃiːz', meaning: '物种，种类（单复数同形）' },
    sample: { pos: 'n. / v.', phonetic: 'ˈsæmpl', meaning: '样本，样品；抽样检验' },
    sensor: { pos: 'n.', phonetic: 'ˈsensər', meaning: '传感器，感应器' },
    seminar: { pos: 'n.', phonetic: 'ˈsemɪnɑːr', meaning: '研讨会，专题讨论课' },
    robotics: { pos: 'n.', phonetic: 'roʊˈbɒtɪks', meaning: '机器人技术，机器人学' },
    reader: { pos: 'n.', phonetic: 'ˈriːdər', meaning: '读者；读物' },
    fisherman: { pos: 'n.', phonetic: 'ˈfɪʃərmən', meaning: '渔民，钓鱼者（复数 fishermen）' },
    torrential: { pos: 'adj.', phonetic: 'təˈrenʃl', meaning: '倾盆的，滂沱的；（水流等）猛烈的' },
    expedition: { pos: 'n.', phonetic: 'ˌekspəˈdɪʃn', meaning: '探险，远征；考察队' },
    revolve: { pos: 'v.', phonetic: 'rɪˈvɒlv', meaning: '旋转，公转；围绕……运转' },
    diligent: { pos: 'adj.', phonetic: 'ˈdɪlɪdʒənt', meaning: '勤奋的，用功的，一丝不苟的' },
    propose: { pos: 'v.', phonetic: 'prəˈpoʊz', meaning: '提议，建议；打算；求婚' },
    orbit: { pos: 'v. / n.', phonetic: 'ˈɔːrbɪt', meaning: '绕轨道运行，公转；轨道' },
    glitch: { pos: 'n.', phonetic: 'ɡlɪtʃ', meaning: '小故障，失灵，程序差错' },
    troubleshoot: { pos: 'v.', phonetic: 'ˈtrʌblʃuːt', meaning: '排查并检修故障，解决难题' },
    aggravate: { pos: 'v.', phonetic: 'ˈæɡrəveɪt', meaning: '使恶化，加重；激怒' },
    duplicate: { pos: 'v. / n.', phonetic: 'ˈdjuːplɪkeɪt', meaning: '复制，重复；副本' },
    /* 常见英语题干语法金属语 */
    subject: { pos: 'n.', phonetic: 'ˈsʌbdʒɪkt', meaning: '主语；主题，学科' },
    verb: { pos: 'n.', phonetic: 'vɜːrb', meaning: '动词' },
    object: { pos: 'n. / v.', phonetic: 'ˈɒbdʒɪkt', meaning: '宾语；物体，目标；v. 反对' },
    complement: { pos: 'n.', phonetic: 'ˈkɒmplɪmənt', meaning: '补语，补足语；补充物' },
    predicate: { pos: 'n.', phonetic: 'ˈpredɪkət', meaning: '谓语' },
    attribute: { pos: 'n. / v.', phonetic: 'ˈætrɪbjuːt', meaning: '定语；属性，特征；v. 归因于' },
    attributive: { pos: 'adj. / n.', phonetic: 'əˈtrɪbjətɪv', meaning: '定语的（attributive clause 定语从句）' },
    adverbial: { pos: 'adj. / n.', phonetic: 'ædˈvɜːrbiəl', meaning: '状语的；状语（adverbial clause 状语从句）' },
    participle: { pos: 'n.', phonetic: 'ˈpɑːrtɪsɪpl', meaning: '分词（现在分词 / 过去分词）' },
    infinitive: { pos: 'n.', phonetic: 'ɪnˈfɪnətɪv', meaning: '动词不定式（to do）' },
    gerund: { pos: 'n.', phonetic: 'ˈdʒerənd', meaning: '动名词（doing 作名词成分）' },
    clause: { pos: 'n.', phonetic: 'klɔːz', meaning: '分句，从句；条款' },
    phrase: { pos: 'n.', phonetic: 'freɪz', meaning: '短语，词组' },
    sentence: { pos: 'n.', phonetic: 'ˈsentəns', meaning: '句子；判决' },
    pattern: { pos: 'n.', phonetic: 'ˈpætərn', meaning: '句型，模式，规律；图案' },
    tense: { pos: 'n. / adj.', phonetic: 'tens', meaning: '（动词）时态；adj. 紧张的' },
    passive: { pos: 'adj.', phonetic: 'ˈpæsɪv', meaning: '被动的（passive voice 被动语态）；消极的' },
    active: { pos: 'adj.', phonetic: 'ˈæktɪv', meaning: '主动的（active voice 主动语态）；积极的，活跃的' },
    auxiliary: { pos: 'adj. / n.', phonetic: 'ɔːɡˈzɪliəri', meaning: '助动词（的）；辅助的' },
    conjunction: { pos: 'n.', phonetic: 'kənˈdʒʌŋkʃn', meaning: '连词；结合，联合' },
    preposition: { pos: 'n.', phonetic: 'ˌprepəˈzɪʃn', meaning: '介词' },
    pronoun: { pos: 'n.', phonetic: 'ˈproʊnaʊn', meaning: '代词' },
    noun: { pos: 'n.', phonetic: 'naʊn', meaning: '名词' },
    adjective: { pos: 'n.', phonetic: 'ˈædʒɪktɪv', meaning: '形容词' },
    adverb: { pos: 'n.', phonetic: 'ˈædvɜːrb', meaning: '副词' },
    determiner: { pos: 'n.', phonetic: 'dɪˈtɜːrmɪnər', meaning: '限定词（冠词、物主代词、指示代词等）' },
    appositive: { pos: 'n. / adj.', phonetic: 'əˈpɒzətɪv', meaning: '同位语（的）' },
    subjunctive: { pos: 'n. / adj.', phonetic: 'səbˈdʒʌŋktɪv', meaning: '虚拟语气（的）' },
    inversion: { pos: 'n.', phonetic: 'ɪnˈvɜːrʒn', meaning: '倒装（句）' },
    ellipsis: { pos: 'n.', phonetic: 'ɪˈlɪpsɪs', meaning: '省略（句）' },
    comparative: { pos: 'adj. / n.', phonetic: 'kəmˈpærətɪv', meaning: '比较级（的）；比较的' },
    superlative: { pos: 'adj. / n.', phonetic: 'suːˈpɜːrlətɪv', meaning: '最高级（的）' },
    transitive: { pos: 'adj.', phonetic: 'ˈtrænzətɪv', meaning: '及物的（及物动词 vt.）' },
    intransitive: { pos: 'adj.', phonetic: 'ɪnˈtrænzətɪv', meaning: '不及物的（不及物动词 vi.）' }
  };

  /* 不规则动词、不规则复数、比较级映射（英美拼写由双向引擎自动处理） */
  var IRREGULAR_MAP = {
    was: ['be', '过去式'], were: ['be', '过去式'], been: ['be', '过去分词'], being: ['be', '现在分词'],
    has: ['have', '三单形式'], had: ['have', '过去式/过去分词'], having: ['have', '现在分词'],
    does: ['do', '三单形式'], did: ['do', '过去式'], done: ['do', '过去分词'], doing: ['do', '现在分词'],
    went: ['go', '过去式'], gone: ['go', '过去分词'],
    came: ['come', '过去式'], became: ['become', '过去式'],
    began: ['begin', '过去式'], begun: ['begin', '过去分词'],
    built: ['build', '过去式/过去分词'],
    bought: ['buy', '过去式/过去分词'],
    brought: ['bring', '过去式/过去分词'],
    caught: ['catch', '过去式/过去分词'],
    taught: ['teach', '过去式/过去分词'],
    thought: ['think', '过去式/过去分词'],
    fought: ['fight', '过去式/过去分词'],
    sought: ['seek', '过去式/过去分词'],
    chose: ['choose', '过去式'], chosen: ['choose', '过去分词'],
    broke: ['break', '过去式'], broken: ['break', '过去分词'],
    spoke: ['speak', '过去式'], spoken: ['speak', '过去分词'],
    stole: ['steal', '过去式'], stolen: ['steal', '过去分词'],
    froze: ['freeze', '过去式'], frozen: ['freeze', '过去分词'],
    woke: ['wake', '过去式'], woken: ['wake', '过去分词'],
    drove: ['drive', '过去式'], driven: ['drive', '过去分词'],
    rode: ['ride', '过去式'], ridden: ['ride', '过去分词'],
    wrote: ['write', '过去式'], written: ['write', '过去分词'],
    gave: ['give', '过去式'], given: ['give', '过去分词'],
    forgave: ['forgive', '过去式'], forgiven: ['forgive', '过去分词'],
    took: ['take', '过去式'], taken: ['take', '过去分词'],
    mistook: ['mistake', '过去式'], mistaken: ['mistake', '过去分词'],
    fell: ['fall', '过去式'], fallen: ['fall', '过去分词'],
    arose: ['arise', '过去式'], arisen: ['arise', '过去分词'],
    risen: ['rise', '过去分词'],
    ate: ['eat', '过去式'], eaten: ['eat', '过去分词'],
    seen: ['see', '过去分词'],
    knew: ['know', '过去式'], known: ['know', '过去分词'],
    grew: ['grow', '过去式'], grown: ['grow', '过去分词'],
    threw: ['throw', '过去式'], thrown: ['throw', '过去分词'],
    flew: ['fly', '过去式'], flown: ['fly', '过去分词'],
    drew: ['draw', '过去式'], drawn: ['draw', '过去分词'],
    blew: ['blow', '过去式'], blown: ['blow', '过去分词'],
    wore: ['wear', '过去式'], worn: ['wear', '过去分词'],
    tore: ['tear', '过去式'], torn: ['tear', '过去分词'],
    born: ['bear', '过去分词'], borne: ['bear', '过去分词'],
    swore: ['swear', '过去式'], sworn: ['swear', '过去分词'],
    shook: ['shake', '过去式'], shaken: ['shake', '过去分词'],
    kept: ['keep', '过去式/过去分词'],
    slept: ['sleep', '过去式/过去分词'], swept: ['sweep', '过去式/过去分词'],
    wept: ['weep', '过去式/过去分词'],
    met: ['meet', '过去式/过去分词'], led: ['lead', '过去式/过去分词'],
    fed: ['feed', '过去式/过去分词'], fled: ['flee', '过去式/过去分词'],
    held: ['hold', '过去式/过去分词'], told: ['tell', '过去式/过去分词'],
    sold: ['sell', '过去式/过去分词'],
    heard: ['hear', '过去式/过去分词'],
    stood: ['stand', '过去式/过去分词'], understood: ['understand', '过去式/过去分词'],
    made: ['make', '过去式/过去分词'], paid: ['pay', '过去式/过去分词'],
    said: ['say', '过去式/过去分词'], laid: ['lay', '过去式/过去分词'],
    lain: ['lie', '过去分词'], sat: ['sit', '过去式/过去分词'],
    won: ['win', '过去式/过去分词'], dug: ['dig', '过去式/过去分词'],
    hung: ['hang', '过去式/过去分词'], stuck: ['stick', '过去式/过去分词'],
    struck: ['strike', '过去式/过去分词'], shone: ['shine', '过去式/过去分词'],
    shot: ['shoot', '过去式/过去分词'], lost: ['lose', '过去式/过去分词'],
    got: ['get', '过去式/过去分词'], gotten: ['get', '过去分词'],
    forgot: ['forget', '过去式'], forgotten: ['forget', '过去分词'],
    sent: ['send', '过去式/过去分词'], spent: ['spend', '过去式/过去分词'],
    lent: ['lend', '过去式/过去分词'],
    meant: ['mean', '过去式/过去分词'], burnt: ['burn', '过去式/过去分词'],
    learnt: ['learn', '过去式/过去分词'], dreamt: ['dream', '过去式/过去分词'],
    dealt: ['deal', '过去式/过去分词'],
    ran: ['run', '过去式'], drank: ['drink', '过去式'], drunk: ['drink', '过去分词'],
    sang: ['sing', '过去式'], sung: ['sing', '过去分词'],
    sank: ['sink', '过去式'], sunk: ['sink', '过去分词'],
    swam: ['swim', '过去式'], swum: ['swim', '过去分词'],
    rang: ['ring', '过去式'], rung: ['ring', '过去分词'],
    hid: ['hide', '过去式'], hidden: ['hide', '过去分词'],
    bitten: ['bite', '过去分词'],
    beat: ['beat', '过去式'], beaten: ['beat', '过去分词'],
    proven: ['prove', '过去分词'], shown: ['show', '过去分词'],
    dying: ['die', '现在分词'], lying: ['lie', '现在分词'], tying: ['tie', '现在分词'],
    better: ['good', '比较级'], best: ['good', '最高级'],
    worse: ['bad', '比较级'], worst: ['bad', '最高级'],
    further: ['far', '比较级'], farthest: ['far', '最高级'], furthest: ['far', '最高级'],
    children: ['child', '复数'], men: ['man', '复数'], women: ['woman', '复数'],
    feet: ['foot', '复数'], teeth: ['tooth', '复数'], mice: ['mouse', '复数'],
    geese: ['goose', '复数'], people: ['person', '复数/泛指人'],
    fishermen: ['fisherman', '复数'], policemen: ['policeman', '复数'],
    gentlemen: ['gentleman', '复数'], freshmen: ['freshman', '复数'],
    aging: ['age', '现在分词'], ageing: ['age', '现在分词']
  };

  /* 常见英美拼写特例双向表 */
  var SPELLING_PAIRS = [
    ['color', 'colour'], ['favor', 'favour'], ['favorite', 'favourite'],
    ['honor', 'honour'], ['neighbor', 'neighbour'], ['behavior', 'behaviour'],
    ['labor', 'labour'], ['humor', 'humour'], ['flavor', 'flavour'],
    ['harbor', 'harbour'], ['center', 'centre'], ['theater', 'theatre'],
    ['meter', 'metre'], ['liter', 'litre'], ['fiber', 'fibre'],
    ['defense', 'defence'], ['license', 'licence'], ['offense', 'offence'],
    ['practice', 'practise'], ['program', 'programme'], ['dialog', 'dialogue'],
    ['catalog', 'catalogue'], ['gray', 'grey'], ['judgment', 'judgement'],
    ['woolen', 'woollen'], ['skeptical', 'sceptical'], ['skillful', 'skilful'],
    ['jewelry', 'jewellery'], ['aging', 'ageing'], ['fulfill', 'fulfil'],
    ['enroll', 'enrol'], ['plow', 'plough'], ['tire', 'tyre']
  ];

  var SPELLING_BI = Object.create(null);
  (function buildSpellingBi() {
    for (var i = 0; i < SPELLING_PAIRS.length; i++) {
      var us = SPELLING_PAIRS[i][0];
      var uk = SPELLING_PAIRS[i][1];
      SPELLING_BI[us] = { key: uk, label: '美式拼写' };
      SPELLING_BI[uk] = { key: us, label: '英式拼写' };
    }
  })();

  var CONTRACTION_BASES = {
    wo: 'will', ca: 'can', sha: 'shall', ain: 'be'
  };

  var HYPHEN_PREFIXES = {
    re: '再/重 re-',
    non: '非 non-',
    anti: '反/抗 anti-',
    co: '共同 co-',
    ex: '前任/外 ex-',
    pre: '前/预 pre-',
    post: '后 post-',
    self: '自我 self-',
    eco: '生态 eco-',
    multi: '多 multi-',
    semi: '半 semi-',
    sub: '次/亚 sub-',
    mid: '中 mid-',
    inter: '相互 inter-',
    over: '过度 over-',
    under: '不足/在……下 under-'
  };

  var localIndex = null;
  var localIndexHas3500 = false;
  var aiCache = null;

  /* ---------------- 重音规范化、词形清洗与词性解析 ---------------- */
  function foldDiacritics(s) {
    return String(s || '')
      .replace(/[\u00e0-\u00e5]/g, 'a').replace(/[\u00c0-\u00c5]/g, 'A')
      .replace(/[\u00e8-\u00eb]/g, 'e').replace(/[\u00c8-\u00cb]/g, 'E')
      .replace(/[\u00ec-\u00ef]/g, 'i').replace(/[\u00cc-\u00cf]/g, 'I')
      .replace(/[\u00f2-\u00f6]/g, 'o').replace(/[\u00d2-\u00d6]/g, 'O')
      .replace(/[\u00f9-\u00fc]/g, 'u').replace(/[\u00d9-\u00dc]/g, 'U')
      .replace(/\u00f1/g, 'n').replace(/\u00d1/g, 'N')
      .replace(/\u00e7/g, 'c').replace(/\u00c7/g, 'C');
  }

  function normalizeWord(raw) {
    var s = foldDiacritics(String(raw || '').trim()).replace(/[\u2018\u2019]/g, "'");
    s = s.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '');
    if (s.length > 1 && s.charAt(s.length - 1) === "'") {
      s = s.slice(0, -1);
    }
    if (!s || !/^[A-Za-z][A-Za-z'-]{0,39}$/.test(s)) return '';
    return s;
  }

  /**
   * 清洗词表释义中的人名/外语译名噪声（兼容英文半角与中文全角括号）、前导孤立句点与域名噪声
   */
  function cleanMeaning(raw) {
    var s = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    /* 1. 源表常见格式瑕疵修正 */
    s = s.replace(/^\.\s+/, '');
    s = s.replace(/\bn\.\s*n(?=[\u4e00-\u9fa5])/g, 'n. ');
    s = s.replace(/[；;]\s*\[互联网\][^；;]*顶级域名/g, '');
    /* 2. 去除英文半角 (Xxx)人名 尾部段 */
    var idx = s.search(/\b(?:n|v|vt|vi|adj|adv|abbr)\.?\s*\([^)]+\)\s*人名/);
    if (idx > 0) {
      s = s.slice(0, idx).trim();
    } else if (idx === 0) {
      return s;
    }
    /* 3. 去除中文全角括号人名尾部（如 `n. （法）埃尔（人名）`、`；琼（人名，来源于…）`） */
    var idxZhPos = s.search(/\b(?:n|v|vt|vi|adj|adv|abbr)\.?\s*（[^）]+）[^；;]*（人名[^）]*）/);
    if (idxZhPos > 0) {
      s = s.slice(0, idxZhPos).trim();
    }
    var idxZhTail = s.search(/[；;]\s*[^；;（）()]{1,16}（人名[^）]*）/);
    if (idxZhTail > 0) {
      s = s.slice(0, idxZhTail).trim();
    }
    s = s.replace(/[；;，,\s]+$/, '');
    return s;
  }

  function splitPosMeaning(pos, meaning) {
    var p = String(pos || '').trim();
    var m = String(meaning || '').trim();
    if (p || !m) return { pos: p, meaning: m };
    var match = /^((?:modal\s+v|aux|adj|adv|prep|conj|pron|art|abbr|num|int|neg|vt|vi|v|n)\.(?:\s*\/\s*(?:aux|adj|adv|prep|conj|pron|art|abbr|num|int|neg|vt|vi|v|n)\.)?)\s+([\s\S]+)$/i.exec(m);
    if (match) {
      return { pos: match[1].trim(), meaning: match[2].trim() };
    }
    return { pos: '', meaning: m };
  }

  function detectEntryPos(entry) {
    var out = { v: false, n: false, adj: false, adv: false, func: false, unknown: false };
    if (!entry) return out;
    var text = (String(entry.pos || '') + ' ' + String(entry.meaning || '')).toLowerCase();
    var matchedAny = false;
    if (/(?:^|[\s/（(])(?:modal\s+v|aux|vt|vi|v)\./.test(text)) { out.v = true; matchedAny = true; }
    if (/(?:^|[\s/（(])n\./.test(text)) { out.n = true; matchedAny = true; }
    if (/(?:^|[\s/（(])adj\./.test(text)) { out.adj = true; matchedAny = true; }
    if (/(?:^|[\s/（(])adv\./.test(text)) { out.adv = true; matchedAny = true; }
    if (/(?:^|[\s/（(])(?:pron|prep|conj|art|int|neg|abbr)\./.test(text)) { out.func = true; matchedAny = true; }
    if (!matchedAny) out.unknown = true;
    return out;
  }

  function acceptsInflectionKind(entry, kind) {
    if (!entry || !kind || kind === 'any') return true;
    var p = detectEntryPos(entry);
    if (kind === 'verb') {
      if (p.v) return true;
      if (p.unknown && entry.source === '700') return true;
      return false;
    }
    if (kind === 'noun') {
      if (p.n) return true;
      if (p.unknown && entry.source === '700') return true;
      return false;
    }
    if (kind === 'noun_or_verb') {
      if (p.n || p.v) return true;
      if (p.unknown && entry.source === '700') return true;
      return false;
    }
    if (kind === 'adj_adv') {
      if (p.adj || p.adv) return true;
      if (p.unknown && entry.source === '700') return true;
      return false;
    }
    if (kind === 'adj') {
      if (p.adj) return true;
      if (p.unknown && entry.source === '700') return true;
      return false;
    }
    return true;
  }

  /* ---------------- 本地词库索引（懒加载） ---------------- */
  function isCapitalizedHeadword(hw) {
    var s = String(hw || '').trim();
    return /^[A-Z][a-z]/.test(s);
  }

  function addIndexEntry(map, key, entry) {
    if (!key || !entry || !entry.meaning) return;
    var existing = map[key];
    if (!existing) {
      map[key] = entry;
      return;
    }
    /* 若已有条目是专名/月份（首字母大写，如 May/March/China）而新条目为小写常用词，以小写词为主并保留专名释义 */
    if (isCapitalizedHeadword(existing.word) && !isCapitalizedHeadword(entry.word)) {
      var mergedMeaning = entry.meaning;
      if (existing.meaning && mergedMeaning.indexOf(existing.meaning) < 0) {
        mergedMeaning += '；(' + existing.word + ') ' + existing.meaning;
      }
      map[key] = {
        word: entry.word,
        lemma: entry.lemma || entry.word,
        phonetic: entry.phonetic || existing.phonetic || '',
        pos: entry.pos || '',
        meaning: mergedMeaning,
        source: entry.source,
        sourceLabel: entry.sourceLabel
      };
      return;
    }
    if (!existing.phonetic && entry.phonetic) {
      existing.phonetic = entry.phonetic;
    }
  }

  function indexWordKeys(map, rawHeadword, entry) {
    var folded = foldDiacritics(String(rawHeadword || '')).replace(/[\u2018\u2019]/g, "'");
    var parts = folded.toLowerCase().split(/[/,;]+/);
    for (var p = 0; p < parts.length; p++) {
      var key = parts[p].trim().replace(/^[^a-z]+|[^a-z'-]+$/g, '');
      if (/^[a-z][a-z'-]*$/.test(key)) {
        addIndexEntry(map, key, entry);
      }
    }
  }

  function buildLocalIndex() {
    var has3500Now = !!(global.WORD_LIST_3500 && Array.isArray(global.WORD_LIST_3500.words) && global.WORD_LIST_3500.words.length);
    if (localIndex && (localIndexHas3500 || !has3500Now)) return localIndex;
    localIndexHas3500 = has3500Now;
    var map = Object.create(null);

    /* 1. 高考 3500 核心词库 */
    var list3500 = (global.WORD_LIST_3500 && Array.isArray(global.WORD_LIST_3500.words))
      ? global.WORD_LIST_3500.words : [];
    for (var i = 0; i < list3500.length; i++) {
      var w = list3500[i];
      if (!w || !w.headword) continue;
      var meaning = cleanMeaning(w.meaning);
      if (!meaning) continue;
      var hw = String(w.headword).trim();
      var phonetic = String(w.phonetic_us || w.phonetic_uk || '').trim().replace(/^\/+|\/+$/g, '');
      indexWordKeys(map, hw, {
        word: hw,
        lemma: hw,
        phonetic: phonetic,
        pos: '',
        meaning: meaning,
        source: '3500',
        sourceLabel: '高考3500 · 离线秒查'
      });
    }

    /* 2. 700 基础词表 */
    var list700 = (global.WORD_LIST && Array.isArray(global.WORD_LIST.words))
      ? global.WORD_LIST.words : [];
    for (var j = 0; j < list700.length; j++) {
      var w7 = list700[j];
      if (!w7 || !w7.headword) continue;
      var m7 = cleanMeaning(w7.meaning);
      if (!m7) continue;
      var hw7 = String(w7.headword).trim();
      indexWordKeys(map, hw7, {
        word: hw7,
        lemma: hw7,
        phonetic: '',
        pos: '',
        meaning: m7,
        source: '700',
        sourceLabel: '基础词表 · 离线秒查'
      });
    }

    /* 3. 补充高频词、语法术语与精校纠偏 */
    var extraKeys = Object.keys(EXTRA_CORE_WORDS);
    for (var k = 0; k < extraKeys.length; k++) {
      var ek = extraKeys[k];
      var ew = EXTRA_CORE_WORDS[ek];
      var extraEntry = {
        word: ek,
        lemma: ew.lemma || ek,
        phonetic: ew.phonetic || '',
        pos: ew.pos || '',
        meaning: ew.meaning,
        source: 'core',
        sourceLabel: '离线词典 · 秒查'
      };
      if (ew.override) map[ek] = extraEntry;
      else addIndexEntry(map, ek, extraEntry);
    }

    localIndex = map;
    return localIndex;
  }

  /* ---------------- 本机 AI 词典缓存（localStorage） ---------------- */
  function loadAiCache() {
    if (aiCache) return aiCache;
    aiCache = Object.create(null);
    try {
      var raw = global.localStorage && global.localStorage.getItem(CACHE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          Object.keys(parsed).forEach(function (k) {
            if (parsed[k] && typeof parsed[k] === 'object' && parsed[k].meaning) {
              aiCache[k] = parsed[k];
            }
          });
        }
      }
    } catch (e) { /* ignore storage errors */ }
    return aiCache;
  }

  function saveAiCacheEntry(lowerKey, data) {
    if (!lowerKey || !data || !data.meaning) return;
    var cache = loadAiCache();
    var entry = {
      word: data.word || lowerKey,
      lemma: data.lemma || lowerKey,
      phonetic: data.phonetic || '',
      pos: data.pos || '',
      meaning: data.meaning,
      family: data.family || '',
      cachedAt: Date.now()
    };
    cache[lowerKey] = entry;
    /* 若 AI 返回了有效原型且与当前查询词不同，一并写入原型缓存，提升同族词命中率 */
    var lemmaKey = normalizeWord(entry.lemma).toLowerCase();
    if (lemmaKey && lemmaKey !== lowerKey && !cache[lemmaKey]) {
      cache[lemmaKey] = {
        word: entry.lemma,
        lemma: entry.lemma,
        phonetic: entry.phonetic,
        pos: entry.pos,
        meaning: entry.meaning,
        family: entry.family,
        cachedAt: entry.cachedAt
      };
    }
    var keys = Object.keys(cache);
    if (keys.length > CACHE_LIMIT) {
      keys.sort(function (a, b) { return (cache[a].cachedAt || 0) - (cache[b].cachedAt || 0); });
      var removeCount = keys.length - CACHE_LIMIT;
      for (var i = 0; i < removeCount; i++) {
        delete cache[keys[i]];
      }
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      }
    } catch (e) { /* ignore quota errors */ }
  }

  /* ---------------- 双向英美拼写与精确词形还原 ---------------- */
  function isShortCvcStem(stem) {
    if (!stem || stem.length < 2 || stem.length > 5) return false;
    if (/(?:[aeiou]{2}|[bcdfghjklmnpqrstvwxyz]{2}|[wxy])$/.test(stem)) return false;
    return /[aeiou][bcdfghjklmnpqrstvz]$/.test(stem);
  }

  function generateSpellingVariants(lower) {
    var out = [];
    var seen = Object.create(null);
    function add(key, label) {
      if (!key || key === lower || seen[key]) return;
      seen[key] = 1;
      out.push({ key: key, label: label });
    }
    if (SPELLING_BI[lower]) {
      add(SPELLING_BI[lower].key, SPELLING_BI[lower].label);
    }
    /* 后缀锚定双向 -ize/-ise 与 -yze/-yse（避免破坏 citizen/horizon 等词中 iz） */
    if (/iz(?:e|es|ed|ing)$/.test(lower)) add(lower.replace(/iz(e|es|ed|ing)$/, 'is$1'), '美式拼写');
    if (/is(?:e|es|ed|ing)$/.test(lower)) add(lower.replace(/is(e|es|ed|ing)$/, 'iz$1'), '英式拼写');
    if (/yz(?:e|es|ed|ing)$/.test(lower)) add(lower.replace(/yz(e|es|ed|ing)$/, 'ys$1'), '美式拼写');
    if (/ys(?:e|es|ed|ing)$/.test(lower)) add(lower.replace(/ys(e|es|ed|ing)$/, 'yz$1'), '英式拼写');
    /* -our <-> -or（含复数、过去式、-ite） */
    if (/our(?:s|ed|ing|ite|able)?$/.test(lower) && lower.length > 4) {
      add(lower.replace(/our(s|ed|ing|ite|able)?$/, 'or$1'), '英式拼写');
    }
    if (/(?:col|fav|hon|neighb|behav|lab|hum|flav|harb)or(?:s|ed|ing|ite|able)?$/.test(lower)) {
      add(lower.replace(/or(s|ed|ing|ite|able)?$/, 'our$1'), '美式拼写');
    }
    /* -re <-> -er（centre/metre/litre/theatre/fibre） */
    if (/^(?:cent|met|lit|theat|fib)er(s|ed|ing)?$/.test(lower)) {
      add(lower.replace(/er(s|ed|ing)?$/, 're$1'), '美式拼写');
    }
    if (/^(?:cent|met|lit|theat|fib)re(s)?$/.test(lower)) {
      add(lower.replace(/re(s)?$/, 'er$1'), '英式拼写');
    }
    /* -ence <-> -ense / -ogue <-> -og / -practise <-> -practice */
    if (/^(?:def|lic|off)ense(s)?$/.test(lower)) add(lower.replace(/ense(s)?$/, 'ence$1'), '美式拼写');
    if (/^(?:def|lic|off)ence(s)?$/.test(lower)) add(lower.replace(/ence(s)?$/, 'ense$1'), '英式拼写');
    if (/^practis(e|es|ed|ing)$/.test(lower)) add(lower.replace(/^practis/, 'practic'), '英式拼写');
    if (/^practic(e|es|ed|ing)$/.test(lower)) add(lower.replace(/^practic/, 'practis'), '美式拼写');
    if (/(?:dial|catal)og(s)?$/.test(lower)) add(lower.replace(/og(s)?$/, 'ogue$1'), '美式拼写');
    if (/(?:dial|catal)ogue(s)?$/.test(lower)) add(lower.replace(/ogue(s)?$/, 'og$1'), '英式拼写');
    /* 英式双写 l <-> 美式单写 l（travelling/traveling, cancelled/canceled） */
    if (/ll(?:ed|ing|er)$/.test(lower) && lower.length > 6) {
      add(lower.replace(/ll(ed|ing|er)$/, 'l$1'), '英式拼写');
    }
    return out;
  }

  function generateInflectionCandidates(lower) {
    var out = [];
    var seen = Object.create(null);
    function push(cand, label, kind) {
      if (!cand || cand === lower) return;
      var k = kind || 'any';
      var sig = cand + '|' + k;
      if (seen[sig]) return;
      seen[sig] = 1;
      out.push({ key: cand, label: label, kind: k });
    }

    if (IRREGULAR_MAP[lower]) {
      push(IRREGULAR_MAP[lower][0], IRREGULAR_MAP[lower][1], 'any');
    }

    /* 双向英美拼写直接变体 */
    var spellDirect = generateSpellingVariants(lower);
    for (var sd = 0; sd < spellDirect.length; sd++) {
      push(spellDirect[sd].key, spellDirect[sd].label, 'any');
    }

    /* 缩写与所有格 */
    var contr = [
      ["n't", '否定缩写'], ["'re", '缩写'], ["'ve", '缩写'],
      ["'ll", '缩写'], ["'d", '缩写'], ["'m", '缩写'], ["'s", '缩写/所有格']
    ];
    for (var c = 0; c < contr.length; c++) {
      var suf = contr[c][0];
      if (lower.length > suf.length + 1 && lower.slice(-suf.length) === suf) {
        var base = lower.slice(0, -suf.length);
        var mapped = CONTRACTION_BASES[base] || base;
        push(mapped, contr[c][1], 'any');
        if (IRREGULAR_MAP[mapped]) push(IRREGULAR_MAP[mapped][0], contr[c][1], 'any');
      }
    }

    /* 规则屈折变化（遵守英语正字法与词性守卫） */
    function pushRegular(x, tagPrefix) {
      var pre = tagPrefix ? tagPrefix + ' · ' : '';

      if (x.length > 4 && x.slice(-3) === 'ies') {
        push(x.slice(0, -3) + 'y', pre + '复数/三单', 'noun_or_verb');
      }
      if (x.length > 4 && x.slice(-3) === 'ves') {
        /* 先试保留 -ve（saves->save, believes->believe），再试 -f/-fe（wolves->wolf, knives->knife） */
        push(x.slice(0, -1), pre + '复数/三单', 'noun_or_verb');
        push(x.slice(0, -3) + 'f', pre + '复数', 'noun');
        push(x.slice(0, -3) + 'fe', pre + '复数', 'noun');
      }
      if (x.length > 3 && x.slice(-2) === 'es') {
        var stemMinus1 = x.slice(0, -1);
        var stemMinus2 = x.slice(0, -2);
        /* 仅当词干以 s/x/z/ch/sh/o 结尾时才存在加 -es 规则；其余全部只去 -s 保留词尾 -e */
        push(stemMinus1, pre + '复数/三单', 'noun_or_verb');
        if (/(?:s|x|z|ch|sh|o)$/.test(stemMinus2)) {
          push(stemMinus2, pre + '复数/三单', 'noun_or_verb');
        }
      }
      if (x.length > 2 && x.charAt(x.length - 1) === 's' && x.slice(-2) !== 'ss') {
        push(x.slice(0, -1), pre + '复数/三单', 'noun_or_verb');
      }
      if (x.length > 4 && x.slice(-3) === 'ied') {
        push(x.slice(0, -3) + 'y', pre + '过去式/过去分词', 'verb');
      }
      if (x.length > 3 && x.slice(-2) === 'ed') {
        var bEd = x.slice(0, -2);
        if (bEd.length >= 3 && bEd.charAt(bEd.length - 1) === bEd.charAt(bEd.length - 2)) {
          push(bEd.slice(0, -1), pre + '过去式/过去分词', 'verb');
          push(bEd, pre + '过去式/过去分词', 'verb');
        } else if (isShortCvcStem(bEd)) {
          /* 单辅音短闭音节（如 cared/hated/noted/rated/stared/scared/taped）必须先试加 -e */
          push(bEd + 'e', pre + '过去式/过去分词', 'verb');
          push(bEd, pre + '过去式/过去分词', 'verb');
        } else {
          push(bEd + 'e', pre + '过去式/过去分词', 'verb');
          push(bEd, pre + '过去式/过去分词', 'verb');
        }
      }
      if (x.length > 4 && x.slice(-3) === 'ing') {
        var bIng = x.slice(0, -3);
        if (bIng.length >= 2 && bIng.charAt(bIng.length - 1) === 'y') {
          push(bIng.slice(0, -1) + 'ie', pre + '现在分词/动名词', 'verb');
        }
        if (bIng.length >= 3 && bIng.charAt(bIng.length - 1) === bIng.charAt(bIng.length - 2)) {
          push(bIng.slice(0, -1), pre + '现在分词/动名词', 'verb');
          push(bIng, pre + '现在分词/动名词', 'verb');
        } else if (isShortCvcStem(bIng)) {
          push(bIng + 'e', pre + '现在分词/动名词', 'verb');
          push(bIng, pre + '现在分词/动名词', 'verb');
        } else {
          push(bIng + 'e', pre + '现在分词/动名词', 'verb');
          push(bIng, pre + '现在分词/动名词', 'verb');
        }
      }
      if (x.length > 4 && x.slice(-3) === 'ier') {
        push(x.slice(0, -3) + 'y', pre + '比较级', 'adj_adv');
      }
      if (x.length > 5 && x.slice(-4) === 'iest') {
        push(x.slice(0, -4) + 'y', pre + '最高级', 'adj_adv');
      }
      if (x.length > 3 && x.slice(-2) === 'er') {
        var bEr = x.slice(0, -2);
        if (bEr.length >= 3 && bEr.charAt(bEr.length - 1) === bEr.charAt(bEr.length - 2)) {
          push(bEr.slice(0, -1), pre + '比较级', 'adj_adv');
          push(bEr, pre + '比较级', 'adj_adv');
        } else if (isShortCvcStem(bEr)) {
          /* 单辅音闭音节（如 pet/big/hot）比较级须双写辅音，单写只能先试加 -e（如 later/safer/wider），不误命 pet */
          push(bEr + 'e', pre + '比较级', 'adj_adv');
        } else {
          push(bEr + 'e', pre + '比较级', 'adj_adv');
          push(bEr, pre + '比较级', 'adj_adv');
        }
      }
      if (x.length > 4 && x.slice(-3) === 'est') {
        var bEst = x.slice(0, -3);
        if (bEst.length >= 3 && bEst.charAt(bEst.length - 1) === bEst.charAt(bEst.length - 2)) {
          push(bEst.slice(0, -1), pre + '最高级', 'adj_adv');
          push(bEst, pre + '最高级', 'adj_adv');
        } else if (isShortCvcStem(bEst)) {
          push(bEst + 'e', pre + '最高级', 'adj_adv');
        } else {
          push(bEst + 'e', pre + '最高级', 'adj_adv');
          push(bEst, pre + '最高级', 'adj_adv');
        }
      }
      if (x.length > 4 && x.slice(-3) === 'ily') {
        push(x.slice(0, -3) + 'y', pre + '副词形式', 'adj');
      }
      if (x.length > 6 && x.slice(-6) === 'ically') {
        push(x.slice(0, -4), pre + '副词形式', 'adj');
        push(x.slice(0, -2), pre + '副词形式', 'adj');
      }
      if (x.length > 5 && x.slice(-4) === 'ally') {
        push(x.slice(0, -4) + 'al', pre + '副词形式', 'adj');
        push(x.slice(0, -2), pre + '副词形式', 'adj');
      }
      if (x.length > 3 && x.slice(-2) === 'ly') {
        if (x.slice(-3) === 'lly') {
          push(x.slice(0, -1), pre + '副词形式', 'adj');
        }
        if (x.slice(-3) === 'bly') {
          push(x.slice(0, -2) + 'le', pre + '副词形式', 'adj');
        }
        push(x.slice(0, -2), pre + '副词形式', 'adj');
        push(x.slice(0, -2) + 'e', pre + '副词形式', 'adj');
      }
    }

    pushRegular(lower, '');
    for (var sv = 0; sv < spellDirect.length; sv++) {
      pushRegular(spellDirect[sv].key, spellDirect[sv].label);
    }
    return out;
  }

  /* 离线未命中时的安全词根线索（已移除误导性暴力双词拼接，仅保留可靠前后缀） */
  function shortSense(meaning) {
    var s = String(meaning || '').trim();
    return s.length > 18 ? s.slice(0, 18) + '…' : s;
  }

  function buildMorphClue(lower, idx) {
    if (!lower || lower.indexOf('-') >= 0 || lower.indexOf("'") >= 0) return '';
    var prefixes = [
      ['un', '否定前缀 un-'], ['dis', '否定/相反 dis-'], ['non', '非 non-'],
      ['re', '再/重 re-'], ['pre', '前/预 pre-'], ['mis', '误 mis-'],
      ['over', '过度 over-'], ['under', '不足/在……下 under-'], ['inter', '相互 inter-']
    ];
    for (var i = 0; i < prefixes.length; i++) {
      var p = prefixes[i][0];
      if (lower.length >= p.length + 4 && lower.indexOf(p) === 0) {
        var rest = lower.slice(p.length);
        var hit = idx[rest];
        if (!hit) {
          var cands = generateInflectionCandidates(rest);
          for (var c = 0; c < cands.length; c++) {
            var candEntry = idx[cands[c].key];
            if (candEntry && acceptsInflectionKind(candEntry, cands[c].kind)) {
              hit = candEntry;
              break;
            }
          }
        }
        if (hit && !detectEntryPos(hit).func) {
          return prefixes[i][1] + ' + ' + hit.word + '（' + shortSense(hit.meaning) + '）';
        }
      }
    }
    var suffixes = [
      ['ful', '形容词后缀 -ful'], ['less', '否定后缀 -less'],
      ['ness', '名词后缀 -ness'], ['ment', '名词后缀 -ment'],
      ['able', '形容词后缀 -able'], ['ible', '形容词后缀 -ible'],
      ['ist', '表示人 -ist']
    ];
    for (var j = 0; j < suffixes.length; j++) {
      var s = suffixes[j][0];
      if (lower.length >= s.length + 3 && lower.slice(-s.length) === s) {
        var stem = lower.slice(0, -s.length);
        var dedupStem = (stem.length >= 4 && stem.charAt(stem.length - 1) === stem.charAt(stem.length - 2))
          ? stem.slice(0, -1) : '';
        var h2 = idx[stem] || idx[stem + 'e'] ||
          (dedupStem ? idx[dedupStem] : null) ||
          (stem.charAt(stem.length - 1) === 'i' ? idx[stem.slice(0, -1) + 'y'] : null);
        if (h2 && stem.length >= 3 && !detectEntryPos(h2).func) {
          return h2.word + '（' + shortSense(h2.meaning) + '）+ ' + suffixes[j][1];
        }
      }
    }
    return '';
  }

  function lookupLocal(rawWord) {
    var word = normalizeWord(rawWord);
    if (!word) return { hit: false, invalid: true, word: String(rawWord || '').trim() };
    var lower = word.toLowerCase();
    var idx = buildLocalIndex();

    /* 1. 本地词库直接命中 */
    if (idx[lower]) {
      return {
        hit: true,
        word: word,
        entry: idx[lower],
        lemma: idx[lower].lemma || idx[lower].word,
        formLabel: '',
        source: idx[lower].source,
        sourceLabel: idx[lower].sourceLabel
      };
    }

    /* 2. 本地词库精确屈折/英美拼写还原（优先于可能陈旧的 AI 缓存） */
    var cands = generateInflectionCandidates(lower);
    for (var i = 0; i < cands.length; i++) {
      var ck = cands[i].key;
      var entry = idx[ck];
      if (entry && acceptsInflectionKind(entry, cands[i].kind)) {
        return {
          hit: true,
          word: word,
          entry: entry,
          lemma: entry.lemma || entry.word,
          formLabel: cands[i].label,
          source: entry.source,
          sourceLabel: entry.sourceLabel
        };
      }
    }

    /* 3. 连字符复合词与常见前缀词拆分（支持 2-5 段，含 re-/non-/anti-/co- 等前缀） */
    if (lower.indexOf('-') > 0) {
      var parts = lower.split('-').filter(Boolean);
      if (parts.length >= 2 && parts.length <= 5) {
        var resolved = [];
        var allOk = true;
        for (var p = 0; p < parts.length; p++) {
          if (p === 0 && HYPHEN_PREFIXES[parts[p]]) {
            resolved.push(HYPHEN_PREFIXES[parts[p]]);
            continue;
          }
          var sub = lookupLocal(parts[p]);
          if (sub && sub.hit && sub.entry) {
            resolved.push(parts[p] + '：' + shortSense(sub.entry.meaning));
          } else {
            allOk = false;
            break;
          }
        }
        if (allOk) {
          return {
            hit: true,
            word: word,
            entry: {
              word: word,
              lemma: word,
              phonetic: '',
              pos: '',
              meaning: resolved.join(' ＋ '),
              family: ''
            },
            lemma: word,
            formLabel: '连字符复合词拆分',
            source: 'compound',
            sourceLabel: '离线拆分 · 秒查'
          };
        }
      }
    }

    /* 4. 本机 AI 速查持久化缓存（先直命再形态还原） */
    var cache = loadAiCache();
    if (cache[lower]) {
      return {
        hit: true,
        word: word,
        entry: cache[lower],
        lemma: cache[lower].lemma || cache[lower].word,
        formLabel: cache[lower].lemma && cache[lower].lemma.toLowerCase() !== lower ? 'AI 识别原型' : '',
        source: 'ai-cache',
        sourceLabel: 'AI 速查 · 本地已缓存'
      };
    }
    for (var j = 0; j < cands.length; j++) {
      var cKey = cands[j].key;
      if (cache[cKey] && acceptsInflectionKind(cache[cKey], cands[j].kind)) {
        return {
          hit: true,
          word: word,
          entry: cache[cKey],
          lemma: cache[cKey].lemma || cache[cKey].word,
          formLabel: cands[j].label,
          source: 'ai-cache',
          sourceLabel: 'AI 速查 · 本地已缓存'
        };
      }
    }

    return {
      hit: false,
      word: word,
      lower: lower,
      clue: buildMorphClue(lower, idx)
    };
  }

  global.WordLookupDict = {
    normalizeWord: normalizeWord,
    cleanMeaning: cleanMeaning,
    splitPosMeaning: splitPosMeaning,
    lookupLocal: lookupLocal,
    saveAiCacheEntry: saveAiCacheEntry,
    buildLocalIndex: buildLocalIndex,
    generateInflectionCandidates: generateInflectionCandidates
  };
})(window);
