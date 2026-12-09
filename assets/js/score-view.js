/* 分数线模块视图：省控线趋势 + 院校录取分 + 目标分测算 */
window.ScoreView = (function () {
  const S = window.Store;
  const SC = window.SCORES;
  const D = window.DATA;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 未手动切换过类别时，跟随用户在资料库/个人中心选择的招考类别
  let catTouched = false;
  let cat = 'gongli';
  let tab = 'line';

  function currentCat() {
    if (!catTouched && window.S && S.major && S.major()) return S.major().id;
    return cat;
  }

  /* ================= 省控线 ================= */
  function linesView() {
    cat = currentCat();
    const cur = SC.lineOf(2026, cat);
    const tr = SC.trend(cat);
    const max = Math.max.apply(null, tr.map(function (l) { return l.score; }));
    const min = Math.min.apply(null, tr.map(function (l) { return l.score; }));

    let html = '';

    // 顶部概览
    html += '<div class="grid grid-4" style="margin-bottom:16px">';
    html += '<div class="stat"><div class="stat-label">2026 省控线（' + esc(SC.catName(cat)) + '）</div>' +
      '<div class="stat-value">' + (cur ? cur.score : '—') + '<small>分</small></div>' +
      '<div class="stat-hint">总分 ' + (cur ? cur.total : 450) + ' 分制</div></div>';
    const diff = tr.length >= 2 ? tr[tr.length - 1].score - tr[tr.length - 2].score : 0;
    html += '<div class="stat"><div class="stat-label">较 2025 年</div>' +
      '<div class="stat-value" style="color:' + (diff > 0 ? 'var(--warn)' : (diff < 0 ? 'var(--ok)' : 'var(--text)')) + '">' +
      (diff > 0 ? '+' : '') + diff + '<small>分</small></div>' +
      '<div class="stat-hint">' + (diff > 0 ? '上涨' : (diff < 0 ? '回落' : '持平')) + '</div></div>';
    html += '<div class="stat"><div class="stat-label">近 5 年区间</div>' +
      '<div class="stat-value">' + min + '–' + max + '<small>分</small></div>' +
      '<div class="stat-hint">理工类波动较小</div></div>';
    html += '<div class="stat"><div class="stat-label">征集志愿底线</div>' +
      '<div class="stat-value">180<small>分</small></div>' +
      '<div class="stat-hint">逐分降档但不低于 180</div></div>';
    html += '</div>';

    // 趋势图
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">' + esc(SC.catName(cat)) + '省控线逐年走势</h3>' +
      '<p class="card-sub">2022 年起为 450 分制，2021 及以前口径不同不可直接比较</p></div>' +
      '<div class="seg" data-seg="score-cat">';
    SC.CATEGORIES.forEach(function (c) {
      html += '<button class="' + (cat === c.id ? 'active' : '') + '" data-action="score-cat" data-v="' + esc(c.id) + '">' + esc(c.name.replace('类', '')) + '</button>';
    });
    html += '</div></div>';

    html += '<div style="display:flex;align-items:flex-end;gap:14px;height:190px;padding:10px 4px 0">';
    tr.forEach(function (l) {
      const h = Math.round((l.score / max) * 150);
      const isCur = l.year === 2026;
      html += '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end">';
      html += '<div style="font-size:12px;color:var(--text);font-weight:500">' + l.score + '</div>';
      html += '<div style="width:100%;max-width:64px;height:' + h + 'px;background:' + (isCur ? 'var(--accent)' : 'var(--accent-2)') + ';opacity:' + (isCur ? '1' : '.45') + ';border-radius:6px 6px 0 0"></div>';
      html += '<div style="font-size:11.5px;color:var(--text-3)">' + l.year + '</div>';
      html += '</div>';
    });
    html += '</div>';
    html += '<div class="source-note"><b>口径提醒</b>：2022 年起江西实行 9 大类全省统一命题、450 分制，这五年的数据可以直接横向比较。' +
      '2021 年及以前只公布单科线（2021 公共基础科目 85 分，2020 英语文理类 40 分），且专业课由各校自命题，跨年比分数没有意义。</div>';
    html += '</div>';

    // 完整表格
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">九年大类完整对照表</h3>' +
      '<p class="card-sub">全部为江西省教育考试院官网公告原文数据</p></div></div>';
    html += '<div style="overflow-x:auto"><table class="data-table"><thead><tr><th>年份</th>';
    SC.CATEGORIES.forEach(function (c) {
      html += '<th' + (c.id === 'gongli' ? ' class="hl"' : '') + '>' + esc(c.name) + '</th>';
    });
    html += '<th>公告日期</th><th>来源</th></tr></thead><tbody>';
    SC.years().forEach(function (y) {
      html += '<tr><td class="yr">' + y + '</td>';
      SC.CATEGORIES.forEach(function (c) {
        const l = SC.lineOf(y, c.id);
        html += '<td' + (c.id === 'gongli' ? ' class="hl"' : '') + '>' + (l ? l.score : '—') + '</td>';
      });
      const any = SC.lineOf(y, 'gongli');
      html += '<td>' + (any ? any.publish : '') + '</td>';
      html += '<td>' + (any ? '<a href="' + esc(any.url) + '" target="_blank" rel="noopener">官网</a>' : '') + '</td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="source-note"><b>2020 / 2021 为单科线口径</b>：2021 年 6 月 15 日公告公布公共基础科目最低控制分数线 85 分，' +
      '专项计划与"未来工匠培育计划"不得低于 60 分；2020 年 7 月 17 日公告公布英语科目最低控制分数线：外语类 60 分、文理类 40 分、艺术体育类 30 分。' +
      '这两年都没有大类总分线。</div>';
    html += '</div>';

    return html;
  }

  /* ================= 考试科目结构 ================= */
  function subjectView() {
    const st = SC.EXAM_STRUCTURE;
    const cur = st[0];

    let html = '';
    html += '<div class="card" style="border-left:3px solid var(--accent)"><div class="card-head">' +
      '<div><h3 class="card-title">' + cur.year + ' 年考试科目结构（当前口径）</h3>' +
      '<p class="card-sub">来自《江西省' + cur.year + '年普通高校专升本考试招生工作的通知》</p></div></div>';

    html += '<div class="grid grid-2" style="gap:12px">';
    html += '<div class="card" style="box-shadow:none"><div class="list-title" style="margin-bottom:6px">公共基础课 · ' + cur.publicScore + ' 分</div>' +
      '<div class="list-desc">' + esc(cur.publicCourse) + '</div>' +
      '<div class="list-meta"><span>考试时长 ' + esc(cur.publicTime) + '</span><span>政治 / 英语 / 信息技术 各约 100 分</span></div></div>';
    html += '<div class="card" style="box-shadow:none;background:var(--accent-soft);border-color:transparent">' +
      '<div class="list-title" style="margin-bottom:6px">专业基础及技能知识课 · ' + cur.majorScore + ' 分</div>' +
      '<div class="list-desc"><b style="color:var(--accent)">' + esc(cur.majorCourse) + '</b></div>' +
      '<div class="list-meta"><span>考试时长 ' + esc(cur.majorTime) + '</span><span>软件技术专业属理工类</span></div></div>';
    html += '</div>';

    html += '<div class="source-note" style="margin-top:16px"><b>这里有个容易踩的坑</b>：' +
      '很多人以为计算机专业考 C 语言、数据结构、数据库。<b>江西不是这样</b>。' +
      '2022 年起全省按 9 大类统一命题，理工类（含计算机科学与技术、软件工程、网络工程等所有工学与电子信息类专业）' +
      '的专业课<b>统一是《高等数学及其应用》</b>，150 分。' +
      '你的软件技术专科专业报考计算机科学与技术或软件工程本科专业，专业基础课就是高等数学，不是 C 语言。' +
      'C 语言、数据结构、数据库、操作系统、计算机网络属于你专科已学的内容，但不是统考科目——' +
      '它们在「计算机科学与技术」这个本科专业里是专业课，统考不考。</div>';
    html += '</div>';

    // 三科范围
    html += '<div class="grid grid-3">';
    ['zhengzhi', 'yingyu', 'xinxi'].forEach(function (k) {
      const p = SC.PUBLIC_SCOPE[k];
      html += '<div class="card"><div class="card-head"><h3 class="card-title" style="font-size:14px">' + esc(p.name) + '</h3></div>';
      html += '<div class="list" style="gap:0">';
      p.modules.forEach(function (m) {
        html += '<div class="list-item" style="padding:9px 0"><div class="list-main"><div class="list-desc" style="margin:0">' + esc(m) + '</div></div></div>';
      });
      html += '</div>';
      html += '<div class="source-note" style="margin-top:12px"><b>题型</b>：' + esc(p.types) + '</div>';
      html += '</div>';
    });
    html += '</div>';

    // 高数范围
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">《高等数学及其应用》考试范围</h3>' +
      '<p class="card-sub">理工类专业课 150 分 · ' + esc(SC.MATH_EXAM.form) + '</p></div></div>';
    SC.MATH_SCOPE.forEach(function (sec) {
      html += '<div style="margin-bottom:16px"><div class="list-title" style="margin-bottom:6px">' + esc(sec.h) + '</div>';
      html += '<div class="list-meta" style="gap:8px">' + sec.items.map(function (i) {
        return '<span class="chip">' + esc(i) + '</span>';
      }).join('') + '</div></div>';
    });
    html += '<div class="source-note"><b>题型</b>：' + esc(SC.MATH_EXAM.types) + '。<br>' +
      '<b>参考教材</b>：' + SC.MATH_EXAM.books.map(esc).join('、') + '。<br>' +
      '<b>难度定位</b>：' + esc(SC.MATH_EXAM.note) + '<br>' +
      '<b>特别注意</b>：不考数学分析、线性代数、概率论。专科里学过的经济数学、医用数学内容里高等数学占比较高的部分要重点补。</div>';
    html += '</div>';

    // 历年结构变化
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">历年科目结构变化</h3>' +
      '<p class="card-sub">为什么早年分数线不能和现在直接比</p></div></div><div class="list">';
    st.forEach(function (s) {
      html += '<div class="list-item"><div class="list-main">';
      html += '<div class="list-title">' + s.year + ' 年' + (s.examDate ? '（考试 ' + s.examDate + '）' : '') + '</div>';
      html += '<div class="list-desc">公共课：' + esc(s.publicCourse) + (s.publicScore ? '（' + s.publicScore + ' 分）' : '') +
        ' ｜ 专业课：' + esc(s.majorCourse) + (s.majorScore ? '（' + s.majorScore + ' 分）' : '') +
        (s.total ? ' ｜ 总分 ' + s.total : ' ｜ 总分未统一') + '</div>';
      html += '<div class="list-meta"><span>' + esc(s.note) + '</span></div>';
      html += '</div><div class="btn-row"><a class="btn btn-sm" href="' + esc(s.source) + '" target="_blank" rel="noopener">来源</a></div></div>';
    });
    html += '</div></div>';

    return html;
  }

  /* ================= 院校录取分 ================= */
  function schoolView() {
    let html = '';
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">院校官方公布的录取分</h3>' +
      '<p class="card-sub">仅收录各院校招生网 / 官方公众号已公示的数据</p></div></div>';
    html += '<div class="source-note"><b>先说清楚口径</b>：' + SC.DATA_CAVEAT.map(esc).join('<br>') + '</div>';
    html += '</div>';

    SC.SCHOOL_SCORES.forEach(function (s) {
      html += '<div class="card"><div class="card-head"><div>';
      html += '<h3 class="card-title">' + esc(s.school) + '</h3>';
      html += '<div class="list-meta"><span class="chip">' + esc(s.type) + '</span><span class="chip">' + esc(s.kind) + '</span><span>' + esc(s.publish) + '</span></div>';
      html += '</div></div>';
      html += '<div style="overflow-x:auto"><table class="data-table"><thead><tr><th>专业</th><th>类别</th><th>省控线</th><th>录取/投档分</th><th>专业课单科</th><th>录取人数</th><th>备注</th></tr></thead><tbody>';
      s.rows.forEach(function (r) {
        const over = r.score - r.line;
        html += '<tr>';
        html += '<td style="font-weight:500">' + esc(r.major) + '</td>';
        html += '<td>' + esc(r.cat) + '</td>';
        html += '<td>' + r.line + '</td>';
        html += '<td><b>' + r.score + '</b> <span class="chip ' + (over > 60 ? 'chip-warn' : (over > 20 ? 'chip-accent' : 'chip-ok')) + '">+' + over + '</span></td>';
        html += '<td>' + (r.sub || '—') + '</td>';
        html += '<td>' + (r.count || '—') + '</td>';
        html += '<td>' + esc(r.extra || '') + '</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
      if (s.note) html += '<div class="source-note" style="margin-top:12px">' + esc(s.note) + '</div>';
      html += '</div>';
    });

    // 计算机/软件相关参考
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">计算机 / 软件工程类录取分参考</h3>' +
      '<p class="card-sub">2026 年 · 官方已公示数据 + 公开汇总</p></div></div>';
    html += '<div style="overflow-x:auto"><table class="data-table"><thead><tr><th>院校</th><th>性质</th><th>专业</th><th>计划</th><th>录取分</th><th>超省控线</th></tr></thead><tbody>';
    SC.CS_REFERENCE.forEach(function (r) {
      const over = r.score - 214;
      html += '<tr><td style="font-weight:500">' + esc(r.school) + '</td><td>' + esc(r.type) + '</td><td>' + esc(r.major) + '</td>' +
        '<td>' + esc(r.plan) + '</td><td><b>' + r.score + '</b></td>' +
        '<td><span class="chip ' + (over > 60 ? 'chip-warn' : (over > 20 ? 'chip-accent' : 'chip-ok')) + '">+' + over + '</span></td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="source-note"><b>怎么用这张表</b>：软件技术专业可报的本科专业主要是计算机科学与技术、软件工程、网络工程等。' +
      '从这些数据能读出一个清晰的分层：<br>' +
      '· <b>公办头部</b>（南航联培计算机 408、江西财经软件工程 389、江西理工软件工程 388）：竞争最激烈，属于冲刺段；<br>' +
      '· <b>公办腰部与独立学院</b>（江西师科计算机 357）：需要 350 分上下；<br>' +
      '· <b>公办普通本科</b>（景德镇艺术职大计算机 289、九江学院联培 380 等）：280–330 区间；<br>' +
      '· <b>民办院校</b>（南昌理工计算机 233、南昌交通计算机 287、南昌理工软件工程 214 压线）：保底区间，但计划多、录取人数多。<br>' +
      '理工类省控线 214 意味着：<b>考到 300 分能进绝大多数公办院校的计算机相关专业，350 分以上可以冲更好的学校</b>。</div>';
    html += '</div>';

    return html;
  }

  /* ================= 目标分测算 ================= */
  const calc = { total: 320, target: '南昌交通学院 · 计算机科学与技术' };

  function calcView() {
    const targets = SC.CS_REFERENCE.map(function (r) {
      return { name: r.school + ' · ' + r.major, score: r.score, type: r.type };
    });
    const base = SC.lineOf(2026, 'gongli');
    const total = Math.max(0, Math.min(450, parseInt(calc.total, 10) || 0));
    const publicScore = Math.round(total * (300 / 450));
    const majorScore = total - publicScore;

    let html = '';
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">目标分测算器</h3>' +
      '<p class="card-sub">输入你的模考总分，看各科要拿多少分</p></div></div>';

    html += '<div class="form-grid">';
    html += '<div class="field"><label>你的模考总分（450 分制）</label>' +
      '<input id="calc-total" type="number" min="0" max="450" value="' + total + '" data-action="calc-total">' +
      '<div class="hint">公共基础课 300 分 + 专业基础课 150 分</div></div>';
    html += '<div class="field"><label>目标院校与专业</label><select id="calc-target" data-action="calc-target">';
    html += '<option value="">自定义（只看省控线）</option>';
    targets.forEach(function (t) {
      html += '<option value="' + t.score + '"' + (calc.target === t.name ? ' selected' : '') + '>' +
        esc(t.name) + '（' + t.score + ' 分）</option>';
    });
    html += '</select></div>';
    html += '</div>';

    const pick = SC.CS_REFERENCE.find(function (r) { return r.school + ' · ' + r.major === calc.target; });
    const targetScore = pick ? pick.score : base.score;

    html += '<div class="grid grid-4" style="margin-top:16px">';
    html += '<div class="stat"><div class="stat-label">你的总分</div><div class="stat-value">' + total + '<small>分</small></div>' +
      '<div class="stat-hint">超省控线 ' + (total - base.score) + ' 分</div></div>';
    html += '<div class="stat"><div class="stat-label">公共课需拿</div><div class="stat-value">' + publicScore + '<small>分</small></div>' +
      '<div class="stat-hint">政治+英语+信息技术，满分 300</div></div>';
    html += '<div class="stat"><div class="stat-label">高等数学需拿</div><div class="stat-value">' + majorScore + '<small>分</small></div>' +
      '<div class="stat-hint">理工类专业课，满分 150</div></div>';
    const gap = total - targetScore;
    html += '<div class="stat"><div class="stat-label">距目标院校</div>' +
      '<div class="stat-value" style="color:' + (gap >= 0 ? 'var(--ok)' : 'var(--warn)') + '">' + (gap >= 0 ? '+' : '') + gap + '<small>分</small></div>' +
      '<div class="stat-hint">' + (gap >= 0 ? '已达到目标水平' : '还差 ' + Math.abs(gap) + ' 分') + '</div></div>';
    html += '</div>';

    // 差距拆解建议
    if (gap < 0) {
      const need = Math.abs(gap);
      html += '<div class="source-note"><b>补分建议</b>：还差 ' + need + ' 分。' +
        '按性价比排序——<b>高等数学</b>提分最快（公式题、计算题占分集中，一道题 4–10 分，练熟换元积分与分部积分收益最快）；' +
        '<b>信息技术</b>次之（选择题为主，知识点固定，突击成本低）；' +
        '<b>英语</b>是长期工程（词汇 + 阅读每天 30 分钟提 1–2 分/周）；' +
        '<b>政治</b>靠记忆与时政，后期集中背诵性价比最高。' +
        '建议把每天任务优先压在高等数学上。</div>';
    } else {
      html += '<div class="source-note"><b>当前进度评估</b>：模考 ' + total + ' 分已达到或超过「' + esc(calc.target || '目标院校') + '」的水平。' +
        '接下来重点是保持公共课稳定（政治和信息技术不能偏科），把高等数学推到 120 分以上以应对试卷波动。</div>';
    }

    // 各档位目标参考
    html += '<div class="card" style="margin-top:16px"><div class="card-head"><div><h3 class="card-title">各档位目标分参考</h3>' +
      '<p class="card-sub">按 2026 年官方已公示数据整理</p></div></div><div class="list">';
    [
      { band: '省控线（资格门槛）', score: 214, desc: '过线才有志愿可填，但过线不等于录取。理工类 2026 年 214 分。', chip: 'chip-ok' },
      { band: '民办保底', score: 240, desc: '南昌理工学院软件工程 214 压线、南昌交通学院交通运输 214 压线；计算机类专业 233–290 区间。计划多，是稳妥的托底选择。', chip: 'chip-ok' },
      { band: '职业本科 / 公办普通本科', score: 290, desc: '景德镇艺术职业大学计算机科学与技术 289、南昌交通学院计算机 287、九江学院智能制造联培 380（医学类门槛高）。', chip: 'chip-accent' },
      { band: '独立学院 / 公办腰部', score: 330, desc: '江西师范大学科学技术学院计算机科学与技术 357；这个区间需要稳定在 330 分以上。', chip: 'chip-accent' },
      { band: '公办头部冲刺', score: 380, desc: '南昌航空大学联培计算机 408（含专业课单科 141）、江西财经大学软件工程 389、江西理工大学软件工程 388。', chip: 'chip-warn' }
    ].forEach(function (b) {
      html += '<div class="list-item"><div class="list-main">';
      html += '<div class="list-title">' + esc(b.band) + ' <span class="chip ' + b.chip + '">' + b.score + ' 分起</span></div>';
      html += '<div class="list-desc">' + esc(b.desc) + '</div>';
      html += '</div></div>';
    });
    html += '</div></div>';

    return html;
  }

  /* ================= 主视图 ================= */
  function render() {
    let html = '<div class="tabs" style="margin-bottom:18px">';
    [['line', '省控线'], ['school', '院校录取分'], ['subject', '考试科目'], ['calc', '目标分测算']].forEach(function (t) {
      html += '<button class="' + (tab === t[0] ? 'active' : '') + '" data-action="score-tab" data-v="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div>';

    if (tab === 'line') html += linesView();
    else if (tab === 'school') html += schoolView();
    else if (tab === 'subject') html += subjectView();
    else html += calcView();
    return html;
  }

  return {
    render: render,
    setTab: function (t) { tab = t; },
    setCat: function (c) { cat = c; catTouched = true; },
    setCalc: function (k, v) { calc[k] = v; },
    getCalc: function () { return calc; }
  };
})();
