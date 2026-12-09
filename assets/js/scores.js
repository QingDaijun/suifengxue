/* 江西省普通高校专升本 · 官方分数线数据
 * 数据来源：江西省教育考试院 jxeea.cn 历年官方公告原文 + 各院校招生网官方公示
 * 核对时间：2026-12-07
 */

window.SCORES = (function () {

  /* ---------- 省控线：逐年 9 大类，来源 jxeea.cn 官方公告 ---------- */
  const CATEGORIES = [
    { id: 'wenshi', name: '文史哲类', full: '哲学、文学、历史学、新闻传播大类' },
    { id: 'jingji', name: '经济类', full: '经济学、财经商贸大类' },
    { id: 'faxue', name: '法学类', full: '法学、公安与司法大类' },
    { id: 'jiaoyu', name: '教育类', full: '教育学、教育与体育大类' },
    { id: 'gongli', name: '理工类', full: '理学、工学、电子与信息大类等 ← 软件技术专业属此类' },
    { id: 'nongyi', name: '农医药类', full: '农学、医学（仅药学、中药学类）' },
    { id: 'yixue', name: '医学类', full: '医学（除药学、中药学类）' },
    { id: 'guanli', name: '管理类', full: '管理学、财经商贸、旅游、公共管理与服务' },
    { id: 'yishu', name: '艺术类', full: '艺术学、文化艺术大类' }
  ];

  const LINES = [
    {
      year: 2026, cat: 'gongli', score: 214, total: 450, publish: '2026-04-18',
      url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html',
      note: '全省最低控制分数线，9 大类划定'
    },
    {
      year: 2026, cat: 'wenshi', score: 325, total: 450, publish: '2026-04-18',
      url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html'
    },
    {
      year: 2026, cat: 'jingji', score: 214, total: 450, publish: '2026-04-18',
      url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html'
    },
    { year: 2026, cat: 'faxue', score: 279, total: 450, publish: '2026-04-18', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html' },
    { year: 2026, cat: 'jiaoyu', score: 291, total: 450, publish: '2026-04-18', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html' },
    { year: 2026, cat: 'nongyi', score: 328, total: 450, publish: '2026-04-18', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html' },
    { year: 2026, cat: 'yixue', score: 332, total: 450, publish: '2026-04-18', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html' },
    { year: 2026, cat: 'guanli', score: 283, total: 450, publish: '2026-04-18', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html' },
    { year: 2026, cat: 'yishu', score: 236, total: 450, publish: '2026-04-18', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2046062825781657600.html' },

    {
      year: 2025, cat: 'gongli', score: 223, total: 450, publish: '2025-04-17',
      url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html'
    },
    { year: 2025, cat: 'wenshi', score: 302, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'jingji', score: 180, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'faxue', score: 262, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'jiaoyu', score: 289, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'nongyi', score: 293, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'yixue', score: 330, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'guanli', score: 267, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },
    { year: 2025, cat: 'yishu', score: 233, total: 450, publish: '2025-04-17', url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1912807952090058752.html' },

    {
      year: 2024, cat: 'gongli', score: 212, total: 450, publish: '2024-05-10',
      url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html'
    },
    { year: 2024, cat: 'wenshi', score: 299, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'jingji', score: 277, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'faxue', score: 247, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'jiaoyu', score: 303, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'nongyi', score: 234, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'yixue', score: 276, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'guanli', score: 263, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },
    { year: 2024, cat: 'yishu', score: 245, total: 450, publish: '2024-05-10', url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856085949832171520.html' },

    {
      year: 2023, cat: 'gongli', score: 235, total: 450, publish: '2023-05-20',
      url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html'
    },
    { year: 2023, cat: 'wenshi', score: 264, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'jingji', score: 200, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'faxue', score: 236, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'jiaoyu', score: 292, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'nongyi', score: 247, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'yixue', score: 285, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'guanli', score: 253, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },
    { year: 2023, cat: 'yishu', score: 239, total: 450, publish: '2023-05-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856061906731077632.html' },

    {
      year: 2022, cat: 'gongli', score: 195, total: 450, publish: '2022-07-20',
      url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html',
      note: '首次 9 大类全省统一命题，450 分制由此确立'
    },
    { year: 2022, cat: 'wenshi', score: 320, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'jingji', score: 199, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'faxue', score: 218, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'jiaoyu', score: 278, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'nongyi', score: 241, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'yixue', score: 320, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'guanli', score: 246, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' },
    { year: 2022, cat: 'yishu', score: 203, total: 450, publish: '2022-07-20', url: 'http://www.jxeea.cn/jxsjyksy/lq22/content/content_1856002879925981184.html' }
  ];

  /* ---------- 2020 / 2021：特殊口径，仅单科线 ---------- */
  const EARLY = [
    {
      year: 2021, type: 'subject', subject: '公共基础科目', score: 85,
      extra: '专项计划和"未来工匠培育计划"由各招生院校自主划定，但不得低于 60 分',
      publish: '2021-06-15',
      url: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1855958314305130496.html',
      note: '当年为"公共基础课全省统一命题 + 专业课各校自命题"模式，不划大类总分线，只卡公共基础科目单科线'
    },
    {
      year: 2020, type: 'subject', subject: '英语科目', score: 40, subjectNote: '普通文理类',
      extra: '外语类 60 分；艺术体育类 30 分。专项计划类不单独划线，由各招生院校自主划定',
      publish: '2020-07-17',
      url: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_1856038482734419968.html',
      note: '仅按外语类/文理类/艺术体育类划英语单科线，不划总分线'
    }
  ];

  /* ---------- 考试科目结构（按年份，官网原文） ---------- */
  const EXAM_STRUCTURE = [
    {
      year: 2026,
      publicCourse: '政治 + 英语 + 信息技术（合卷）',
      publicScore: 300,
      publicTime: '150 分钟',
      majorCourse: '高等数学及其应用',
      majorScore: 150,
      majorTime: '120 分钟',
      total: 450,
      examDate: '2026-03-29',
      note: '全省统一命题、统一考试、统一评卷。9 个招考类别选 1 个。',
      source: 'http://www.jxeea.cn/jxsjyksy/tzgg14/content/content_2017128634308890624.html'
    },
    {
      year: 2025,
      publicCourse: '政治 + 英语 + 信息技术（合卷）',
      publicScore: 300, publicTime: '150 分钟',
      majorCourse: '高等数学及其应用',
      majorScore: 150, majorTime: '120 分钟',
      total: 450,
      note: '结构与 2026 年一致',
      source: 'http://www.jxeea.cn/jxsjyksy/tzgg14/'
    },
    {
      year: 2024,
      publicCourse: '政治 + 英语 + 信息技术（合卷）',
      publicScore: 300, publicTime: '150 分钟',
      majorCourse: '高等数学及其应用',
      majorScore: 150, majorTime: '120 分钟',
      total: 450,
      examDate: '2024-04-20',
      note: '《江西省2024年普通高等学校专升本考试招生实施方案》',
      source: 'https://jyt.jiangxi.gov.cn/jxjyw/zcwj978/content/content_1853780738010968064.html'
    },
    {
      year: 2023,
      publicCourse: '政治 + 英语 + 信息技术（合卷）',
      publicScore: 300, publicTime: '150 分钟',
      majorCourse: '高等数学及其应用',
      majorScore: 150, majorTime: '120 分钟',
      total: 450,
      examDate: '2023-04-22',
      note: '结构与 2024 年一致',
      source: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1856046839880945664.html'
    },
    {
      year: 2022,
      publicCourse: '政治 + 英语 + 信息技术（合卷）',
      publicScore: 300, publicTime: '150 分钟',
      majorCourse: '高等数学及其应用',
      majorScore: 150, majorTime: '120 分钟',
      total: 450,
      note: '转折年：全部科目改为全省统一命题、专业基础课改为按 9 大类统一设 1 门科目',
      source: 'http://www.jxeea.cn/jxsjyksy/ks40/content/content_1855996970201976832.html'
    },
    {
      year: 2021,
      publicCourse: '英语 + 计算机（公共基础课，全省统一命题）',
      publicScore: null, publicTime: null,
      majorCourse: '专业课程科目，由各招生高校命题考试',
      majorScore: null, majorTime: null,
      total: null,
      note: '专业课由各校自命题，学校之间难度不可比。跨年比分数须谨慎。',
      source: 'http://www.jxeea.cn/jxsjyksy/gsgg91/content/content_1855958314305130496.html'
    }
  ];

  /* ---------- 理工类专业课（高等数学）考试大纲范围 ---------- */
  const MATH_SCOPE = [
    { h: '一、函数、极限和连续', items: ['函数概念、性质、定义域与复合运算', '极限四则运算法则与两个重要极限', '无穷小量与无穷大量的性质、比较、等价无穷小代换', '连续性与间断点类型', '闭区间上连续函数的零点和介值定理'] },
    { h: '二、一元函数微分学及其应用', items: ['导数定义与几何意义、可导与连续的关系', '基本公式、四则运算法则、复合函数求导', '隐函数求导、对数求导、参数方程求导', '高阶导数、函数微分与微分四则运算', '罗尔定理、拉格朗日中值定理', '洛必达法则求极限', '单调性、极值与最值、凹凸性与拐点', '切线方程与法线方程'] },
    { h: '三、一元函数积分学及其应用', items: ['原函数与不定积分、基本积分公式', '第一换元法、第二换元法、分部积分法', '定积分概念、几何意义、基本性质', '变上限积分函数及其求导', '牛顿-莱布尼茨公式', '定积分换元与分部积分', '直角坐标系下平面图形面积、旋转体体积'] },
    { h: '四、常微分方程', items: ['一阶可分离变量微分方程', '一阶齐次微分方程', '一阶线性微分方程', '二阶常系数齐次线性微分方程'] },
    { h: '五、多元函数微分学及其应用', items: ['多元函数概念、二元函数几何意义、定义域求法', '偏导数与全微分、多元复合函数求导、隐函数求导', '二元函数极值', '拉格朗日乘数法求实际问题最值'] },
    { h: '六、二重积分及其应用', items: ['二重积分的概念、性质、几何意义', '直角坐标系与极坐标系下的计算', '交换二次积分次序'] }
  ];

  const MATH_EXAM = {
    form: '闭卷笔试，满分 150 分，考试时间 120 分钟',
    types: '单项选择题、填空题、计算题、解答题、应用题',
    books: ['凌巍炜、谢良金《高等数学（基础模块）》', '侯风波《高等数学》', '《高等数学及其应用》（江西省专升本考试指定教材）'],
    note: '难度定位为高职高专高等数学水平，不涉及数学分析、线性代数、概率论。'
  };

  /* ---------- 公共基础课三科范围 ---------- */
  const PUBLIC_SCOPE = {
    zhengzhi: {
      name: '政治（约 100 分）',
      modules: ['马克思主义基本原理（唯物论、辩证法、认识论、历史唯物主义、政治经济学）', '毛泽东思想和中国特色社会主义理论体系概论', '新时代中国特色社会主义思想概论', '思想道德与法治', '形势与政策（考试前 12 个月重大事件）'],
      types: '单项选择题、多项选择题、简答题、材料分析题'
    },
    yingyu: {
      name: '英语（约 100 分）',
      modules: ['词汇与语法（约 3000 常用词，时态、语态、从句、非谓语）', '阅读理解（3-4 篇，主旨、细节、推理、词义）', '完形填空（1 篇）', '翻译（英译汉为主）', '写作（应用文为主，约 120 词）'],
      types: '词汇与结构、阅读理解、完形填空、段落翻译、书面表达'
    },
    xinxi: {
      name: '信息技术（约 100 分）',
      modules: ['计算机基础知识（组成、数制转换、数据表示与存储）', 'Windows 操作系统与文件管理', 'WPS/Office 办公软件（Word、Excel、PowerPoint）', '计算机网络基础（IP 地址、域名、Internet 应用）', '多媒体技术基础', '信息安全（病毒防治、防火墙、密码技术）', '新一代信息技术（云计算、大数据、物联网、区块链、人工智能三要素与机器学习）'],
      types: '选择题、判断题、填空题、简答题、操作题、综合应用题'
    }
  };

  /* ---------- 各院校官方公布的录取分（2026 年，仅含官网已公示者） ---------- */
  const SCHOOL_SCORES = [
    {
      school: '南昌航空大学', type: '公办', kind: '联合培养（普通计划）', publish: '2026 年官网公示',
      rows: [
        { major: '计算机科学与技术', cat: '理工类', line: 214, score: 408, sub: 141, extra: '江西交通职业技术学院联培' },
        { major: '自动化', cat: '理工类', line: 214, score: 405, sub: 145, extra: '江西交通职业技术学院联培' },
        { major: '机械设计制造及其自动化', cat: '理工类', line: 214, score: 401, sub: 150, extra: '江西交通职业技术学院联培' },
        { major: '机械设计制造及其自动化', cat: '理工类', line: 214, score: 396, sub: 146, extra: '江西制造职业技术学院联培' },
        { major: '智能制造工程', cat: '理工类', line: 214, score: 395, sub: 145, extra: '江西制造职业技术学院联培' },
        { major: '网络工程', cat: '理工类', line: 214, score: 395, sub: 145, extra: '上饶职业技术学院联培' },
        { major: '交通工程', cat: '理工类', line: 214, score: 393, sub: 145, extra: '江西交通职业技术学院联培' },
        { major: '工商管理', cat: '管理类', line: 283, score: 386, sub: 141, extra: '江西青年职业学院联培' },
        { major: '电子商务', cat: '管理类', line: 283, score: 375, sub: 135, extra: '江西青年职业学院联培' },
        { major: '航空服务艺术与管理', cat: '艺术类', line: 236, score: 340, sub: 116, extra: '江西青年职业学院联培' }
      ],
      note: '南航 2026 年全部为联合培养计划。计分含专业课单科下限，408.141 表示总分 408、专业课 141。'
    },
    {
      school: '南昌理工学院', type: '民办', kind: '普通批次', publish: '2026-10-29 补发',
      rows: [
        { major: '电气工程及其自动化', cat: '理工类', line: 214, score: 315, count: 150 },
        { major: '新能源汽车工程', cat: '理工类', line: 214, score: 302, count: 35 },
        { major: '电子信息工程', cat: '理工类', line: 214, score: 281, count: 129 },
        { major: '机械设计制造及其自动化', cat: '理工类', line: 214, score: 279, count: 95, extra: '共青城联培' },
        { major: '土木工程', cat: '理工类', line: 214, score: 257, count: 264 },
        { major: '航空航天工程', cat: '理工类', line: 214, score: 257, count: 36 },
        { major: '新能源科学与工程', cat: '理工类', line: 214, score: 256, count: 62 },
        { major: '智能制造工程', cat: '理工类', line: 214, score: 247, count: 190 },
        { major: '机器人工程', cat: '理工类', line: 214, score: 225, count: 100, extra: '共青城联培' },
        { major: '计算机科学与技术', cat: '理工类', line: 214, score: 233, count: 405 },
        { major: '软件工程', cat: '理工类', line: 214, score: 214, count: 245 }
      ],
      note: '计算机科学与技术 233 分、软件工程 214 分（压省控线）。软件工程录取 245 人，是该校计划最大的专业之一。'
    },
    {
      school: '南昌交通学院', type: '民办', kind: '普通批次', publish: '2026 年官网公示',
      rows: [
        { major: '土木工程', cat: '理工类', line: 214, score: 339 },
        { major: '电气工程及其自动化', cat: '理工类', line: 214, score: 309 },
        { major: '计算机科学与技术', cat: '理工类', line: 214, score: 287 },
        { major: '电子信息工程', cat: '理工类', line: 214, score: 281 },
        { major: '机械设计制造及其自动化', cat: '理工类', line: 214, score: 275 },
        { major: '交通工程', cat: '理工类', line: 214, score: 253 },
        { major: '机械电子工程', cat: '理工类', line: 214, score: 251 },
        { major: '软件工程', cat: '理工类', line: 214, score: 249 },
        { major: '车辆工程', cat: '理工类', line: 214, score: 246 },
        { major: '网络工程', cat: '理工类', line: 214, score: 246 },
        { major: '通信工程', cat: '理工类', line: 214, score: 241 },
        { major: '交通运输', cat: '理工类', line: 214, score: 214 }
      ],
      note: '同一学校不同理工专业分差达 125 分（交通运输 214 vs 土木 339）。'
    },
    {
      school: '江西师范大学科学技术学院', type: '独立学院', kind: '普通批次', publish: '2026 年官网公示',
      rows: [
        { major: '汉语言文学', cat: '文史哲类', line: 325, score: 371 },
        { major: '英语', cat: '文史哲类', line: 325, score: 365 },
        { major: '会计学', cat: '管理类', line: 283, score: 360 },
        { major: '计算机科学与技术', cat: '理工类', line: 214, score: 357 },
        { major: '电子商务', cat: '管理类', line: 283, score: 345 },
        { major: '小学教育', cat: '教育类', line: 291, score: 337 },
        { major: '环境设计', cat: '艺术类', line: 236, score: 320 },
        { major: '网络与新媒体', cat: '文史哲类', line: 325, score: 319 },
        { major: '播音与主持艺术', cat: '艺术类', line: 236, score: 292 },
        { major: '舞蹈学', cat: '艺术类', line: 236, score: 286 },
        { major: '法学', cat: '法学类', line: 279, score: 300 }
      ],
      note: '网络与新媒体 319 分低于文史哲类省控线 325，说明该专业没招满。'
    },
    {
      school: '景德镇艺术职业大学', type: '职业本科', kind: '普通批次', publish: '2026 年官网公示',
      rows: [
        { major: '财务管理', cat: '管理类', line: 283, score: 342 },
        { major: '酒店管理', cat: '管理类', line: 283, score: 340 },
        { major: '公共事业管理', cat: '管理类', line: 283, score: 334 },
        { major: '电子商务', cat: '管理类', line: 283, score: 326 },
        { major: '国际经济与贸易', cat: '经济类', line: 214, score: 322 },
        { major: '机械设计制造及自动化', cat: '理工类', line: 214, score: 314 },
        { major: '无机非金属材料工程', cat: '理工类', line: 214, score: 305 },
        { major: '自动化', cat: '理工类', line: 214, score: 291 },
        { major: '计算机科学与技术', cat: '理工类', line: 214, score: 289 },
        { major: '电子信息工程技术', cat: '理工类', line: 214, score: 282 },
        { major: '能源与动力工程', cat: '理工类', line: 214, score: 274 },
        { major: '虚拟现实技术', cat: '理工类', line: 214, score: 276 },
        { major: '计算机应用工程', cat: '理工类', line: 214, score: 247 }
      ],
      note: '计算机应用工程 247 分是该校理工类最低。'
    },
    {
      school: '华东交通大学', type: '公办', kind: '大国工匠班', publish: '2026-10-09',
      rows: [
        { major: '车辆工程', cat: '理工类', line: 214, score: 376, extra: '最高 425' },
        { major: '铁道工程', cat: '理工类', line: 214, score: 373, extra: '最高 423' }
      ],
      note: '该校 2026 年专升本计划全部为大国工匠班，单列批次单独划线，无普通批次计划。'
    },
    {
      school: '江西中医药大学', type: '公办', kind: '大国工匠班', publish: '2026 年官网公示',
      rows: [
        { major: '针灸推拿学', cat: '医学类', line: 332, score: 292, sub: 98 },
        { major: '中药学', cat: '农医药类', line: 328, score: 265, sub: 99 },
        { major: '护理学', cat: '医学类', line: 332, score: 239, sub: 81 }
      ],
      note: '单列批次可低于省控线，但需具备竞赛获奖等专项资格。'
    },
    {
      school: '南昌医学院', type: '公办', kind: '普通批次 + 专项', publish: '2026 年官网公示',
      rows: [
        { major: '药学', cat: '医学类', line: 332, score: 412, count: 2 },
        { major: '医学检验技术', cat: '医学类', line: 332, score: 405, count: 2 },
        { major: '护理学', cat: '医学类', line: 332, score: 387, count: 14 },
        { major: '针灸推拿学', cat: '医学类', line: 332, score: 362, count: 18 }
      ],
      note: '医学类热度远高于其他类别。'
    },
    {
      school: '宜春学院', type: '公办', kind: '普通批次', publish: '2026 年官网公示',
      rows: [
        { major: '动物科学', cat: '农医药类', line: 328, score: 373, count: 30 }
      ],
      note: '该校当年仅 1 个专业参加统考。脱贫家庭 360、获奖学生 349。'
    },
    {
      school: '九江学院', type: '公办', kind: '联合培养', publish: '2026-11-25',
      rows: [
        { major: '临床医学（江西医学高等专科学校联培）', cat: '医学类', line: 332, score: 397, count: 22 },
        { major: '临床医学（赣南卫生健康职业学院联培）', cat: '医学类', line: 332, score: 385, count: 23 },
        { major: '智能制造工程（江西机电职业技术学院联培）', cat: '理工类', line: 214, score: 380, count: 22 }
      ],
      note: '全部为联合培养专业，共 90 人，在南昌以外的高职院校就读。'
    },
    {
      school: '景德镇陶瓷大学', type: '公办', kind: '大国工匠班', publish: '2026 年官网公示',
      rows: [
        { major: '工艺美术（陶艺方向）', cat: '艺术类', line: 236, score: 236, count: 25 }
      ],
      note: '2026 年首次通过大国工匠计划招生，仅此 1 个专业。'
    }
  ];

  /* ---------- 理工类计算机/软件相关专业的参考分（2026 汇总，第三方整理） ---------- */
  const CS_REFERENCE = [
    { school: '江西财经大学', type: '公办', major: '软件工程', plan: '—', score: 389 },
    { school: '江西理工大学', type: '公办', major: '软件工程', plan: '—', score: 388 },
    { school: '江西财经大学', type: '公办', major: '计算机科学与技术', plan: '—', score: 365 },
    { school: '华东交通大学', type: '公办', major: '铁道工程（理工类参考）', plan: '—', score: 342 },
    { school: '江西师范大学科学技术学院', type: '独立学院', major: '计算机科学与技术', plan: 170, score: 357 },
    { school: '南昌航空大学', type: '公办', major: '计算机科学与技术（联培）', plan: 60, score: 408 },
    { school: '景德镇艺术职业大学', type: '职业本科', major: '计算机科学与技术', plan: '—', score: 289 },
    { school: '南昌交通学院', type: '民办', major: '计算机科学与技术', plan: '—', score: 287 },
    { school: '南昌理工学院', type: '民办', major: '计算机科学与技术', plan: 405, score: 233 },
    { school: '南昌理工学院', type: '民办', major: '软件工程', plan: 245, score: 214 }
  ];

  const DATA_CAVEAT = [
    '2026 年 40 所招生院校中，仅 11 所在官方渠道公示了分专业录取分数（华东交大 10-09、南昌理工 10-29、九江学院 11-25 陆续发布）。',
    '其余院校网传的"最低分"多为按一分一段表推算，与真实录取分可能差几十分，不可直接采信。',
    '表中"省控线"是全省 9 大类统一控制线（投档资格线），"投档/录取分"是具体院校具体专业的实际录取结果，两者不是一回事。',
    '计分如"408.141"表示总分 408 且专业课单科不低于 141。',
    '2026 年 9 大类中 8 类省控线上调，理工类为唯一回调（较 2025 年 -9 分）。'
  ];

  /* ---------- 查询工具 ---------- */
  function lineOf(year, cat) {
    return LINES.find(function (l) { return l.year === year && l.cat === cat; });
  }
  function years() {
    const s = [];
    LINES.forEach(function (l) { if (s.indexOf(l.year) < 0) s.push(l.year); });
    return s.sort(function (a, b) { return b - a; });
  }
  function trend(cat) {
    return LINES.filter(function (l) { return l.cat === cat; })
      .sort(function (a, b) { return a.year - b.year; });
  }
  function catName(id) {
    const c = CATEGORIES.find(function (x) { return x.id === id; });
    return c ? c.name : id;
  }

  return {
    CATEGORIES: CATEGORIES,
    LINES: LINES,
    EARLY: EARLY,
    EXAM_STRUCTURE: EXAM_STRUCTURE,
    MATH_SCOPE: MATH_SCOPE,
    MATH_EXAM: MATH_EXAM,
    PUBLIC_SCOPE: PUBLIC_SCOPE,
    SCHOOL_SCORES: SCHOOL_SCORES,
    CS_REFERENCE: CS_REFERENCE,
    DATA_CAVEAT: DATA_CAVEAT,
    lineOf: lineOf,
    years: years,
    trend: trend,
    catName: catName
  };
})();
