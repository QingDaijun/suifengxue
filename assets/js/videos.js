/* 学习视频资源：B 站课程清单
 * 所有 BV 号与链接均已实际抓取核对（2026-12-07）
 * 用户指定：英语看刘晓燕，数学看宋浩，政治与信息技术自行安排
 */
window.VIDEOS = (function () {

  const UP = {
    liu: {
      name: '刘晓艳（考研英语晓燕 / 晓艳教英语）',
      space: 'https://space.bilibili.com/1497463202',
      spaceAlt: 'https://space.bilibili.com/1987051821',
      fans: '400 万+',
      style: '谐音联记 + 词根词缀，主打应试技巧与解题方法',
      note: '另著有《专升本英语就这样解题》（东北师范大学出版社），书课配套。'
    },
    song: {
      name: '宋浩老师官方',
      space: 'https://space.bilibili.com/66607740',
      fans: '500 万+',
      style: '从初中数学衔接起讲，风趣幽默，板书清晰，零基础友好',
      note: '《高等数学》全程教学视频 2.0 版播放量破亿；配套《高等数学 750 题》上下册。'
    }
  };

  /* ---------- 英语（刘晓艳） ---------- */
  const ENGLISH = [
    {
      bv: 'BV1cRao6yEPT',
      title: '27年全新版专升本英语全程班',
      series: '2027 专升本英语全程班',
      minutes: 0,
      stage: '全程',
      tag: '主课',
      desc: '刘晓艳 27 年新版专升本英语全程班，含单词、语法、阅读、完形、写作翻译，附讲义。',
      why: '这是刘晓艳专为专升本做的系统课，2027 考季版本，和你的考试年份对得上。主课入口。'
    },
    {
      bv: 'BV12UDNBQEMS',
      title: '专升本单词精讲带背',
      series: '专升本课程精讲（单词+语法+解题）',
      minutes: 1538,
      stage: '全程',
      tag: '单词',
      desc: '按词根词缀分组的专升本核心词汇精讲，配合带背。',
      why: '官方合集「专升本课程精讲」第 1 集。词汇是英语的地基，每天固定听 1-2 集效果最好。'
    },
    {
      bv: 'BV1QcEv6PEzK',
      title: '专升本语法精讲',
      series: '专升本课程精讲（单词+语法+解题）',
      minutes: 1199,
      stage: '全程',
      tag: '语法',
      desc: '专升本语法体系精讲，从词性到各类从句。',
      why: '官方合集第 2 集。专升本语法比考研简单，先过完这本再考虑长难句。'
    },
    {
      bv: 'BV1H4Ej6eEiA',
      title: '阅读精讲做题技巧带练',
      series: '专升本阅读',
      minutes: 0,
      stage: '强化',
      tag: '阅读',
      desc: '专升本阅读理解精讲，含定位技巧与带练。',
      why: '阅读占英语分值大头，这个视频边讲方法边带练，比只看书效率高。'
    },
    {
      bv: 'BV1JnquBnEwp',
      title: '题型方法与精讲丨高效解题',
      series: '专升本解题',
      minutes: 0,
      stage: '强化',
      tag: '技巧',
      desc: '各题型解题方法与精讲，覆盖完形、选词填空、翻译、写作。',
      why: '刘晓燕的强项就是"方法论 + 视频带练"。基础打完看这个。'
    },
    {
      bv: 'BV145dhBzERB',
      title: '做题方法精讲｜得分有方法',
      series: '专升本解题',
      minutes: 0,
      stage: '冲刺',
      tag: '技巧',
      desc: '专升本英语各题型的得分方法论。',
      why: '考前两周再刷一遍，把答题套路固化成本能反应。'
    },
    {
      bv: 'BV1wWJX6TEP3',
      title: '专升本单词精讲 | 25天带你搞定专升本词汇',
      series: '专升本词汇',
      minutes: 0,
      stage: '全程',
      tag: '单词',
      desc: '25 天计划版专升本词汇精讲。',
      why: '如果自学没动力，跟这个 25 天打卡节奏走就行。'
    },
    {
      bv: 'BV1xLm1BdESg',
      title: '专升本单词精讲丨词以群记',
      series: '专升本词汇',
      minutes: 0,
      stage: '全程',
      tag: '单词',
      desc: '词以群记系列专升本词汇，用谐音和联想成组记忆。',
      why: '刘晓艳的招牌记忆法。适合记不住单词的人，比死记硬背快得多。'
    },
    {
      bv: 'BV1eC1WBgE2G',
      title: '四六级、考研丨英语语法零基础急速通关',
      series: '语法通用',
      minutes: 1462,
      stage: '基础',
      tag: '语法',
      desc: '英语语法零基础通关课，覆盖全部基础语法。',
      why: '语法底子特别薄的话先用这个过一遍，再上专升本语法精讲。'
    },
    {
      bv: 'BV1DJmMBtEDQ',
      title: '四六级考前急救！阅读理解怎么做？',
      series: '考前急救',
      minutes: 151,
      stage: '冲刺',
      tag: '阅读',
      desc: '阅读理解做题方法急救课，传统阅读、长篇阅读、选词填空。',
      why: '短视频，考前随时能看，适合查漏补缺。'
    },
    {
      bv: 'BV1TsmbB1E7P',
      title: '四六级考前急救！各题型的做题技巧',
      series: '考前急救',
      minutes: 1862,
      stage: '冲刺',
      tag: '技巧',
      desc: '写作、听力、阅读、翻译各题型做题技巧。',
      why: '写作和翻译的模板套路都在这，30 分钟能过一遍。'
    }
  ];

  /* ---------- 高等数学（宋浩） ---------- */
  const MATH = [
    {
      bv: 'BV1Vey8zqEP8',
      title: '2027 宋浩专升本数学全程班',
      series: '2027 专升本数学全程班',
      minutes: 0,
      stage: '全程',
      tag: '主课',
      desc: '宋浩 2027 年专升本数学全程班，含基础精讲与冲刺。',
      why: '正对应你 2027 年的考季。宋浩的专升本课专门按专升本大纲讲，不掺线代和概率论。'
    },
    {
      bv: 'BV1husGzwEtZ',
      title: '【2027届】专升本高等数学全程班',
      series: '2027 届专升本高数',
      minutes: 6238,
      stage: '全程',
      tag: '主课',
      desc: '2027 届专升本高等数学全程班，已完结，103 小时。',
      why: '系统班版本，从函数概念一路讲到积分。适合从头到尾打地基。'
    },
    {
      bv: 'BV1Up4y1Y76a',
      title: '【专升本高等数学】基础全程班',
      series: '基础全程班',
      minutes: 2843,
      stage: '基础',
      tag: '基础',
      desc: '专升本高数基础全程班，专转本专接本通用，47 小时。',
      why: '零基础友好，从初中数学补起。专科生高数断层的话，这个先看。'
    },
    {
      bv: 'BV1Wr316wEsE',
      title: '宋浩专升本真题精讲全套课程',
      series: '真题精讲',
      minutes: 0,
      stage: '冲刺',
      tag: '真题',
      desc: '专升本真题精讲全套。',
      why: '真题是唯一可靠的命题方向。基础学完必须过这一遍。'
    },
    {
      bv: 'BV1nV4y1H7wj',
      title: '专升本数学基础精讲',
      series: '基础精讲',
      minutes: 0,
      stage: '基础',
      tag: '基础',
      desc: '专升本数学基础精讲系列。',
      why: '配合全程班做单点补漏，哪节不会点哪节。'
    },
    {
      bv: 'BV1ZNTz6oEvk',
      title: '宋浩专升本数学全套',
      series: '全套合集',
      minutes: 0,
      stage: '全程',
      tag: '合集',
      desc: '宋浩专升本数学全套合集。',
      why: '一次性打包，不用在主页里翻。'
    },
    {
      bv: 'BV1SksB6sES1',
      title: '宋浩专升本高数系统课配套同步练习题库',
      series: '配套题库',
      minutes: 0,
      stage: '全程',
      tag: '题库',
      desc: '配套课程的系统课同步练习题库。',
      why: '看课必配题。这套题库正好对应视频进度，一课一练。'
    },
    {
      bv: 'BV1CAxaeHEeH',
      title: '《高等数学》全程教学视频 2.0 版',
      series: '大学数学',
      minutes: 6499,
      stage: '全程',
      tag: '经典',
      desc: '宋浩高数全程教学视频 2.0 版，播放量破亿，108 小时。',
      why: '经典中的经典。专升本考纲不覆盖的部分（级数、多重积分）可以跳过，按考纲选择性看。'
    },
    {
      bv: 'BV193JS62EPF',
      title: '《高等数学》教学视频 3.0 版',
      series: '大学数学',
      minutes: 1580,
      stage: '全程',
      tag: '经典',
      desc: '宋浩高数教学视频 3.0 版，26 小时。',
      why: '比 2.0 版更新、讲法更紧凑。可以作为 2.0 版的替代，同样按考纲选择性看。'
    },
    {
      bv: 'BV1Pr4Pe1EW6',
      title: '高等数学上册 750 题',
      series: '750 题',
      minutes: 0,
      stage: '强化',
      tag: '题库',
      desc: '高等数学上册精选 750 题，宋浩主编。',
      why: '配套图书已出版。上册覆盖极限、导数、微分，正好是你考纲的前半段。'
    },
    {
      bv: 'BV15s421u7vS',
      title: '高等数学下册 750 题',
      series: '750 题',
      minutes: 0,
      stage: '强化',
      tag: '题库',
      desc: '高等数学下册精选 750 题，宋浩主编。',
      why: '下册覆盖积分、微分方程，对应考纲后半段。'
    },
    {
      bv: 'BV1H7S9B5ENL',
      title: '高等数学（下册）期末必做题',
      series: '750 题',
      minutes: 0,
      stage: '冲刺',
      tag: '题库',
      desc: '高等数学下册期末必做题精选。',
      why: '冲刺期只刷必做题，题量小、命中率高。'
    },
    {
      bv: 'BV151sH6EEn8',
      title: '高等数学同济八版上下册精讲及课后习题讲解',
      series: '同济精讲',
      minutes: 0,
      stage: '基础',
      tag: '基础',
      desc: '同济八版上下册精讲与课后习题逐题讲解，标注适合 0 基础与专升本。',
      why: '另一个视角的精讲，适合 2.0 版某些知识点没听懂时换人讲一遍。'
    }
  ];

  /* ---------- 政治与信息技术：用户自选，给检索入口而非固定课程 ---------- */
  const SELF_STUDY = [
    {
      subject: 'zhengzhi',
      title: '政治（自行安排）',
      desc: '按官方考纲四块走：马原、毛概与新时代思想、思修法治、时政。',
      channels: [
        { name: '徐涛考研政治（马原+毛概串讲讲得最省时）', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('徐涛 考研政治 马原 毛概') },
        { name: '肖秀荣考研政治（1000题 + 四套卷选择题刷题）', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('肖秀荣 1000题 政治') },
        { name: '腿姐技巧班（选择题技巧，考前刷）', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('腿姐 技巧班 选择题技巧') },
        { name: '逐字稿版时政（当年 12 个月要闻汇总）', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('时政 逐字稿 汇总 考研 政治') }
      ],
      tip: '政治不需要长期跟课。建议：前期只听马原和毛概的理解课（这两块需要理解），新时代思想和思修法治直接背讲义，100% 押题在冲刺期集中背。省下来的时间给高数。'
    },
    {
      subject: 'comp',
      title: '信息技术（自行安排）',
      desc: '知识点固定、题型固定，属于突击效率最高的一科。',
      channels: [
        { name: '专升本信息技术考纲逐章讲解', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('专升本 信息技术 考纲') },
        { name: 'WPS / Office 2021 版操作演示（操作题必看）', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('WPS Office 2021 基础操作 教程') },
        { name: '计算机基础 + 网络 + 信息安全速通', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('专升本 计算机基础 网络 信息安全 速成') },
        { name: '计算机二级 MS Office 教程（操作题底层技能）', url: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent('计算机二级 MS Office 教程') }
      ],
      tip: '信息技术的提分性价比最高：选择题占比大、知识点固定、最后一个月突击也来得及。操作题一定要动手做一遍，光看视频没用。'
    }
  ];

  /* ---------- 观看记录 ---------- */
  function totalMinutes(list) {
    return list.reduce(function (s, v) { return s + (v.minutes || 0); }, 0);
  }

  function fmtMin(m) {
    if (!m) return '时长未标';
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return h ? (h + ' 小时' + (mm ? ' ' + mm + ' 分' : '')) : (mm + ' 分钟');
  }

  /* ---------- 学习计划与视频的搭配建议 ---------- */
  const PLAN = [
    { phase: '第 1 阶段 · 基础夯实', weeks: '8~12 周', focus: '高数打地基，英语过单词语法', videos: ['BV1Up4y1Y76a', 'BV12UDNBQEMS', 'BV1QcEv6PEzK'], detail: '每天高数看 1 集（对应当天任务章节），英语单词带背 1 集 + 语法隔天 1 集。政治此阶段只听理解课。' },
    { phase: '第 2 阶段 · 强化突破', weeks: '6~8 周', focus: '高数专题 + 英语阅读真题', videos: ['BV1Vey8zqEP8', 'BV1H4Ej6eEiA', 'BV1JnquBnEwp', 'BV1Pr4Pe1EW6'], detail: '高数跟着全程班主线过，同时刷 750 题上册。英语开始做真题阅读 + 跟阅读精讲。信息技术进入操作题实操。' },
    { phase: '第 3 阶段 · 冲刺复盘', weeks: '3~4 周', focus: '真题 + 技巧固化', videos: ['BV1Wr316wEsE', 'BV145dhBzERB', 'BV1H7S9B5ENL', 'BV1TsmbB1E7P'], detail: '高数只刷真题和必做题；英语过一遍技巧课把模板背熟；政治集中背时政和押题；信息技术刷题库。' }
  ];

  return {
    UP: UP,
    ENGLISH: ENGLISH,
    MATH: MATH,
    SELF_STUDY: SELF_STUDY,
    PLAN: PLAN,
    totalMinutes: totalMinutes,
    fmtMin: fmtMin
  };
})();
