/* 视频课程页：把 B 站课程接进每日学习 */
window.VideoView = (function () {
  const V = window.Views;
  const VD = window.VIDEOS;
  const S = window.Store;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let tab = 'math';

  function link(bv) { return 'https://www.bilibili.com/video/' + bv; }

  /* ---------- 视频卡片 ---------- */
  function card(v, subject) {
    const color = subject === 'math' ? '#1f9d55' : '#2f6feb';
    let html = '<div class="card" style="box-shadow:none;padding:15px 16px">';
    html += '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">';
    html += '<div style="min-width:0">';
    html += '<div class="list-title" style="margin-bottom:4px">' + esc(v.title) + '</div>';
    html += '<div class="list-meta"><span class="chip">' + esc(v.series) + '</span>';
    if (v.minutes) html += '<span>' + esc(VD.fmtMin(v.minutes)) + '</span>';
    html += '<span class="chip" style="background:' + color + '22;color:' + color + '">' + esc(v.stage) + '</span>';
    html += '</div></div>';
    html += '<span class="chip chip-accent">' + esc(v.tag) + '</span>';
    html += '</div>';
    html += '<div class="list-desc" style="margin-top:8px">' + esc(v.desc) + '</div>';
    html += '<div class="source-note" style="margin-top:10px"><b>怎么用</b>：' + esc(v.why) + '</div>';
    html += '<div class="btn-row" style="margin-top:12px">';
    html += '<a class="btn btn-sm btn-primary" href="' + link(v.bv) + '" target="_blank" rel="noopener">去 B 站看</a>';
    html += '<button class="btn btn-sm" data-action="copy-link" data-bv="' + esc(v.bv) + '">复制链接</button>';
    html += '<button class="btn btn-sm" data-action="mark-video" data-bv="' + esc(v.bv) + '">标记已看</button>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  /* ---------- 老师卡 ---------- */
  function teacherCard(up, color) {
    return '<div class="card" style="border-left:3px solid ' + color + '">';
    return '</div>';
  }

  /* ---------- 各标签 ---------- */
  function mathView() {
    const up = VD.UP.song;
    let html = '';
    html += '<div class="card"><div class="card-head"><div>';
    html += '<h3 class="card-title">' + esc(up.name) + '</h3>';
    html += '<div class="list-meta"><span>' + esc(up.fans) + ' 粉丝</span><span>' + esc(up.style) + '</span></div>';
    html += '</div><div class="btn-row"><a class="btn btn-sm" href="' + esc(up.space) + '" target="_blank" rel="noopener">打开主页</a></div></div>';
    html += '<div class="source-note"><b>课程特色</b>：' + esc(up.note) + '<br>' +
      '<b>给你的建议</b>：先看「专升本高等数学基础全程班」补初中数学和高数断层处，再进「2027 专升本数学全程班」主线。' +
      '宋浩的高数课覆盖到线代、概率论、数学分析，<b>专升本考纲不需要</b>，按本站「考试科目 → 高等数学考纲」六大模块选择性看，别从头硬啃 108 小时。</div>';
    html += '</div>';

    const main = VD.MATH.filter(function (v) { return v.tag === '主课'; });
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">先看这两门</h3>' +
      '<p class="card-sub">专升本专线，与你的考季最匹配</p></div></div><div class="grid grid-2">';
    main.forEach(function (v) { html += card(v, 'math'); });
    html += '</div></div>';

    const base = VD.MATH.filter(function (v) { return v.stage === '基础' && v.tag !== '主课'; });
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">基础补漏</h3>' +
      '<p class="card-sub">高数断层、初中衔接</p></div></div><div class="grid grid-2">';
    base.forEach(function (v) { html += card(v, 'math'); });
    html += '</div></div>';

    const exam = VD.MATH.filter(function (v) { return v.stage === '强化' || v.stage === '冲刺'; });
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">刷题与冲刺</h3>' +
      '<p class="card-sub">配套题库、必做题、真题</p></div></div><div class="grid grid-2">';
    exam.forEach(function (v) { html += card(v, 'math'); });
    html += '</div></div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">大学高数经典课（选择性看）</h3>' +
      '<p class="card-sub">播放量破亿，但超出专升本考纲，按需取用</p></div></div><div class="grid grid-2">';
    VD.MATH.filter(function (v) { return v.tag === '经典'; }).forEach(function (v) { html += card(v, 'math'); });
    html += '</div></div>';

    return html;
  }

  function englishView() {
    const up = VD.UP.liu;
    let html = '';
    html += '<div class="card"><div class="card-head"><div>';
    html += '<h3 class="card-title">' + esc(up.name) + '</h3>';
    html += '<div class="list-meta"><span>' + esc(up.fans) + ' 粉丝</span><span>' + esc(up.style) + '</span></div>';
    html += '</div><div class="btn-row"><a class="btn btn-sm" href="' + esc(up.space) + '" target="_blank" rel="noopener">打开主页</a></div></div>';
    html += '<div class="source-note"><b>配套教材</b>：' + esc(up.note) + '<br>' +
      '<b>给你的建议</b>：专升本就看她专栏里的「专升本课程精讲」合集（单词 + 语法 + 解题），' +
      '不要去追考研英语——考研考纲比专升本大得多，专升本考的是语法、阅读、完形、写作，' +
      '不需要背考研核心词。词汇建议配合本书的默写本。</div>';
    html += '</div>';

    const main = VD.ENGLISH.filter(function (v) { return v.tag === '主课'; });
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">主课</h3>' +
      '<p class="card-sub">27 年新版专升本全程班</p></div></div><div class="grid grid-2">';
    main.forEach(function (v) { html += card(v, 'eng'); });
    html += '</div></div>';

    const groups = [
      { stage: '全程', title: '全程跟学', sub: '词汇与语法是地基' },
      { stage: '强化', title: '强化提升', sub: '阅读与解题方法' },
      { stage: '冲刺', title: '冲刺急救', sub: '考前快速过一遍' },
      { stage: '基础', title: '零基础补充', sub: '语法底子薄先看这个' }
    ];
    groups.forEach(function (g) {
      const list = VD.ENGLISH.filter(function (v) { return v.stage === g.stage && v.tag !== '主课'; });
      if (!list.length) return;
      html += '<div class="card"><div class="card-head"><div><h3 class="card-title">' + esc(g.title) + '</h3>' +
        '<p class="card-sub">' + esc(g.sub) + '</p></div></div><div class="grid grid-2">';
      list.forEach(function (v) { html += card(v, 'eng'); });
      html += '</div></div>';
    });

    return html;
  }

  function selfView() {
    let html = '';
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">政治与信息技术：自行安排</h3>' +
      '<p class="card-sub">这两科不指定老师，下面是按考纲整理的检索入口</p></div></div>';
    html += '<div class="source-note"><b>为什么这两科不给你指定课</b>：政治理解类和信息技术突击类视频太多了，' +
      '与其给你塞一个不确定合不合你口味的，不如给检索入口，你自己选一个能听下去的反而快。' +
      '但备考策略给你定死了，照做就行。</div></div>';

    VD.SELF_STUDY.forEach(function (s) {
      html += '<div class="card"><div class="card-head"><div>';
      html += '<h3 class="card-title">' + esc(s.title) + '</h3>';
      html += '<div class="list-desc" style="margin-top:4px">' + esc(s.desc) + '</div>';
      html += '</div></div>';
      html += '<div class="list">';
      s.channels.forEach(function (c) {
        html += '<div class="list-item"><div class="list-main">';
        html += '<div class="list-title">' + esc(c.name) + '</div>';
        html += '</div><div class="btn-row"><a class="btn btn-sm" href="' + esc(c.url) + '" target="_blank" rel="noopener">去搜</a></div></div>';
      });
      html += '</div>';
      html += '<div class="source-note" style="margin-top:14px"><b>备考策略</b>：' + esc(s.tip) + '</div>';
      html += '</div>';
    });

    return html;
  }

  function planView() {
    let html = '';
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">视频课与学习阶段怎么配</h3>' +
      '<p class="card-sub">每个阶段该开哪门课、每天看几集</p></div></div>';
    VD.PLAN.forEach(function (p, i) {
      html += '<div style="padding:16px 0;border-bottom:1px solid var(--border)">';
      html += '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">';
      html += '<span style="width:22px;height:22px;border-radius:50%;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px">' + (i + 1) + '</span>';
      html += '<span class="list-title">' + esc(p.phase) + '</span>';
      html += '<span class="chip">' + esc(p.weeks) + '</span>';
      html += '<span class="chip chip-accent">' + esc(p.focus) + '</span>';
      html += '</div>';
      html += '<div class="list-desc" style="margin-bottom:10px">' + esc(p.detail) + '</div>';
      html += '<div class="tag-row">';
      p.videos.forEach(function (bv) {
        const all = VD.MATH.concat(VD.ENGLISH);
        const v = all.find(function (x) { return x.bv === bv; });
        if (!v) return;
        html += '<a class="chip chip-accent" href="' + link(bv) + '" target="_blank" rel="noopener">' + esc(v.title) + '</a>';
      });
      html += '</div></div>';
    });
    html += '</div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">看视频的三个纪律</h3></div></div>';
    html += '<div class="list">';
    [
      { t: '看完必做题', d: '每看 1 集高数，立刻做对应的 750 题或本站章节练习。裸看视频不做题，三个月后等于没看。' },
      { t: '倍速是双刃剑', d: '1.5 倍速看概念，1 倍速看例题讲解，遇到听不懂的地方立刻暂停重看，不要拖进度。' },
      { t: '视频不占整块时间', d: '把 40 分钟拆成两个 20 分钟塞进课间和睡前，别一次刷两小时视频然后一整天不碰笔。' }
    ].forEach(function (x) {
      html += '<div class="list-item"><div class="list-main"><div class="list-title">' + esc(x.t) + '</div>' +
        '<div class="list-desc">' + esc(x.d) + '</div></div></div>';
    });
    html += '</div></div>';
    return html;
  }

  function render() {
    let html = '<div class="tabs" style="margin-bottom:18px">';
    [['math', '高等数学 · 宋浩'], ['english', '英语 · 刘晓艳'], ['self', '政治与信息技术'], ['plan', '阶段搭配']].forEach(function (t) {
      html += '<button class="' + (tab === t[0] ? 'active' : '') + '" data-action="video-tab" data-v="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div>';
    if (tab === 'math') return html + mathView();
    if (tab === 'english') return html + englishView();
    if (tab === 'self') return html + selfView();
    return html + planView();
  }

  return {
    render: render,
    setTab: function (t) { tab = t; }
  };
})();
