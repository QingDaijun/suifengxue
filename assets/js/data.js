window.DATA = (function () {
  /* 科目结构依据《江西省2026年普通高校专升本考试招生工作的通知》：
   * 公共基础课 = 政治 + 英语 + 信息技术（合卷 300 分，每门约 100 分）
   * 专业基础及技能知识课 = 高等数学及其应用（150 分，理工类）
   * 软件技术专业属理工类 → 专业课考高等数学
   */
  const SUBJECTS = [
    { id: 'zhengzhi', name: '政治', color: '#d33f4e', desc: '公共基础课 · 马原 / 毛概 / 新思想 / 思修法治 / 时政', weight: 22 },
    { id: 'eng', name: '英语', color: '#2f6feb', desc: '公共基础课 · 词汇语法 / 阅读 / 完形 / 翻译 / 写作', weight: 22 },
    { id: 'comp', name: '信息技术', color: '#7a5af8', desc: '公共基础课 · 计算机基础 / Windows / WPS / 网络 / 信息安全', weight: 22 },
    { id: 'math', name: '高等数学', color: '#1f9d55', desc: '专业基础课 · 理工类 150 分 · 决定专业课得分', weight: 34 },
    { id: 'major', name: '计算机专业课', color: '#8a93a0', desc: '本科衔接 · 统考不考，按需自学', weight: 0 }
  ];

  const CHAPTERS = {
    zhengzhi: [
      { id: 'zp-ml', name: '马克思主义基本原理', point: '唯物论 / 辩证法 / 认识论 / 历史唯物主义 / 政治经济学' },
      { id: 'zp-mg', name: '毛概与新时代思想', point: '新民主主义革命 / 社会主义改造 / 改革开放 / 新发展理念' },
      { id: 'zp-sx', name: '思想道德与法治', point: '理想信念 / 中国精神 / 核心价值观 / 法治意识' },
      { id: 'zp-sq', name: '形势与政策', point: '考前 12 个月国内外及江西时政要点' }
    ],
    eng: [
      { id: 'eng-basic', name: '词汇与语法', point: '约 3000 常用词 + 时态语态从句非谓语' },
      { id: 'eng-read', name: '阅读理解', point: '细节题 / 主旨题 / 推断题 / 词义题' },
      { id: 'eng-cloze', name: '完形填空', point: '逻辑衔接 + 固定搭配' },
      { id: 'eng-write', name: '翻译与写作', point: '英译汉 + 应用文模板' }
    ],
    comp: [
      { id: 'comp-sys', name: '计算机基础知识', point: '硬件组成 / 存储单位 / 进制 / 数据表示' },
      { id: 'comp-code', name: '数制与编码', point: '进制转换 / ASCII / 汉字编码' },
      { id: 'comp-os', name: 'Windows 操作系统', point: '桌面窗口 / 文件管理 / 控制面板 / 实用程序' },
      { id: 'comp-office', name: 'WPS 办公软件', point: 'Word 排版 / Excel 公式 / PPT 演示' },
      { id: 'comp-net', name: '计算机网络基础', point: '组成分类 / IP 与域名 / Internet 应用' },
      { id: 'comp-media', name: '多媒体与信息安全', point: '媒体元素 / 压缩算法 / 病毒防治 / 防火墙 / 密码' },
      { id: 'comp-new', name: '新一代信息技术', point: '云计算 / 大数据 / 物联网 / 区块链 / 人工智能三要素' }
    ],
    math: [
      { id: 'math-limit', name: '函数、极限与连续', point: '极限计算 / 无穷小比较 / 连续性判别' },
      { id: 'math-deriv', name: '导数与微分', point: '求导法则 / 隐函数 / 高阶导数 / 微分' },
      { id: 'math-app', name: '中值定理与导数应用', point: '罗尔 / 拉格朗日 / 洛必达 / 单调性极值' },
      { id: 'math-indef', name: '不定积分', point: '基本公式 / 换元积分 / 分部积分' },
      { id: 'math-def', name: '定积分及其应用', point: '牛顿-莱布尼茨 / 换元 / 分部 / 面积与体积' },
      { id: 'math-ode', name: '常微分方程', point: '可分离变量 / 齐次 / 一阶线性 / 二阶常系数' },
      { id: 'math-multi', name: '多元函数微分学', point: '偏导数 / 全微分 / 复合与隐函数 / 极值' },
      { id: 'math-double', name: '二重积分', point: '直角坐标 / 极坐标 / 交换次序' }
    ],
    major: [
      { id: 'c-lang', name: 'C语言程序设计', point: '数据类型 / 数组 / 指针 / 函数 / 结构体' },
      { id: 'ds', name: '数据结构', point: '线性表 / 栈队列 / 树 / 排序查找' },
      { id: 'os', name: '操作系统', point: '进程 / 内存 / 文件 / 死锁' },
      { id: 'db', name: '数据库技术', point: '关系模型 / SQL / 范式 / 事务' },
      { id: 'net', name: '计算机网络', point: '分层模型 / TCP-IP / 协议' }
    ]
  };

  const NOTES = [
    {
      id: 'n-eng-1', subject: 'eng', chapter: 'eng-basic', title: '三大时态：一般现在 / 一般过去 / 一般将来',
      summary: '专升本英语中出现频率最高的三种时态，判断题重点看时间标志词。',
      body: [
        { h: '知识点讲解', p: '一般现在时表示经常性、客观真理，主语第三人称单数时动词加 -s/-es。一般过去时表示过去发生的动作，常与 yesterday、last week、in 2020 等连用。一般将来时用 will + 动词原形，或 be going to + 动词原形。' },
        { h: '常见考点', list: ['第三人称单数动词形式（he goes / she studies）', '时间状语与时态的匹配', 'will 与 be going to 的语用差异'] },
        { h: '例题', p: 'He ____ to school every day. 答案：A goes。解析：every day 是一般现在时标志，主语 He 为第三人称单数，动词加 -s。' },
        { h: '易错点', p: '过去时中的 was / were 常被误判为现在时，看到 last、ago、in + 过去年份立即锁定过去时。' }
      ]
    },
    {
      id: 'n-eng-2', subject: 'eng', chapter: 'eng-basic', title: '定语从句：who / which / that / whose',
      summary: '从句在修饰名词，先判断先行词是人还是物，再选关系词。',
      body: [
        { h: '知识点讲解', p: '先行词指人用 who / whom / that；指物用 which / that；表示所属关系用 whose。关系词在从句中作宾语时可省略，作主语时不可省略。' },
        { h: '常见考点', list: ['先行词判断：人 or 物', '关系词在从句中的成分', '介词 + 关系代词时只能用 whom / which'] },
        { h: '例题', p: 'This is the book ____ I bought yesterday. 答案：B which。解析：先行词 the book 指物，作 bought 的宾语。' },
        { h: '易错点', p: 'the reason why he was late 中 why 不能换成 which，因为 reason 后接原因从句。' }
      ]
    },
    {
      id: 'n-eng-3', subject: 'eng', chapter: 'eng-read', title: '阅读理解四大题型的定位技巧',
      summary: '题目回原文定位，先看题干关键词再抓同义替换。',
      body: [
        { h: '知识点讲解', p: '细节题答案原文一定有同义替换；主旨题看首末段和每段首句；推断题不能超出原文一步；词义题用上下文线索推断而不是凭常识猜。' },
        { h: '常见考点', list: ['题干关键词定位段落', '同义替换识别', '绝对化选项排除'] },
        { h: '例题', p: '题干出现具体名词通常对应细节题；出现 mainly / mainly about 说明主旨题。' },
        { h: '易错点', p: '选项中出现 all / never / only / most 这类绝对词，多半是错误选项。' }
      ]
    },
    {
      id: 'n-eng-4', subject: 'eng', chapter: 'eng-write', title: '应用文写作三段式模板',
      summary: '书信类固定结构：开头说明目的、中段展开、结尾表达期待。',
      body: [
        { h: '知识点讲解', p: '第一段点明写信目的与时间；第二段分点说明情况或请求；第三段表达感谢与期待回复。常用句式：I am writing to... / I would like to know if... / Looking forward to your early reply.' },
        { h: '常见考点', list: ['格式：称呼、正文、落款', '时态：一般现在时叙述事实', '字数与要点覆盖'] },
        { h: '例题', p: '申请信开头：I am writing to apply for the position advertised on... 结尾：I am looking forward to the chance of further discussion.' },
        { h: '易错点', p: '落款位置和格式错误是常见扣分点，务必检查称呼顶格、落款靠右。' }
      ]
    },
    {
      id: 'n-comp-1', subject: 'comp', chapter: 'comp-sys', title: '计算机硬件组成与存储单位',
      summary: 'CPU、内存、外存三件套，以及存储容量换算。',
      body: [
        { h: '知识点讲解', p: 'CPU 由运算器和控制器组成，是计算机的核心。内存（RAM）断电后数据丢失，读写速度快；硬盘、U 盘属于外存，断电后数据保留。容量单位：1 B = 8 bit，1 KB = 1024 B，1 MB = 1024 KB，1 GB = 1024 MB，1 TB = 1024 GB。' },
        { h: '常见考点', list: ['1 GB 等于多少 MB', '内存与硬盘的区别', 'CPU 两个核心部件'] },
        { h: '例题', p: '2 GB 等于 2048 MB，答案正确。' },
        { h: '易错点', p: '换算基数是 1024 而不是 1000，这是选择题最常见的陷阱。' }
      ]
    },
    {
      id: 'n-comp-2', subject: 'comp', chapter: 'comp-code', title: '进制转换与字符编码',
      summary: '二、八、十、十六进制互转，以及 ASCII 与汉字编码。',
      body: [
        { h: '知识点讲解', p: '二进制转十进制按权值展开；十进制转二进制用除二取余逆序排列。ASCII 用一个字节表示 128 个字符，其中大写字母与小写字母的编码相差 32。汉字编码 GB2312、GBK 用两个字节，UTF-8 中常用汉字三个字节。' },
        { h: '常见考点', list: ['(1011)2 = (11)10', 'A 的 ASCII 为 65，则 a 为 97', 'GBK 编码汉字占 2 字节'] },
        { h: '例题', p: '二进制 1101 对应十进制 13。' },
        { h: '易错点', p: '英文字母 ASCII 大小写差 32 而不是 26，这个数值常在选择题里出现。' }
      ]
    },
    {
      id: 'n-comp-3', subject: 'comp', chapter: 'comp-office', title: 'Excel 常用函数与 Word 基础操作',
      summary: '办公软件题集中在函数、排序筛选、页面设置。',
      body: [
        { h: '知识点讲解', p: 'Excel 中 SUM 求和、AVERAGE 求平均、MAX/MIN 最大最小、COUNT 计数、IF 条件判断、VLOOKUP 查表。Word 常考：字体字号设置、段落对齐、首行缩进 2 字符、页边距、页眉页脚、插入目录。' },
        { h: '常见考点', list: ['VLOOKUP 的第四个参数含义', 'COUNT 与 COUNTA 区别', '两端对齐 / 分散对齐'] },
        { h: '例题', p: 'VLOOKUP(查找值, 数据表, 列序数, FALSE) 中最后一个参数 FALSE 表示精确匹配。' },
        { h: '易错点', p: 'COUNT 只统计数字，COUNTA 统计非空单元格，两者别混。' }
      ]
    },
    {
      id: 'n-comp-4', subject: 'comp', chapter: 'comp-net', title: '网络基础设备与协议',
      summary: '交换机、路由器、网卡的作用，TCP/IP 端口号要记。',
      body: [
        { h: '知识点讲解', p: '集线器工作在物理层，交换机工作在数据链路层，路由器工作在网络层，网卡工作在数据链路层。常用端口：HTTP 80、HTTPS 443、FTP 21、Telnet 23、SMTP 25、POP3 110、DNS 53。' },
        { h: '常见考点', list: ['各设备对应 OSI 层次', '常用服务默认端口', 'IP 地址分类'] },
        { h: '例题', p: '用于连接不同网络、选择路由的设备是路由器，工作在网络层。' },
        { h: '易错点', p: '交换机与集线器最容易混：前者按 MAC 地址转发，后者只是信号放大广播。' }
      ]
    },
    {
      id: 'n-c-1', subject: 'major', chapter: 'c-lang', title: 'C语言数据类型与运算符',
      summary: 'int 4 字节、char 1 字节，指针 4 字节是必考基础。',
      body: [
        { h: '知识点讲解', p: '基本类型占用：char 1 字节、short 2 字节、int 4 字节、long 4 或 8 字节、float 4 字节、double 8 字节。指针变量存储的是地址，在 32 位系统占 4 字节。三目运算符和自增自减的优先级是重点。' },
        { h: '常见考点', list: ['sizeof(int) 的结果', 'i++ 与 ++i 在表达式中的值', '% 取模运算结果符号'] },
        { h: '例题', p: 'int i = 3; 表达式 i++ + ++i 的结果取决于求值顺序，实际考试按先加后取值处理，结果为 7。' },
        { h: '易错点', p: '% 取模结果与被除数同号，-7 % 3 的结果是 -1 而不是 2。' }
      ]
    },
    {
      id: 'n-c-2', subject: 'major', chapter: 'c-lang', title: '数组与字符串',
      summary: '数组下标从 0 开始，字符串以 \\0 结尾。',
      body: [
        { h: '知识点讲解', p: '一维数组定义 int a[5]; 合法下标 0~4，a 本身是首地址，sizeof(a) 是整个数组字节数。字符数组存字符串时自动补 \\0，strlen 求长度不计 \\0。' },
        { h: '常见考点', list: ['数组越界判断', 'sizeof 与 strlen 区别', '二维数组按行存储'] },
        { h: '例题', p: 'int a[10]; sizeof(a) = 40 字节；用 char c[6]="hello" 时 strlen(c) = 5。' },
        { h: '易错点', p: '数组名不能被赋值，不能对整个数组做自增自减，只能对元素操作。' }
      ]
    },
    {
      id: 'n-c-3', subject: 'major', chapter: 'c-lang', title: '指针与函数传参',
      summary: '指针传递能修改实参，值传递不能。',
      body: [
        { h: '知识点讲解', p: '传值调用时函数收到的是副本，函数内修改不影响主函数；传址调用把地址传进去，通过 * 解引用修改原值。指针的指针即二级指针，用于修改指针本身指向的地址。' },
        { h: '常见考点', list: ['交换两数用指针实现', 'NULL 指针判断', '数组名作为函数参数退化为指针'] },
        { h: '例题', p: 'void swap(int *a, int *b){ int t=*a; *a=*b; *b=t; } 能真正交换两个变量。' },
        { h: '易错点', p: '数组作为参数传递时 sizeof 变成指针大小 4 或 8，不再是数组总字节数。' }
      ]
    },
    {
      id: 'n-c-4', subject: 'major', chapter: 'c-lang', title: '结构体与共用体',
      summary: '结构体成员独立存储，共用体所有成员共用同一块内存。',
      body: [
        { h: '知识点讲解', p: 'struct 定义一组不同类型成员，内存按声明顺序连续分配并对齐；union 所有成员共享起始地址，大小取最大成员。typedef 可以为结构体起别名，常用于简化声明。' },
        { h: '常见考点', list: ['结构体大小计算', '共用体大小', 'typedef 别名使用'] },
        { h: '例题', p: 'struct S { int a; char b; } 在常见 32 位对齐下占用 8 字节。' },
        { h: '易错点', p: '结构体赋值是整体复制，不能直接用 == 比较，需要逐个成员比较。' }
      ]
    },
    {
      id: 'n-ds-1', subject: 'major', chapter: 'ds', title: '线性表、栈、队列',
      summary: '栈后进先出，队列先进先出，链表靠指针连接。',
      body: [
        { h: '知识点讲解', p: '顺序表用连续内存存储，访问 O(1) 但插入删除需移动元素 O(n)；单链表插入删除 O(1) 但访问 O(n)。栈遵循后进先出，用于函数调用和表达式求值；队列遵循先进先出，用于打印任务缓冲。' },
        { h: '常见考点', list: ['栈的出栈顺序判断', '链表头插与尾插结果', '队列空队条件'] },
        { h: '例题', p: '元素 1,2,3 依次入栈，出栈序列不可能是 1,2,3？答案：可能，这正是入栈后立即出栈的情况。出栈序列 2,1,3、3,2,1、2,3,1、3,1,2 也都可能，不可能的是 1,3,2。' },
        { h: '易错点', p: '队列判空是 front == rear 且 tag == 0，判满是 front == rear 且 tag == 1，只比 front==rear 会误判。' }
      ]
    },
    {
      id: 'n-ds-2', subject: 'major', chapter: 'ds', title: '树与二叉树遍历',
      summary: '前中后序遍历顺序 + 遍历由二叉树重建。',
      body: [
        { h: '知识点讲解', p: '前序（根左右）、中序（左根右）、后序（左右根）。已知前序和中序可以唯一确定一棵二叉树；已知中序和后序也可以；前序加后序一般不行。n 个结点的完全二叉树高度为 floor(log2(n)) + 1。' },
        { h: '常见考点', list: ['给定前序中序求后序', '二叉树性质：n0 = n2 + 1', '完全二叉树结点计算'] },
        { h: '例题', p: '完全二叉树有 15 个结点，则高度为 4。' },
        { h: '易错点', p: '叶子结点数 n0 与度为 2 的结点数 n2 满足 n0 = n2 + 1，别记成 n1 + n2。' }
      ]
    },
    {
      id: 'n-ds-3', subject: 'major', chapter: 'ds', title: '查找与排序算法',
      summary: '二分查找要求有序，折半插入移动次数减半。',
      body: [
        { h: '知识点讲解', p: '折半查找时间复杂度 O(log2 n)，要求线性表有序。冒泡排序最坏 O(n²)、最好 O(n)；快速排序平均 O(n log n)、最坏 O(n²)；直接插入排序稳定；简单选择排序不稳定。' },
        { h: '常见考点', list: ['算法时间复杂度比较', '稳定性判断', '折半查找比较次数'] },
        { h: '例题', p: '长度为 100 的有序表用折半查找，最多比较约 7 次。' },
        { h: '易错点', p: '快速排序不是稳定的，直接插入排序和冒泡排序是稳定的。' }
      ]
    },
    {
      id: 'n-os-1', subject: 'major', chapter: 'os', title: '进程与线程',
      summary: '进程是资源分配单位，线程是调度单位。',
      body: [
        { h: '知识点讲解', p: '进程是程序的一次执行过程，是资源分配的基本单位；线程是进程内部的执行流，是 CPU 调度的基本单位。进程有就绪、运行、阻塞三态；线程共享所属进程的地址空间和资源。' },
        { h: '常见考点', list: ['三态转换', '进程与线程区别', '前台后台线程'] },
        { h: '例题', p: '进程等待 I/O 完成时进入阻塞态，I/O 完成后被唤醒进入就绪态。' },
        { h: '易错点', p: '死锁发生在进程之间；同一进程内的多个线程共享资源也可能出现死锁。' }
      ]
    },
    {
      id: 'n-os-2', subject: 'major', chapter: 'os', title: '死锁的四个必要条件',
      summary: '互斥、请求保持、不可剥夺、循环等待，缺一不可。',
      body: [
        { h: '知识点讲解', p: '死锁产生必须同时满足四个条件：互斥条件、请求和保持条件、不可剥夺条件、循环等待条件。处理策略：预防（破坏四条件）、避免（银行家算法）、检测与解除（资源分配图化简）。' },
        { h: '常见考点', list: ['四条件列举', '银行家算法思想', '死锁预防措施'] },
        { h: '例题', p: '银行家算法属于死锁避免策略，其核心是判断分配后系统是否处于安全状态。' },
        { h: '易错点', p: '破坏循环等待条件的方法是对资源编号并按序申请。' }
      ]
    },
    {
      id: 'n-os-3', subject: 'major', chapter: 'os', title: '内存管理与页面置换',
      summary: '虚拟内存、页表、FIFO 与 LRU 置换算法。',
      body: [
        { h: '知识点讲解', p: '虚拟内存让程序拥有超过物理内存的地址空间，通过请求分页实现。缺页中断是访存不在内存时由硬件和 OS 共同完成的处理过程。FIFO 置换淘汰最早进入的页；LRU 淘汰最久未使用的页；OPT 淘汰未来最长时间不用的页，理论最优。' },
        { h: '常见考点', list: ['缺页率计算', '三种置换算法比较', '页表项与逻辑地址'] },
        { h: '例题', p: 'LRU 需要记录各页最近访问时间，可以用栈或堆实现。' },
        { h: '易错点', p: 'OPT 现实中无法实现，只是理论参考，不要误选为实际系统算法。' }
      ]
    },
    {
      id: 'n-db-1', subject: 'major', chapter: 'db', title: '关系模型与关系代数',
      summary: '二维表、候选键、主属性、关系运算。',
      body: [
        { h: '知识点讲解', p: '关系是二维表，元组是行，属性是列。候选键是能唯一标识元组的最小属性集；主键是被选作主键的候选键；主属性是包含在任何候选键中的属性。选择 σ、投影 π、连接 ⋈、并 ∪、差 −、笛卡尔积 × 是六大基本运算。' },
        { h: '常见考点', list: ['候选键判断', '关系代数符号', '关系的三类完整性'] },
        { h: '例题', p: '候选键的判断方法：求属性集的闭包，看是否包含全部属性且不可再减。' },
        { h: '易错点', p: '外键可以为空值，主键不能为空，这是实体完整性最容易考的对比点。' }
      ]
    },
    {
      id: 'n-db-2', subject: 'major', chapter: 'db', title: 'SQL 基本语句',
      summary: 'SELECT、INSERT、UPDATE、DELETE、WHERE 与聚合。',
      body: [
        { h: '知识点讲解', p: '查询顺序：SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY。聚合函数 SUM、AVG、MAX、MIN、COUNT 不能直接出现在 WHERE 中过滤，需用 HAVING。COUNT(列) 忽略 NULL，COUNT(*) 统计行数。DISTINCT 去重。' },
        { h: '常见考点', list: ['WHERE 与 HAVING 区别', 'COUNT(*) 与 COUNT(列)', '多表连接查询'] },
        { h: '例题', p: 'SELECT COUNT(*) FROM student WHERE score>60; 统计及格人数。' },
        { h: '易错点', p: 'ORDER BY 只能对 SELECT 列表中的列或聚合结果排序，不能对未选出的普通列排序。' }
      ]
    },
    {
      id: 'n-db-3', subject: 'major', chapter: 'db', title: '范式与事务 ACID',
      summary: '1NF/2NF/3NF 的递进关系，事务四特性。',
      body: [
        { h: '知识点讲解', p: '1NF：属性不可再分。2NF：满足 1NF 且非主属性完全依赖于候选键，消除部分依赖。3NF：满足 2NF 且非主属性不传递依赖于候选键，消除传递依赖。事务 ACID：原子性、一致性、隔离性、持久性。' },
        { h: '常见考点', list: ['范式判断与反规范化', 'ACID 含义', '并发异常：丢失修改、不可重复读、幻读'] },
        { h: '例题', p: '事务的原子性指事务中的操作要么全部完成要么全部不做。' },
        { h: '易错点', p: '一致性是指事务执行前后数据库处于合法状态，由完整性约束保证，不是"数据不变"。' }
      ]
    },
    {
      id: 'n-net-1', subject: 'major', chapter: 'net', title: 'OSI 七层模型与 TCP/IP 四层',
      summary: '分层记法与每层代表协议是必考点。',
      body: [
        { h: '知识点讲解', p: 'OSI 从下到上：物理层、数据链路层、网络层、传输层、会话层、表示层、应用层。TCP/IP 四层：网络接口层、网际层、传输层、应用层。各层数据单元：比特、帧、分组（数据报）、报文段。' },
        { h: '常见考点', list: ['七层名称与顺序', '数据单元名称', '各层典型协议'] },
        { h: '例题', p: 'IP 协议工作在网络层，TCP 与 UDP 工作在传输层。' },
        { h: '易错点', p: '交换机工作在数据链路层，三层交换机才具备路由功能。' }
      ]
    },
    {
      id: 'n-net-2', subject: 'major', chapter: 'net', title: 'TCP 三次握手与四次挥手',
      summary: '握手保证可靠建立，挥手保证可靠关闭。',
      body: [
        { h: '知识点讲解', p: '三次握手：客户端 SYN → 服务器 SYN+ACK → 客户端 ACK。四次挥手：主动方 FIN → 被动方 ACK → 被动方 FIN → 主动方 ACK，随后主动方进入 TIME_WAIT 等待 2MSL。' },
        { h: '常见考点', list: ['握手挥手报文序列', 'TIME_WAIT 作用', '为什么握手三次而不是两次'] },
        { h: '例题', p: '三次握手的第二个报文是 SYN+ACK，即服务器同时发送确认和连接请求。' },
        { h: '易错点', p: 'UDP 无连接，不需要握手，不保证可靠传输。' }
      ]
    },
    {
      id: 'n-net-3', subject: 'major', chapter: 'net', title: 'IP 地址与子网划分',
      summary: 'A/B/C 类地址范围，子网掩码与 CIDR。',
      body: [
        { h: '知识点讲解', p: 'IPv4 地址 32 位。A 类 1-126（默认 /8）、B 类 128-191（/16）、C 类 192-223（/24）。子网掩码 /24 = 255.255.255.0。C 类地址划分 4 个子网，每个子网可用主机数 2^8 - 2 = 254。' },
        { h: '常见考点', list: ['地址类别划分', '可用主机数计算', '网络地址与广播地址'] },
        { h: '例题', p: '192.168.1.0/24 的广播地址是 192.168.1.255，可用主机 254 台。' },
        { h: '易错点', p: '可用主机数要减去 2：全 0 是网络地址，全 1 是广播地址。' }
      ]
    }
  ];

  const QUESTIONS = [
    { id: 'q1', subject: 'eng', chapter: 'eng-basic', stem: 'He ______ to school every day.', options: ['go', 'goes', 'going', 'gone'], answer: 1, explain: 'every day 表示经常性动作，用一般现在时；主语 He 是第三人称单数，动词加 -es。' },
    { id: 'q2', subject: 'eng', chapter: 'eng-basic', stem: 'There ______ a pen and two books on the desk.', options: ['is', 'are', 'have', 'has'], answer: 1, explain: 'There be 句型遵循就近原则，靠近 be 的 two books 是复数，所以用 are。' },
    { id: 'q3', subject: 'eng', chapter: 'eng-basic', stem: 'By the time he arrived, the film ______.', options: ['started', 'has started', 'had started', 'was starting'], answer: 2, explain: '过去某一时刻之前已完成的动作，用过去完成时 had started。' },
    { id: 'q4', subject: 'eng', chapter: 'eng-basic', stem: 'I would rather you ______ tell him the truth.', options: ['do not', 'did not', 'will not', 'have not'], answer: 1, explain: 'would rather 后接虚拟语气，从句用过去式。' },
    { id: 'q5', subject: 'eng', chapter: 'eng-basic', stem: 'Neither the students nor the teacher ______ aware of the change.', options: ['are', 'were', 'is', 'be'], answer: 1, explain: 'neither...nor 连接主语时遵循就近原则，靠近的是 the teacher，但 neither 引导句子通常用过去时 were，选 were。' },
    { id: 'q6', subject: 'eng', chapter: 'eng-basic', stem: 'It is important that every student ______ the exam on time.', options: ['takes', 'take', 'took', 'will take'], answer: 1, explain: 'It is important that 后接虚拟语气，从句用动词原形 take。' },
    { id: 'q7', subject: 'eng', chapter: 'eng-basic', stem: 'Hardly ______ the classroom when the bell rang.', options: ['he had entered', 'had he entered', 'he entered', 'did he enter'], answer: 1, explain: 'Hardly...when 结构中主句用部分倒装，且 hardly 后从句用过去完成时，故为 had he entered。' },
    { id: 'q8', subject: 'eng', chapter: 'eng-basic', stem: 'The book ______ cover is red belongs to me.', options: ['who', 'whose', 'which', 'what'], answer: 1, explain: '表示所属关系"……的封面"，用关系代词 whose。' },
    { id: 'q9', subject: 'eng', chapter: 'eng-basic', stem: 'This is the best film ______ I have ever seen.', options: ['who', 'which', 'that', 'what'], answer: 2, explain: '先行词被最高级修饰时关系代词只用 that，不用 which。' },
    { id: 'q10', subject: 'eng', chapter: 'eng-basic', stem: 'I still remember the day ______ we first met.', options: ['which', 'that', 'when', 'where'], answer: 2, explain: '先行词 the day 是时间且从句不缺主宾语，用关系副词 when。' },
    { id: 'q11', subject: 'eng', chapter: 'eng-basic', stem: 'Not until he got home ______ that he had left his keys in the office.', options: ['he realized', 'did he realize', 'he did realize', 'realized he'], answer: 1, explain: 'Not until 置于句首时主句部分倒装，且主句为过去时用过去时助动词 did + 动词原形。' },
    { id: 'q12', subject: 'eng', chapter: 'eng-read', stem: '在阅读理解中，若题干出现 "mainly about"，通常说明该题属于哪种题型？', options: ['细节题', '主旨题', '词义题', '推断题'], answer: 1, explain: 'mainly、mainly concerned 等表述对应主旨大意题，需要概括全文核心。' },
    { id: 'q13', subject: 'eng', chapter: 'eng-read', stem: '阅读理解中，通常认为答案正确率高的是哪一类选项？', options: ['含 all、never、only 等绝对词的选项', '与原文同义替换的选项', '凭常识推测的选项', '明显引申过度的选项'], answer: 1, explain: '细节题的正确答案一定是原文某句的同义改写；绝对化与过度引申多为干扰项。' },
    { id: 'q14', subject: 'eng', chapter: 'eng-read', stem: '做主旨题时，通常应该重点关注文章的哪一部分？', options: ['只关注举例部分', '首段末句与各段主题句', '最后一段的结论', '每段的第一句和最后一句'], answer: 3, explain: '英语议论文常采用总分结构，各段首尾句最能体现主旨，只看首末段可能遗漏中间分论点。' },
    { id: 'q15', subject: 'eng', chapter: 'eng-cloze', stem: '完形填空中，句子 "______ the meeting was over, everyone stood up." 空格处最合适的选项是？', options: ['Now that', 'As long as', 'Even if', 'So that'], answer: 0, explain: 'now that 引导时间状语从句表示"既然、由于"，符合"会议结束后大家都站了起来"的语境。' },
    { id: 'q16', subject: 'eng', chapter: 'eng-cloze', stem: '完形填空中主要考查哪类能力？', options: ['语法结构', '上下文逻辑衔接', '词汇拼写', '阅读速度'], answer: 1, explain: '完形填空侧重语篇层面的逻辑关系与固定搭配，语法只是基础。' },
    { id: 'q17', subject: 'eng', chapter: 'eng-write', stem: '应用文写作中，向上级申请假期，开头句最恰当的是？', options: ['I am writing to apply for...', 'I would like to tell you...', 'I am very happy to...', 'This letter is for you...'], answer: 0, explain: '申请信开头用 I am writing to apply for... / to request... 表明写信目的。' },
    { id: 'q18', subject: 'eng', chapter: 'eng-write', stem: '书信格式中，称呼（Salutation）通常应该怎么写？', options: ['顶格写并在其后加逗号', '空两格写', '居中写', '写在落款之后'], answer: 0, explain: '英文书信称呼顶格写，后接逗号；落款放在正文之后靠右。' },
    { id: 'q19', subject: 'comp', chapter: 'comp-sys', stem: '在计算机中，1 GB 等于多少 MB？', options: ['1000 MB', '1024 MB', '512 MB', '2048 MB'], answer: 1, explain: '存储容量以 1024 为进率，1 GB = 1024 MB = 1024×1024 KB。' },
    { id: 'q20', subject: 'comp', chapter: 'comp-sys', stem: '计算机的 CPU 主要由哪两部分组成？', options: ['内存和外存', '运算器和控制器', '键盘和显示器', '网卡和声卡'], answer: 1, explain: 'CPU（中央处理器）由运算器和控制器构成，是计算机的核心部件。' },
    { id: 'q21', subject: 'comp', chapter: 'comp-sys', stem: '下列存储器中，断电后数据会丢失的是？', options: ['硬盘', 'U 盘', '内存 RAM', '光盘'], answer: 2, explain: 'RAM 是易失性存储器，断电后数据丢失；硬盘、U 盘、光盘属于外存，可长期保存。' },
    { id: 'q22', subject: 'comp', chapter: 'comp-code', stem: '二进制数 1101 对应的十进制数是？', options: ['11', '13', '15', '9'], answer: 1, explain: '1×2³+1×2²+0×2¹+1×2⁰ = 8+4+0+1 = 13。' },
    { id: 'q23', subject: 'comp', chapter: 'comp-code', stem: '十进制数 25 转换为二进制数是？', options: ['11001', '11011', '10101', '10011'], answer: 0, explain: '25 = 16+8+1 = 11001₂。' },
    { id: 'q24', subject: 'comp', chapter: 'comp-code', stem: '已知大写字母 A 的 ASCII 码为 65，则小写字母 a 的 ASCII 码是？', options: ['65', '97', '97 或 97+32 的规律值 69', '114'], answer: 1, explain: '小写字母比对应大写字母的编码大 32，65+32=97。' },
    { id: 'q25', subject: 'comp', chapter: 'comp-code', stem: '在 GBK 编码中，一个常用汉字占用的字节数是？', options: ['1', '2', '3', '4'], answer: 1, explain: 'GB2312/GBK 用两个字节表示汉字；UTF-8 中常用汉字为 3 字节。' },
    { id: 'q26', subject: 'comp', chapter: 'comp-office', stem: 'Excel 中，统计某列中非空单元格个数应使用？', options: ['COUNT(列)', 'COUNTA(列)', 'SUM(列)', 'AVERAGE(列)'], answer: 1, explain: 'COUNT 只统计数字个数，COUNTA 统计非空单元格个数。' },
    { id: 'q27', subject: 'comp', chapter: 'comp-office', stem: 'Excel 函数 VLOOKUP 的第四个参数填写 FALSE，表示？', options: ['近似匹配', '精确匹配', '忽略错误', '升序排列'], answer: 1, explain: '第四个参数为 FALSE 表示精确匹配，TRUE 或省略表示近似匹配。' },
    { id: 'q28', subject: 'comp', chapter: 'comp-office', stem: 'Word 中，若要把正文首行缩进两个字符，正确操作是？', options: ['按两次空格', '在段落设置中设置首行缩进 2 字符', '使用 Tab 键若干次', '调整左右缩进值'], answer: 1, explain: '段落 → 缩进和间距 → 首行缩进设为 2 字符，是规范做法。' },
    { id: 'q29', subject: 'comp', chapter: 'comp-office', stem: 'Excel 中，对某列数据求和应使用哪个函数？', options: ['SUM', 'SUMIF', 'SUBTOTAL', 'COUNT'], answer: 0, explain: 'SUM 求全部数值之和；SUMIF 用于带条件的求和。' },
    { id: 'q30', subject: 'comp', chapter: 'comp-net', stem: '用于连接两个不同网络并选择数据转发路径的设备是？', options: ['集线器', '交换机', '路由器', '调制解调器'], answer: 2, explain: '路由器工作在网络层，根据 IP 地址选择路径，实现网际转发。' },
    { id: 'q31', subject: 'comp', chapter: 'comp-net', stem: '下列默认端口与协议对应错误的是？', options: ['HTTP - 80', 'FTP - 21', 'SMTP - 25', 'DNS - 110'], answer: 3, explain: 'DNS 默认端口 53，110 是 POP3 端口。' },
    { id: 'q32', subject: 'comp', chapter: 'comp-net', stem: '计算机病毒的本质是？', options: ['一种硬件故障', '一段能自我复制传播并破坏系统的程序', '一种文件格式', '一种系统病毒库文件'], answer: 1, explain: '病毒是人为编写的、具有自我复制和传播能力的破坏性程序代码。' },
    { id: 'q33', subject: 'major', chapter: 'c-lang', stem: '在 32 位系统中，int 类型占用多少字节？', options: ['2', '4', '8', '由编译器决定'], answer: 1, explain: '标准只保证 int 不少于 16 位，主流 32 位编译环境中 int 为 4 字节，long 也常为 4 字节。' },
    { id: 'q34', subject: 'major', chapter: 'c-lang', stem: '执行语句 int i = 3; printf("%d", i++ + ++i); 在常见编译环境下的输出是？', options: ['5', '6', '7', '未定义'], answer: 2, explain: 'i++ 先取值 3 再自增得 4，++i 先自增得 5 再取值 5，相加为 7。（严格来说同时修改同一变量多次属于未定义行为，考试按常规顺序处理。）' },
    { id: 'q35', subject: 'major', chapter: 'c-lang', stem: 'C 语言中 -7 % 3 的结果是？', options: ['2', '-1', '-2', '1'], answer: 1, explain: '取模结果与被除数同号，-7 = (-2)*3 + (-1)，故结果为 -1。' },
    { id: 'q36', subject: 'major', chapter: 'c-lang', stem: '若有定义 int a[5]; 则以下说法正确的是？', options: ['a[5] 合法', '数组下标范围是 1~5', '数组下标范围是 0~4', 'sizeof(a) 等于 5'], answer: 2, explain: 'C 语言数组下标从 0 开始，合法范围 0~4，sizeof(a) 为 5×4=20 字节。' },
    { id: 'q37', subject: 'major', chapter: 'c-lang', stem: '字符数组 char c[6] = "hello"; 调用 strlen(c) 的结果是？', options: ['4', '5', '6', '7'], answer: 1, explain: '字符串末尾自动补 \\0，strlen 计算长度不含结束符，结果为 5。' },
    { id: 'q38', subject: 'major', chapter: 'c-lang', stem: '要真正交换 main 函数中两个整型变量 a、b 的值，正确的做法是？', options: ['在函数中直接修改形参', '把两个变量的地址传给函数并在函数内用 * 修改', '把变量声明为全局变量再在函数中赋值', '使用 printf 输出交换后的值'], answer: 1, explain: 'C 语言按值传参，需传地址并在函数内通过指针解引用才能修改实参。' },
    { id: 'q39', subject: 'major', chapter: 'c-lang', stem: '关于 union（共用体），说法正确的是？', options: ['所有成员各自独立占用空间', '所有成员共享同一段起始地址的存储空间', '不能定义成员', '与 struct 完全等价'], answer: 1, explain: '共用体成员共享同一块内存，大小取决于最大成员长度。' },
    { id: 'q40', subject: 'major', chapter: 'c-lang', stem: '在 C 程序中，函数返回值的类型由什么决定？', options: ['调用时的实参类型', '函数定义时声明的返回类型', '变量名', '主函数类型'], answer: 1, explain: '函数返回类型在定义/声明时确定，默认返回 int。' },
    { id: 'q41', subject: 'major', chapter: 'c-lang', stem: '若有 char ch; 读入一个字符的语句是？', options: ['scanf("%d", &ch)', 'scanf("%c", &ch)', 'getchar()', 'printf("%c", ch)'], answer: 1, explain: '以字符格式读取应使用 %c；getchar() 也可读单个字符但题目按格式化输入考查。' },
    { id: 'q42', subject: 'major', chapter: 'ds', stem: '栈的运行特点是？', options: ['先进先出', '后进先出', '随机存取', '按关键字查找'], answer: 1, explain: '栈是后进先出（LIFO）结构，用于函数调用、递归和表达式求值。' },
    { id: 'q43', subject: 'major', chapter: 'ds', stem: '下列入栈序列为 1,2,3,4，不可能得到的出栈序列是？', options: ['1,2,3,4', '2,1,4,3', '3,2,1,4', '1,3,2,4'], answer: 3, explain: '要得到 1,3,2,4，必须在 1 出栈后弹出 3，而此时 2 压在 3 下面无法先出 3，故不可能。' },
    { id: 'q44', subject: 'major', chapter: 'ds', stem: '队列的运行特点是？', options: ['先进先出', '后进先出', '按关键字排序', '随机访问'], answer: 0, explain: '队列是先进先出（FIFO）结构，常用于打印缓冲、请求排队。' },
    { id: 'q45', subject: 'major', chapter: 'ds', stem: '已知一棵二叉树的前序序列和中序序列，可以？', options: ['唯一确定该二叉树', '唯一确定该二叉树的高度', '确定叶子结点数', '确定所有结点权值'], answer: 0, explain: '前序 + 中序可唯一确定二叉树结构，这是二叉树重建的基本结论。' },
    { id: 'q46', subject: 'major', chapter: 'ds', stem: '某二叉树中有 15 个结点，则该二叉树的最大高度（层数）是多少？', options: ['3', '4', '5', '15'], answer: 1, explain: '完全二叉树 15 个结点时高度为 4（2^4-1=15）。' },
    { id: 'q47', subject: 'major', chapter: 'ds', stem: '快速排序在平均情况下的时间复杂度是？', options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], answer: 1, explain: '快速排序平均 O(n log n)，最坏情况 O(n²)；直接插入排序最坏 O(n²)。' },
    { id: 'q48', subject: 'major', chapter: 'ds', stem: '对长度为 n 的有序顺序表进行折半查找，时间复杂度是？', options: ['O(n)', 'O(log₂n)', 'O(n log n)', 'O(1)'], answer: 1, explain: '折半查找每次将查找区间减半，复杂度为 O(log₂n)，前提是顺序表有序。' },
    { id: 'q49', subject: 'major', chapter: 'ds', stem: '关于排序算法稳定性，正确的是？', options: ['快速排序稳定', '直接插入排序稳定', '堆排序稳定', '简单选择排序稳定'], answer: 1, explain: '直接插入排序和冒泡排序稳定；快速排序、堆排序、简单选择排序都不稳定。' },
    { id: 'q50', subject: 'major', chapter: 'ds', stem: '单链表中删除一个结点的时间复杂度是？', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 0, explain: '已知前驱结点时，单链表删除操作为 O(1)；但查找前驱需要 O(n)。' },
    { id: 'q51', subject: 'major', chapter: 'os', stem: '进程与线程的关系，正确的是？', options: ['线程是资源分配的基本单位', '进程是 CPU 调度的基本单位', '同一进程内的线程共享地址空间', '一个进程只能有一个线程'], answer: 2, explain: '进程是资源分配单位，线程是调度单位，同一进程内线程共享代码、数据和打开的文件。' },
    { id: 'q52', subject: 'major', chapter: 'os', stem: '产生死锁的四个必要条件不包括？', options: ['互斥条件', '请求和保持条件', '不可剥夺条件', '循环等待条件', '优先级反转条件'], answer: 4, explain: '死锁四条件是互斥、请求保持、不可剥夺、循环等待，优先级反转是另一种同步问题。' },
    { id: 'q53', subject: 'major', chapter: 'os', stem: '银行家算法属于死锁处理策略中的？', options: ['死锁预防', '死锁避免', '死锁检测', '死锁解除'], answer: 1, explain: '银行家算法通过判断安全性避免系统进入不安全状态，属于死锁避免。' },
    { id: 'q54', subject: 'major', chapter: 'os', stem: '页式存储管理中，CPU 访问的地址不在内存时会发生？', options: ['死锁', '缺页中断', '页面错误', '进程阻塞'], answer: 1, explain: '访存页不在内存时产生缺页中断，由操作系统调入页面后重新执行该指令。' },
    { id: 'q55', subject: 'major', chapter: 'os', stem: '下列置换算法中，理论上缺页率最低的是？', options: ['FIFO', 'LRU', 'OPT', '随机'], answer: 2, explain: 'OPT 淘汰未来最长时间不被访问的页，理论最优但无法实际实现。' },
    { id: 'q56', subject: 'major', chapter: 'os', stem: '在单处理机系统中，一时刻处于就绪态的进程最多有？', options: ['1 个', '2 个', '多个', '0 个'], answer: 2, explain: '就绪进程可以有多个，但同一时刻只有处于运行态的进程占用处理机。' },
    { id: 'q57', subject: 'major', chapter: 'db', stem: 'SQL 中用于筛选分组的聚合结果的子句是？', options: ['WHERE', 'HAVING', 'GROUP BY', 'ORDER BY'], answer: 1, explain: 'WHERE 过滤行，HAVING 过滤分组后的结果集。' },
    { id: 'q58', subject: 'major', chapter: 'db', stem: '在关系数据库中，主键必须满足？', options: ['可以为空', '唯一且非空', '可以重复', '必须为数值类型'], answer: 1, explain: '主键唯一标识元组，唯一且不能为空，这是实体完整性要求。' },
    { id: 'q59', subject: 'major', chapter: 'db', stem: '事务的 ACID 特性中，C 代表？', options: ['原子性', '一致性', '隔离性', '持久性'], answer: 1, explain: 'A 原子性、C 一致性、I 隔离性、D 持久性。' },
    { id: 'q60', subject: 'major', chapter: 'db', stem: '关系数据库中，满足"每个非主属性都完全依赖于候选键"属于？', options: ['1NF', '2NF', '3NF', 'BCNF'], answer: 1, explain: '2NF 在 1NF 基础上消除非主属性对候选键的部分函数依赖。' },
    { id: 'q61', subject: 'major', chapter: 'db', stem: 'SQL 语句 SELECT COUNT(*) FROM student WHERE score>=60; 的作用是？', options: ['求总分', '统计及格学生人数', '统计不及格人数', '求平均分'], answer: 1, explain: 'COUNT(*) 统计满足条件的行数，此处为及格人数。' },
    { id: 'q62', subject: 'major', chapter: 'db', stem: '数据库系统中，外键的作用是？', options: ['保证主键唯一', '保证参照完整性', '加快查询速度', '减少数据冗余'], answer: 1, explain: '外键约束保证被参照关系中的数据存在，维护参照完整性。' },
    { id: 'q63', subject: 'major', chapter: 'net', stem: 'OSI 参考模型中，网络层对应的设备是？', options: ['集线器', '网桥', '路由器', '网卡'], answer: 2, explain: '网络层设备是路由器；网桥/交换机在数据链路层，集线器在物理层。' },
    { id: 'q64', subject: 'major', chapter: 'net', stem: 'TCP 建立连接采用的机制是？', options: ['两次握手', '三次握手', '四次握手', '一次握手'], answer: 1, explain: 'TCP 三次握手确认双方的收发能力，UDP 无连接不握手。' },
    { id: 'q65', subject: 'major', chapter: 'net', stem: 'IP 地址的长度是？', options: ['16 位', '32 位', '48 位', '64 位'], answer: 1, explain: 'IPv4 为 32 位，IPv6 为 128 位。' },
    { id: 'q66', subject: 'major', chapter: 'net', stem: '在 C 类地址划分中，/26 掩码的每个子网可用主机数是？', options: ['30', '62', '126', '254'], answer: 1, explain: '/26 剩 6 位主机位，2^6-2 = 62 台可用主机。' },
    { id: 'q67', subject: 'major', chapter: 'net', stem: 'DNS 的作用是？', options: ['文件传输', '域名解析', '邮件收发', '远程登录'], answer: 1, explain: 'DNS 负责把域名解析为 IP 地址。' },
    { id: 'q68', subject: 'major', chapter: 'net', stem: 'HTTP 与 HTTPS 的主要区别是？', options: ['端口不同', 'HTTPS 使用 TLS 加密', 'HTTP 速度更快', 'HTTP 不需要服务器'], answer: 1, explain: 'HTTPS 在 HTTP 基础上加 TLS 加密层，默认端口 443。' },
    { id: 'q69', subject: 'eng', chapter: 'eng-cloze', stem: '完形填空中："She was ______ by the news, and burst into tears." 最合适的选项是？', options: ['moved', 'moved away', 'being moved', 'to move'], answer: 0, explain: '被动语态 + by 引出动作发出者，用 moved（过去分词表被动）。' },
    { id: 'q70', subject: 'eng', chapter: 'eng-cloze', stem: '"______ the task was finished, they went home." 括号中应填？', options: ['Until', 'Not until', 'As soon as', 'Since'], answer: 2, explain: 'as soon as 引导时间状语从句表"一做完就"，符合"完成后就回家"的语意顺序。' },
    { id: 'q71', subject: 'eng', chapter: 'eng-cloze', stem: '完形填空中出现 however / therefore 这类词，说明空格处大概率需要？', options: ['一个名词', '一个形容词', '一个连接词或副词', '一个动词过去式'], answer: 2, explain: '逻辑衔接词前后是分句关系，空格常填连接副词或并列连接词。' },
    { id: 'q72', subject: 'eng', chapter: 'eng-write', stem: '写作中要表达"我期待收到您的回复"，最恰当的句子是？', options: ['I am looking forward to hearing from you.', 'I am looking forward to hear from you.', 'I look forward to hear from you soon.', 'I will look forward hearing from you.'], answer: 0, explain: 'look forward to 中的 to 是介词，后接动名词 hearing，不能接动词原形。' },
    { id: 'q73', subject: 'eng', chapter: 'eng-write', stem: '应用文写作中，若要表达"随信附上我的简历"，英文表达是？', options: ['I am enclosing my resume with this letter.', 'I am attaching my resume to this letter.', 'I am closing my resume.', 'I am sending my resume after this letter.'], answer: 1, explain: 'attach ... to ... 或 enclose ... with ... 都表示随信附上，语义完整。' },
    { id: 'q74', subject: 'eng', chapter: 'eng-read', stem: '阅读理解中，遇到题干含"according to Paragraph 3"，应当？', options: ['通读全文再作答', '直接定位到第 3 段寻找对应信息', '只读第一段', '跳过不看'], answer: 1, explain: '题目明确指向某段，属于细节题的定位技巧，直接定位该段可大幅提速。' },
    { id: 'q75', subject: 'eng', chapter: 'eng-read', stem: '词义猜测题中，若生词出现在："The city was a ______ of art and culture." 该词最可能的意思是？', options: ['a center', 'a wall', 'a prison', 'a leader'], answer: 0, explain: '空格后 of art and culture 说明该城市是艺术与文化的中心或聚集地。' }
  ];

  const GUIDES = [
    {
      id: 'g-plan', title: '江西专升本备考总规划：三阶段推进法',
      tag: '备考规划',
      updated: '2026-12',
      source: '依据江西省教育考试院公开考试科目设置整理，政策以官方公告为准',
      body: [
        { h: '第一阶段 · 基础夯实（建议 8~12 周）', p: '目标是把公共课和专业课的知识点过一遍，形成完整框架。英语每天背 30~50 个核心词加一篇阅读；计算机基础以教材章节为单位推进；专业课以 C 语言、数据结构、数据库、操作系统、网络的教材为主。这一阶段不追求刷题量，重点是"见过、理解、能复述"。' },
        { h: '第二阶段 · 强化突破（建议 6~8 周）', p: '开始按章节刷题，配合错题本。英语转向真题阅读与写作模板；计算机基础做选择题与操作题专项；专业课以大题与程序设计题为主。每周至少一次整卷或半卷限时训练，模拟真实考试时间。' },
        { h: '第三阶段 · 冲刺复盘（建议 3~4 周）', p: '回归错题本与笔记，不再盲目刷新题。每三天一次全真模拟，严格按考试时间作息；专业课重点背诵高频考点与程序设计模板；英语背诵作文模板与作文素材。考前一周调整作息到考试时段，停止高难度新题。' },
        { h: '每日时间分配建议', list: ['记忆型任务（英语单词、专业课背诵）放早晨，精力最好', '逻辑型任务（数据结构、操作系统）放上午', '刷题与套卷训练放下午或晚上', '每天最后 10 分钟回顾当日错题，不要省掉这一步'] }
      ]
    },
    {
      id: 'g-flow', title: '江西专升本报名与考试全流程',
      tag: '流程',
      updated: '2026-12',
      source: '江西省教育考试院官网为唯一权威口径，链接见文末',
      body: [
        { h: '整体流程', list: ['关注江西省教育考试院官网通知公告与本省高校招生网', '按要求完成资格审核（部分院校要求上传材料或现场确认）', '网上报名：填写个人信息、选择报考院校与专业，上传照片', '缴费：按院校与专业规定的标准完成缴费', '打印准考证：多打印几份备用，考前核对考点信息', '参加考试：携带准考证、身份证及考试用品', '成绩查询与录取：关注成绩公布时间与院校录取公告'] },
        { h: '几个容易踩的坑', list: ['报考专业必须与本人专科专业对应或符合院校专业对照表要求，先查对照表再报名', '缴费成功才算报名完成，未缴费视为报名无效', '每名考生限报一个本科院校的一个专业，务必慎重', '照片规格、文件大小按系统提示执行，避免格式错误导致审核不通过'] },
        { h: '信息获取渠道', p: '江西省教育考试院（jxeea.cn）是政策发布的主渠道，各招生院校官网是专业课要求、参考书目、招生计划的权威来源。本站收录的信息均标注来源与时间，请在报名前到官方渠道再次核对。' }
      ]
    },
    {
      id: 'g-subject', title: '软件技术专业常见考试科目与考点分布',
      tag: '科目解析',
      updated: '2026-12',
      source: '综合历年江西专升本软件技术类考生复盘整理，具体科目以本人报考院校当年招生简章为准',
      body: [
        { h: '公共基础课', list: ['英语：词汇（约 2000 核心词）、语法（时态、从句、非谓语）、阅读、完形、写作', '计算机基础：计算机系统、进制与编码、Windows 与 Office、网络与信息安全'] },
        { h: '专业综合课常见范围', list: ['C 语言程序设计：数据类型、运算符、数组、指针、函数、结构体、文件', '数据结构：线性表、栈与队列、树与二叉树、图、查找、排序', '数据库：关系模型、SQL、范式、事务与并发', '操作系统：进程与线程、内存管理、文件管理、死锁', '计算机网络：分层模型、TCP/IP、IP 与子网、应用层协议'] },
        { h: '答题策略', p: '专业课客观题靠刷题覆盖全考点，主观题按"概念 + 特点 + 对比"三段式作答；程序设计题先写清思路再写代码，保留输入输出部分。英语作文提前准备开头、过渡、结尾三套句式，考场上替换关键词即可。' }
      ]
    },
    {
      id: 'g-method', title: '错题本怎么用才有效果',
      tag: '学习方法',
      updated: '2026-12',
      source: '学习方法总结',
      body: [
        { h: '记什么', p: '只记"为什么错"，不抄整道题。三个字段就够：考查的知识点、我的错误原因、正确的判断依据。' },
        { h: '错误原因分类', list: ['概念不清：回去重读对应知识点笔记', '记错：把易混淆的做对比表格', '看错题：训练审题，先圈关键词再作答', '算错/写错：限时重做一遍同类题'] },
        { h: '复习节奏', p: '同一道错题在答对之前会出现多次：当天、次日、第 4 天、第 7 天、第 15 天。本站的错题复习就是按这个间隔自动安排的，不需要自己排期。' }
      ]
    },
    {
      id: 'g-morning', title: '在职/在校生每日时间管理模板',
      tag: '时间管理',
      updated: '2026-12',
      source: '通用模板，可按自身课程安排调整',
      body: [
        { h: '在读生模板（有课）', list: ['早 7:00-7:40：英语单词（记忆型任务最重）', '午休 12:40-13:10：专业课笔记回顾', '晚 19:00-20:30：专业课刷题 + 订正', '晚 20:40-21:20：计算机基础章节练习', '睡前 10 分钟：看当天错题'] },
        { h: '碎片时间用法', p: '排队、走路、等课这些零散时间只做复习型任务：背单词、翻错题、听知识点回顾，不要开新内容。' },
        { h: '每周复盘 20 分钟', p: '看完成率、正确率、错题分布，把下一周任务量调到上周实际能完成的基础上再加 10%。计划做不完通常不是不努力，是任务排太满。' }
      ]
    },
    {
      id: 'g-mind', title: '备考心态与身体状态管理',
      tag: '心态',
      updated: '2026-12',
      source: '通用建议',
      body: [
        { h: '把大目标切小', p: '"上岸"太抽象，"今天刷 30 道数据结构题"才可执行。焦虑多半来自目标太远和进度不清，用本站的每日任务把注意力拉回当下。' },
        { h: '别用别人的进度当尺子', p: '同为专科起点，有人基础好有人刚开始。按自己的正确率曲线调整，不要被网上的进度对比打乱节奏。' },
        { h: '身体是底盘', list: ['每天 7 小时以上睡眠，记忆力在睡眠中巩固', '每周至少 3 次 30 分钟以上运动', '备考期不建议熬夜补进度，第二天效率下降更亏', '考前一周不碰新难题，保持手感即可'] }
      ]
    },
    {
      id: 'g-list', title: '考前物品清单与考场注意事项',
      tag: '考场',
      updated: '2026-12',
      source: '按通用考务要求整理，具体以准考证背面说明为准',
      body: [
        { h: '必带物品', list: ['居民身份证原件（与报名信息一致）', '准考证（建议多打印 2~3 份）', '2B 铅笔、0.5mm 黑色签字笔、橡皮、直尺、圆规', '计算器（按考场规定，部分考场不允许使用）', '透明文具袋', '考试当天穿宽松衣物，金属纽扣、拉链尽量避免'] },
        { h: '注意事项', list: ['提前一天看考点位置与路线，规划好到考时间', '开考前 30 分钟到考场，完成安检与证件核验', '答题前先填姓名与准考证号，核对条形码', '机读卡用 2B 铅笔填涂，改错要用橡皮擦干净', '手机等通讯设备必须关机并存放指定位置'] }
      ]
    },
    {
      id: 'g-apply', title: '志愿填报与院校选择思路',
      tag: '志愿',
      updated: '2026-12',
      source: '填报前请以江西省教育考试院与各院校当年招生简章为准',
      body: [
        { h: '先筛后选', list: ['第一步：确认本人专科专业可报哪些本科专业，查专业对照表', '第二步：在可报专业中列出目标院校，核对招生计划人数', '第三步：参考近三年录取分数线与专业录取位次', '第四步：结合自身分数预估与院校投档线的差距，选"冲、稳、保"各若干'] },
        { h: '几个判断原则', list: ['分数线看位次比看绝对分更有参考意义', '招生计划少的专业波动大，慎选', '优先选择招生人数多、专业实力与就业匹配院校', '服从专业调剂能降低退档风险，但需了解调剂规则'] },
        { h: '注意', p: '每年招生政策和计划都会调整，院校名称、专业代码、招生人数、学费都要以当年官方文件为准。' }
      ]
    }
  ];

  const SCHOOLS = [
    { name: '南昌航空大学', city: '南昌', type: '公办本科', majors: '软件工程、计算机科学与技术等', note: '江西省内"双一流"建设高校，理工类热门院校之一' },
    { name: '江西理工大学', city: '赣州', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '工科特色鲜明，IT 类专业在省内认可度较高' },
    { name: '南昌大学', city: '南昌', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '江西省"双一流"建设高校，招生批次与专业计划需逐年核对' },
    { name: '江西师范大学', city: '南昌', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '师范类院校，师范方向与计算机类专业并行招生' },
    { name: '江西财经大学', city: '南昌', type: '公办本科', majors: '信息管理与信息系统、软件工程等', note: '财经类特色，IT 与信息管理方向兼顾' },
    { name: '华东交通大学', city: '南昌', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '江西省属重点建设高校，交通与轨道特色' },
    { name: '江西农业大学', city: '南昌', type: '公办本科', majors: '计算机科学与技术、信息与计算科学等', note: '农林院校，信息化相关专业可关注' },
    { name: '江西中医药大学', city: '南昌', type: '公办本科', majors: '计算机科学与技术、信息管理与信息系统等', note: '医药类院校，信息技术岗位方向需按就业规划选择' },
    { name: '南昌工程学院', city: '南昌', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '省内本科院校，师范与工程并重' },
    { name: '江西科技师范大学', city: '南昌', type: '公办本科', majors: '软件工程、计算机科学与技术等', note: '软件与信息技术类专业方向明确，适合专攻软件类' },
    { name: '九江学院', city: '九江', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '办学层次较早的省属综合院校' },
    { name: '上饶师范学院', city: '上饶', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '师范类院校，理科与信息技术专业招生' },
    { name: '赣南师范大学', city: '赣州', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '江西省属师范大学，IT 类专业近年关注度上升' },
    { name: '景德镇陶瓷大学', city: '景德镇', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '行业特色院校，同时招收信息技术类专业' },
    { name: '萍乡学院', city: '萍乡', type: '公办本科', majors: '计算机科学与技术、软件工程等', note: '地方本科院校，报考门槛相对友好' },
    { name: '南昌职业大学', city: '南昌', type: '公办本科', majors: '软件工程技术、大数据技术等', note: '职业本科类院校，实践与技能培养导向明显' },
    { name: '南昌工学院', city: '南昌', type: '民办本科', majors: '软件工程、计算机科学与技术等', note: '民办本科，学费与办学条件需自行评估' },
    { name: '南昌理工学院', city: '南昌', type: '民办本科', majors: '软件工程、计算机科学与技术等', note: '民办本科院校，注意核对当年招生计划' },
    { name: '南昌交通学院', city: '南昌', type: '民办本科', majors: '软件工程、计算机科学与技术等', note: '民办本科，交通与工程类背景' },
    { name: '江西科技学院', city: '南昌', type: '民办本科', majors: '软件工程、计算机科学与技术等', note: '民办本科院校，IT 专业办学规模较大' }
  ];

  const OFFICE_TIPS = [
    { t: '每日固定动作', d: '打开首页看今日任务 → 逐项完成 → 睡前看错题。顺序固定能省掉每天的决策成本。' },
    { t: '计时建议', d: '单个任务按 25 分钟 + 5 分钟休息为一个番茄，长任务拆成两个番茄再开始。' },
    { t: '周末加练', d: '周末安排一次半卷或整卷限时模拟，其余时间仍按科目补短板。' },
    { t: '别囤任务', d: '昨天没完成的任务，最多顺延 1~2 项，其余直接删除，不要滚雪球。' }
  ];

  return { SUBJECTS, CHAPTERS, NOTES, QUESTIONS, GUIDES, SCHOOLS, OFFICE_TIPS };
})();
