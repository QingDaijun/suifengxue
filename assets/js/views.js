window.Views = (function () {
  const D = window.DATA;
  const S = window.Store;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDur(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h) return h + '小时' + m + '分';
    if (m) return m + '分钟';
    return '0分钟';
  }

  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return m + ':' + s;
  }

  /* ================= 通用组件 ================= */

  function statCard(label, value, hint, unit) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-value">' + esc(value) + (unit ? '<small>' + esc(unit) + '</small>' : '') + '</div>' +
      (hint ? '<div class="stat-hint">' + esc(hint) + '</div>' : '') + '</div>';
  }

  function subjectChip(sid) {
    const s = S.subject(sid);
    if (!s) return '';
    return '<span class="chip chip-accent">' + esc(s.name) + '</span>';
  }

  /* ================= 今日学习 ================= */

  function today() {
    const p = S.profile();
    const k = S.todayKey();
    const day = S.ensureDay(k);
    const tasks = day.tasks;
    const doneCount = tasks.filter(function (t) { return t.done; }).length;
    const left = S.daysLeft();
    const totalMin = tasks.reduce(function (s, t) { return s + t.minutes; }, 0);
    const doneMin = tasks.filter(function (t) { return t.done; }).length
      ? tasks.filter(function (t) { return t.done; }).reduce(function (s, t) { return s + t.minutes; }, 0) : 0;
    const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

    const acc = S.subjectAccuracy();
    const weakest = acc.filter(function (a) { return a.answered > 0; })
      .sort(function (a, b) { return a.rate - b.rate; })[0];

    let html = '';

    html += '<div class="grid grid-4" style="margin-bottom:16px">';
    html += statCard('距离考试', left == null ? '未设置' : (left < 0 ? '已结束' : String(left)), p.examDate || '在计划中设置', '天');
    html += statCard('今日任务', doneCount + '/' + tasks.length, '完成率 ' + pct + '%');
    html += statCard('今日学习', fmtDur(S.todaySeconds()), '计划 ' + totalMin + ' 分钟');
    html += statCard('连续打卡', String(S.streak()), '连续学习天数');
    html += '</div>';

    html += '<div class="grid grid-2-1">';

    // 任务清单
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">今日任务</h3>' +
      '<p class="card-sub">' + esc(S.humanDate(k)) + ' ' + esc(S.weekday(k)) + ' · 预计 ' + totalMin + ' 分钟</p></div>' +
      '<div class="btn-row"><button class="btn btn-sm" data-action="regen-day">重新排</button></div></div>';

    if (!tasks.length) {
      html += '<div class="empty">今天还没有任务，去「学习计划」设置考试日期和各科基础后自动生成。</div>';
    } else {
      html += '<div class="list">';
      tasks.forEach(function (t) {
        html += '<div class="list-item">';
        html += '<button class="check' + (t.done ? ' done' : '') + '" data-action="toggle-task" data-id="' + esc(t.id) + '" aria-label="完成"></button>';
        html += '<div class="list-main">';
        html += '<div class="list-title' + (t.done ? ' done-text' : '') + '">' + esc(t.title) + '</div>';
        html += '<div class="list-meta"><span>' + typeLabel(t.type) + '</span><span>约 ' + t.minutes + ' 分钟</span>' +
          (t.subject !== 'wrong' ? '<span>' + esc(S.subject(t.subject).name) + '</span>' : '') +
          (t.chapter ? '<span>' + esc(S.chapterName(t.chapter)) + '</span>' : '') + '</div>';
        html += '</div>';
        html += '<div class="btn-row">';
        if (t.type === 'learn' && t.noteId) {
          html += '<button class="btn btn-sm" data-action="open-note" data-id="' + esc(t.noteId) + '">学习</button>';
        } else if (t.type === 'quiz') {
          html += '<button class="btn btn-sm" data-action="go-practice" data-ch="' + esc(t.chapter) + '" data-sub="' + esc(t.subject) + '">刷题</button>';
        } else if (t.type === 'review') {
          html += '<button class="btn btn-sm" data-action="go-wrong">去复习</button>';
        }
        if (t.video && t.video.bv) {
          html += '<a class="btn btn-sm btn-watch" href="https://www.bilibili.com/video/' + esc(t.video.bv) + '" target="_blank" rel="noopener" title="' + esc(t.video.title) + '">▶ 看视频</a>';
        }
        html += '<button class="btn btn-sm btn-primary" data-action="timer-task" data-id="' + esc(t.id) + '">专注</button>';
        html += '</div></div>';
      });
      html += '</div>';
    }
    html += '</div>';

    // 侧栏
    html += '<div>';
    html += '<div class="card"><div class="card-head"><h3 class="card-title">今日进度</h3></div>';
    html += '<div class="progress" style="margin-bottom:14px"><span style="width:' + pct + '%"></span></div>';
    html += '<div class="list-meta" style="margin-bottom:14px"><span>已完成 ' + doneMin + ' 分钟</span><span>剩余 ' + Math.max(0, totalMin - doneMin) + ' 分钟</span></div>';
    html += '<div style="font-size:13px;color:var(--text-2);line-height:1.8">';
    html += D.OFFICE_TIPS.map(function (t) {
      return '<div style="margin-bottom:10px"><b style="color:var(--text);font-weight:500">' + esc(t.t) + '</b><br>' + esc(t.d) + '</div>';
    }).join('');
    html += '</div></div>';

    html += '<div class="card"><div class="card-head"><h3 class="card-title">需要补强</h3></div>';
    if (!weakest) {
      html += '<div class="empty">还没有练习记录，先做几道题看薄弱点。</div>';
    } else {
      html += '<div class="list-title" style="margin-bottom:6px">' + esc(weakest.name) + ' 正确率 ' + weakest.rate + '%</div>';
      html += '<div class="list-desc">已做 ' + weakest.answered + ' 题，正确 ' + weakest.correct + ' 题。优先复习该科错题与对应知识点。</div>';
      html += '<div class="btn-row" style="margin-top:12px"><button class="btn btn-sm" data-action="go-wrong">看错题本</button>' +
        '<button class="btn btn-sm" data-action="go-practice-sub" data-sub="' + esc(weakest.id) + '">刷该科</button></div>';
    }
    html += '</div>';

    html += '</div></div>';
    return html;
  }

  function typeLabel(t) {
    return { learn: '知识点', quiz: '刷题', review: '错题复习', extra: '背诵' }[t] || '任务';
  }

  /* ================= 学习计划 ================= */

  function plan() {
    const p = S.profile();
    const left = S.daysLeft();
    const daily = p.dailyMinutes || 120;

    let html = '<div class="grid grid-2">';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">目标与基础</h3>' +
      '<p class="card-sub">设置后每日任务会自动调整</p></div></div>';

    html += '<div class="form-grid">';
    html += '<div class="field"><label>称呼</label><input id="pf-name" type="text" value="' + esc(p.name) + '" placeholder="怎么称呼你"></div>';
    html += '<div class="field"><label>考试日期</label><input id="pf-exam" type="date" value="' + esc(p.examDate) + '"><div class="hint">江西专升本一般每年春季考试，按本人准考证日期填写</div></div>';
    html += '<div class="field"><label>每日可学习时长（分钟）</label><input id="pf-minutes" type="number" min="30" max="720" step="15" value="' + daily + '"></div>';
    html += '<div class="field"><label>目标院校（可留空）</label><input id="pf-school" type="text" value="' + esc(p.targetSchool) + '" placeholder="如：江西科技师范大学"></div>';
    html += '</div>';

    html += '<div class="field" style="margin-top:14px"><label>参加科目</label><div class="tag-row">';
    D.SUBJECTS.forEach(function (s) {
      const on = p.subjects.indexOf(s.id) >= 0;
      html += '<button class="chip' + (on ? ' chip-accent' : '') + '" data-action="toggle-subject" data-id="' + esc(s.id) + '">' + esc(s.name) + '</button>';
    });
    html += '</div><div class="hint">公共基础课三门（政治 / 英语 / 信息技术）都要参加' +
      (S.major() ? ('，' + esc(S.major().name) + '的专业基础课是「' + esc(S.major().courseName) + '」，系统按分值权重分配任务') : '，系统按分值权重分配任务') +
      '</div></div>';

    html += '<div style="margin-top:16px"><div style="font-size:12.5px;color:var(--text-2);margin-bottom:8px">各科基础（越弱的科目排在越前面）</div>';
    D.SUBJECTS.forEach(function (s) {
      const cur = p.weak[s.id] || 'mid';
      html += '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><span style="width:90px;font-size:13px">' + esc(s.name) + '</span><div class="seg" data-seg="weak-' + esc(s.id) + '">';
      [['weak', '薄弱'], ['mid', '一般'], ['good', '较好']].forEach(function (opt) {
        html += '<button class="' + (cur === opt[0] ? 'active' : '') + '" data-action="set-weak" data-id="' + esc(s.id) + '" data-v="' + opt[0] + '">' + opt[1] + '</button>';
      });
      html += '</div></div>';
    });
    html += '</div>';

    html += '<div class="btn-row" style="margin-top:16px"><button class="btn btn-primary" data-action="save-profile">保存设置</button>' +
      '<button class="btn" data-action="regen-day">重新生成今日任务</button></div>';
    html += '</div>';

    // 右侧：阶段规划
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">阶段路线</h3>' +
      '<p class="card-sub">从今天到考试</p></div></div>';
    const total = left == null ? 0 : Math.max(0, left);
    const stages = [
      { name: '基础夯实', from: 0, to: 0.4, color: 'var(--accent)', desc: '知识点全覆盖，先建立框架，不追求刷题量' },
      { name: '强化突破', from: 0.4, to: 0.72, color: 'var(--accent-2)', desc: '章节刷题 + 错题本，每周一次限时训练' },
      { name: '冲刺复盘', from: 0.72, to: 1, color: 'var(--ok)', desc: '回归错题与笔记，模拟真实考试节奏' }
    ];
    const todayK = S.todayKey();
    stages.forEach(function (st) {
      const s = Math.floor(total * st.from);
      const e = Math.floor(total * st.to);
      // 同时标出这段阶段的实际日期区间，改考试日期后一眼能对上
      const dateText = '（' + S.humanDate(S.addDays(todayK, s)) + ' → ' + S.humanDate(S.addDays(todayK, e)) + '）';
      html += '<div style="margin-bottom:16px">';
      html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap"><span style="width:9px;height:9px;border-radius:3px;background:' + st.color + '"></span>' +
        '<span class="list-title">' + esc(st.name) + '</span><span class="chip">' + s + '~' + e + ' 天</span>' +
        '<span class="chip">' + esc(dateText) + '</span></div>';
      html += '<div class="list-desc">' + esc(st.desc) + '</div></div>';
    });
    html += '<div class="source-note"><b>提示</b>：剩余 ' + total + ' 天' +
      (p.examDate ? ('，考试日 ' + esc(p.examDate)) : '') +
      '，每日按 ' + daily + ' 分钟安排。若完成率持续低于 60%，先下调每日时长，保证「每天都完成」比「排得满」更重要。</div>';
    html += '</div>';

    html += '</div>';

    // 知识点掌握情况
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">知识点掌握进度</h3>' +
      '<p class="card-sub">每个科目独立统计</p></div></div>';
    D.SUBJECTS.forEach(function (s) {
      const pr = S.notesProgress(s.id);
      const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0;
      html += '<div style="margin-bottom:14px">';
      html += '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>' + esc(s.name) + '</span>' +
        '<span style="color:var(--text-3)">' + pr.done + '/' + pr.total + ' 篇</span></div>';
      html += '<div class="progress' + (pct === 100 ? ' progress-ok' : '') + '"><span style="width:' + pct + '%"></span></div>';
      html += '</div>';
    });
    html += '</div>';

    return html;
  }

  /* ================= 学习资料库 ================= */

  let studyFilter = { subject: 'all', chapter: 'all' };

  function study() {
    const cur = S.major();
    const mine = window.DATA_MAJORS ? window.DATA_MAJORS.subjectsFor(cur ? cur.id : 'ligong') : D.SUBJECTS;
    const mineIds = mine.map(function (s) { return s.id; });
    const others = D.SUBJECTS.filter(function (s) { return !mineIds.includes(s.id); });

    let html = '<div class="card"><div class="card-head"><div><h3 class="card-title">资料库</h3>' +
      '<p class="card-sub">知识点讲解 · 常见考点 · 例题 · 易错点</p></div>' +
      '<div class="seg" data-seg="study-subject">';
    html += '<button class="' + (studyFilter.subject === 'all' ? 'active' : '') + '" data-action="filter-subject" data-v="all">全部</button>';
    mine.forEach(function (s) {
      html += '<button class="' + (studyFilter.subject === s.id ? 'active' : '') + '" data-action="filter-subject" data-v="' + esc(s.id) + '">' + esc(s.name) + '</button>';
    });
    html += '</div></div>';

    /* 专业类别选择：切换后专业课、任务与 AI 提示词一起跟着变 */
    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">我的招考类别</h3>' +
      '<p class="card-sub">公共课（政治 + 英语 + 信息技术）人人相同，专业基础课按类别不同' +
      (cur ? '。当前：<b>' + esc(cur.name) + '</b> → ' + esc(cur.courseName) : '') + '</p></div></div>';
    html += '<div class="tag-row">';
    (S.majors() || []).forEach(function (m) {
      const on = cur && m.id === cur.id;
      html += '<button class="chip' + (on ? ' chip-accent' : '') + '" data-action="set-major" data-v="' + esc(m.id) + '" title="' + esc(m.desc + '｜专业课：' + m.courseName) + '">' + esc(m.name) + '</button>';
    });
    html += '</div>';
    if (cur) {
      html += '<div class="list-desc" style="margin-top:10px">' + esc(cur.tip) + '</div>';
    }
    html += '</div>';

    /* 其他专业课资料：别的专业的同学也能用 */
    if (others.length) {
      html += '<div class="card"><div class="card-head"><div><h3 class="card-title">其他专业课资料</h3>' +
        '<p class="card-sub">不确定自己属于哪类、或想提前看别的类别时点这里</p></div></div><div class="tag-row">';
      others.forEach(function (s) {
        html += '<button class="chip' + (studyFilter.subject === s.id ? ' chip-accent' : '') + '" data-action="filter-subject" data-v="' + esc(s.id) + '">' + esc(s.name) + '</button>';
      });
      html += '</div></div>';
    }

    const chapOptions = [];
    // 选「全部」时只列当前专业相关的章节，避免一次铺出几十个标签
    const sids = studyFilter.subject === 'all' ? mineIds : [studyFilter.subject];
    sids.forEach(function (sid) {
      S.chapters(sid).forEach(function (c) { chapOptions.push({ id: c.id, name: c.name, subject: sid }); });
    });

    html += '<div class="tag-row" style="margin-bottom:16px">';
    html += '<button class="chip' + (studyFilter.chapter === 'all' ? ' chip-accent' : '') + '" data-action="filter-chapter" data-v="all">全部章节</button>';
    chapOptions.forEach(function (c) {
      html += '<button class="chip' + (studyFilter.chapter === c.id ? ' chip-accent' : '') + '" data-action="filter-chapter" data-v="' + esc(c.id) + '">' + esc(c.name) + '</button>';
    });
    html += '</div>';

    let notes = D.NOTES.slice();
    if (studyFilter.subject !== 'all') notes = notes.filter(function (n) { return n.subject === studyFilter.subject; });
    if (studyFilter.chapter !== 'all') notes = notes.filter(function (n) { return n.chapter === studyFilter.chapter; });

    if (!notes.length) {
      html += '<div class="empty">该筛选条件下暂无内容。</div>';
    } else {
      html += '<div class="grid grid-2">';
      notes.forEach(function (n) {
        const st = S.noteState(n.id);
        const qs = S.questionsOf(n.subject, n.chapter).length;
        html += '<div class="card" style="box-shadow:none;padding:15px">';
        html += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">';
        html += '<div><div class="list-title">' + esc(n.title) + '</div>';
        html += '<div class="list-meta"><span>' + esc(S.subject(n.subject).name) + '</span><span>' + esc(S.chapterName(n.chapter)) + '</span>' +
          (qs ? '<span>配套题 ' + qs + '</span>' : '') + '</div></div>';
        html += '<div class="btn-row"><button class="btn btn-sm btn-ghost" data-action="fav" data-id="' + esc(n.id) + '">' + (S.isFav(n.id) ? '取消收藏' : '收藏') + '</button></div>';
        html += '</div>';
        html += '<div class="list-desc" style="margin-top:8px">' + esc(n.summary) + '</div>';
        html += '<div class="btn-row" style="margin-top:12px">';
        html += '<button class="btn btn-sm btn-primary" data-action="open-note" data-id="' + esc(n.id) + '">开始学习</button>';
        if (qs) html += '<button class="btn btn-sm" data-action="go-practice-sub" data-sub="' + esc(n.subject) + '">配套练习</button>';
        html += (st.done ? '<span class="chip chip-ok">已掌握</span>' : '<button class="btn btn-sm" data-action="mark-note" data-id="' + esc(n.id) + '">标记已掌握</button>');
        html += '</div></div>';
      });
      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  function noteModal(id) {
    const n = S.noteById(id);
    if (!n) return;
    const qs = S.questionsOf(n.subject, n.chapter);
    let body = '<div class="list-meta" style="margin-bottom:14px">' + subjectChip(n.subject) +
      '<span>' + esc(S.chapterName(n.chapter)) + '</span></div>';
    n.body.forEach(function (sec) {
      if (sec.h) body += '<h3>' + esc(sec.h) + '</h3>';
      if (sec.p) body += '<p>' + esc(sec.p) + '</p>';
      if (sec.list) body += '<ul>' + sec.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    });
    body += '<div class="btn-row" style="margin-top:18px">';
    body += '<button class="btn btn-primary" data-action="mark-note" data-id="' + esc(n.id) + '">标记已掌握</button>';
    if (qs.length) body += '<button class="btn" data-action="practice-chapter" data-sub="' + esc(n.subject) + '" data-ch="' + esc(n.chapter) + '">做配套练习 ' + qs.length + ' 题</button>';
    const vid = S.videoFor ? S.videoFor(n.subject, n.chapter) : null;
    if (vid) {
      body += '<a class="btn btn-watch" href="https://www.bilibili.com/video/' + esc(vid.bv) + '" target="_blank" rel="noopener">▶ 看配套视频 · ' + esc(vid.title) + '</a>';
    }
    body += '</div>';
    Modal.open(n.title, body);
  }

  /* ================= 刷题与错题 ================= */

  const quiz = {
    tab: 'chapter',
    subject: 'eng',
    chapter: '',
    list: [],
    index: 0,
    picked: null,
    revealed: false,
    correct: 0,
    answered: 0,
    mode: 'practice'
  };

  function practiceView() {
    let html = '<div class="card"><div class="tabs" style="margin-bottom:0">';
    [['chapter', '章节练习'], ['random', '随机练习'], ['mock', '模拟卷'], ['wrong', '错题本']].forEach(function (t) {
      html += '<button class="' + (quiz.tab === t[0] ? 'active' : '') + '" data-action="practice-tab" data-v="' + t[0] + '">' + t[1] +
        (t[0] === 'wrong' ? '（' + S.wrongList().length + '）' : '') + '</button>';
    });
    html += '</div></div>';

    if (quiz.tab === 'chapter') {
      html += '<div class="card"><div class="card-head"><div><h3 class="card-title">选择练习范围</h3>' +
        '<p class="card-sub">按科目和章节刷题，错题自动进错题本</p></div></div>';
      html += '<div class="seg" style="margin-bottom:14px" data-seg="pr-subject">';
      D.SUBJECTS.forEach(function (s) {
        html += '<button class="' + (quiz.subject === s.id ? 'active' : '') + '" data-action="practice-subject" data-v="' + esc(s.id) + '">' + esc(s.name) + '</button>';
      });
      html += '</div><div class="tag-row">';
      S.chapters(quiz.subject).forEach(function (c) {
        const n = S.questionsOf(quiz.subject, c.id).length;
        html += '<button class="chip' + (quiz.chapter === c.id ? ' chip-accent' : '') + '" data-action="practice-chapter-pick" data-v="' + esc(c.id) + '">' +
          esc(c.name) + '（' + n + '）</button>';
      });
      html += '</div>';
      html += '<div class="btn-row" style="margin-top:16px">' +
        '<button class="btn btn-primary" data-action="practice-start-chapter">开始练习</button>' +
        '<button class="btn" data-action="practice-ai-gen">AI 出题（无限题）</button></div>';
      html += '<div class="list-desc" style="margin-top:10px">题库是固定的「精选题」；想要无限题，用 AI 出题按本章考点现场生成。</div>';
      html += '</div>';
    }

    if (quiz.tab === 'wrong') {
      const list = S.wrongList();
      html += '<div class="card"><div class="card-head"><div><h3 class="card-title">错题本</h3>' +
        '<p class="card-sub">答对两次后自动移出 · 错得越多排得越前</p></div>';
      if (list.length) html += '<button class="btn btn-sm" data-action="practice-start-wrong">开始复习</button>';
      html += '</div>';
      if (!list.length) {
        html += '<div class="empty">还没有错题。做完题后答错的题会自动收进来。</div>';
      } else {
        html += '<div class="list">';
        list.forEach(function (item) {
          html += '<div class="list-item"><div class="list-main">' +
            '<div class="list-title">' + esc(item.q.stem) + '</div>' +
            '<div class="list-meta"><span>' + esc(S.subject(item.q.subject).name) + '</span>' +
            '<span>' + esc(S.chapterName(item.q.chapter)) + '</span>' +
            '<span>错 ' + item.w.count + ' 次</span>' +
            '<span>连续答对 ' + item.w.streak + '</span>' +
            '<span>最近 ' + esc(item.w.lastWrong) + '</span></div></div>' +
            '<button class="btn btn-sm" data-action="remove-wrong" data-id="' + esc(item.q.id) + '">移出</button></div>';
        });
        html += '</div>';
      }
      html += '</div>';
    }

    if (quiz.tab === 'random' || quiz.tab === 'mock') {
      html += '<div class="card"><div class="card-head"><div><h3 class="card-title">' +
        (quiz.tab === 'mock' ? '模拟卷' : '随机练习') + '</h3>' +
        '<p class="card-sub">' + (quiz.tab === 'mock' ? '跨科目抽取 20 题，接近真实卷面' : '从题库随机抽题') + '</p></div>';
      if (!quiz.list.length) {
        html += '<button class="btn btn-primary" data-action="practice-start-' + quiz.tab + '">开始</button>';
      }
      html += '</div>';
    }

    if (quiz.list.length && quiz.mode !== 'browse') {
      html += renderQuestion();
    }
    return html;
  }

  function renderQuestion() {
    const q = quiz.list[quiz.index];
    if (!q) {
      return '<div class="card"><div class="empty">题目已全部完成。</div>' +
        '<div class="btn-row" style="justify-content:center"><button class="btn" data-action="practice-exit">返回</button></div></div>';
    }
    let html = '<div class="card">';
    html += '<div class="quiz-head"><span>' + (quiz.index + 1) + ' / ' + quiz.list.length +
      ' · 正确 ' + quiz.correct + ' / 已答 ' + quiz.answered + '</span>' +
      '<span>' + esc(S.subject(q.subject).name) + ' · ' + esc(S.chapterName(q.chapter)) + '</span></div>';
    html += '<div class="progress" style="margin-bottom:16px"><span style="width:' +
      Math.round((quiz.index / quiz.list.length) * 100) + '%"></span></div>';
    html += '<p class="quiz-stem">' + esc(q.stem) + '</p>';

    q.options.forEach(function (op, i) {
      let cls = 'opt';
      if (quiz.revealed) {
        if (i === q.answer) cls += ' right';
        else if (quiz.picked === i) cls += ' wrong';
      } else if (quiz.picked === i) {
        cls += ' sel';
      }
      html += '<div class="' + cls + '" data-action="pick-answer" data-i="' + i + '">' +
        '<div class="opt-key">' + 'ABCD'.charAt(i) + '</div><div>' + esc(op) + '</div></div>';
    });

    if (quiz.revealed) {
      html += '<div class="explain"><b>解析</b>：' + esc(q.explain) + '</div>';
      html += '<div class="btn-row" style="margin-top:14px">';
      if (quiz.mode === 'ai') {
        html += '<button class="btn btn-primary" data-action="practice-ai-gen">AI 再出一题</button>';
      } else {
        html += '<button class="btn btn-primary" data-action="next-question">下一题</button>';
      }
      html += '<button class="btn btn-ghost" data-action="practice-exit">结束练习</button>';
      html += '</div>';
    } else {
      html += '<div class="btn-row" style="margin-top:14px">';
      html += '<button class="btn btn-primary" data-action="submit-answer"' + (quiz.picked == null ? ' disabled style="opacity:.5"' : '') + '>提交答案</button>';
      html += '<button class="btn btn-ghost" data-action="practice-exit">结束练习</button>';
      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  function startPractice(list, mode) {
    quiz.list = list;
    quiz.mode = mode || 'practice';
    quiz.index = 0;
    quiz.picked = null;
    quiz.revealed = false;
    quiz.correct = 0;
    quiz.answered = 0;
    App.render();
  }

  /* AI 现场出题：单题即时练习 */
  function startAiQuestion(q) {
    if (q && q.subject) quiz.subject = q.subject;
    if (q && q.chapter) quiz.chapter = q.chapter;
    startPractice([q], 'ai');
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ================= 攻略与院校 ================= */

  let guideTab = 'guide';

  function guides() {
    const mj = S.major();
    let html = '<div class="card"><div class="tabs" style="margin-bottom:0">';
    [['guide', '备考攻略'], ['school', '院校库'], ['flow', '报名流程']].forEach(function (t) {
      html += '<button class="' + (guideTab === t[0] ? 'active' : '') + '" data-action="guide-tab" data-v="' + t[0] + '">' + t[1] + '</button>';
    });
    html += '</div></div>';

    if (mj && mj.id !== 'gongli') {
      html += '<div class="card" style="border-left:3px solid var(--accent-2)"><div class="list-desc">' +
        '提示：本页院校与专业数据以<b>理工类（计算机科学与技术、软件工程等）</b>为主。您当前是<b>' + esc(mj.name) + '</b>，' +
        '专业课为「' + esc(mj.courseName) + '」；招生专业、招生计划与分数线请以江西省教育考试院和各院校当年公告为准。' +
        '</div></div>';
    }

    if (guideTab === 'guide') {
      html += '<div class="grid grid-2">';
      D.GUIDES.filter(function (g) { return g.tag !== '流程' || true; }).forEach(function (g) {
        html += '<div class="card" style="box-shadow:none;padding:16px">';
        html += '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">';
        html += '<div class="list-title">' + esc(g.title) + '</div>';
        html += '<span class="chip">' + esc(g.tag) + '</span>';
        html += '</div>';
        html += '<div class="list-meta"><span>更新于 ' + esc(g.updated) + '</span>' + (S.isFav(g.id) ? '<span class="chip chip-ok">已收藏</span>' : '') + '</div>';
        const first = g.body[0];
        html += '<div class="list-desc" style="margin-top:8px">' + esc(first.p || (first.list ? first.list[0] : '')) + '</div>';
        html += '<div class="btn-row" style="margin-top:12px"><button class="btn btn-sm btn-primary" data-action="open-guide" data-id="' + esc(g.id) + '">阅读</button>' +
          '<button class="btn btn-sm btn-ghost" data-action="fav" data-id="' + esc(g.id) + '">' + (S.isFav(g.id) ? '取消收藏' : '收藏') + '</button></div>';
        html += '</div>';
      });
      html += '</div>';
    }

    if (guideTab === 'school') {
      html += '<div class="card"><div class="card-head"><div><h3 class="card-title">江西专升本招生院校</h3>' +
        '<p class="card-sub">仅作参考框架，具体招生专业、计划与分数以当年官方文件为准</p></div></div>';
      html += '<div class="source-note"><b>重要说明</b>：下表是常见的省内招生院校整理，不代表某年一定招生或有该专业。' +
        '报名前务必到江西省教育考试院与各院校官网核对当年的招生专业目录、招生计划与参考书目。' +
        '本站不提供任何未经官方确认的分数线数据。</div>';
      html += '<div class="tag-row" style="margin-bottom:14px">';
      ['全部', '南昌', '公办本科', '民办本科'].forEach(function (f) {
        html += '<button class="chip' + (schoolFilter === f ? ' chip-accent' : '') + '" data-action="filter-school" data-v="' + esc(f) + '">' + esc(f) + '</button>';
      });
      html += '</div><div class="grid grid-3">';
      D.SCHOOLS.filter(function (s) {
        if (schoolFilter === '全部') return true;
        if (schoolFilter === '南昌') return s.city === '南昌';
        return s.type === schoolFilter;
      }).forEach(function (s) {
        html += '<div class="school-card">';
        html += '<div class="school-name">' + esc(s.name) + '</div>';
        html += '<div class="school-meta"><span>' + esc(s.city) + '</span><span>' + esc(s.type) + '</span>' +
          (s.city === '南昌' ? '<span class="chip chip-accent">在读城市</span>' : '') + '</div>';
        html += '<div class="school-majors">常见招生方向：' + esc(s.majors) + '</div>';
        html += '<div class="list-desc" style="margin-top:8px">' + esc(s.note) + '</div>';
        html += '<div class="btn-row" style="margin-top:10px"><button class="btn btn-sm" data-action="set-target" data-name="' + esc(s.name) + '">设为目标院校</button></div>';
        html += '</div>';
      });
      html += '</div></div>';
    }

    if (guideTab === 'flow') {
      const g = D.GUIDES.find(function (x) { return x.tag === '流程'; });
      html += '<div class="card">';
      html += '<div class="list-title" style="margin-bottom:10px">' + esc(g.title) + '</div>';
      html += '<div class="source-note"><b>来源</b>：' + esc(g.source) + '</div>';
      html += '<div class="article">';
      g.body.forEach(function (sec) {
        if (sec.h) html += '<h3>' + esc(sec.h) + '</h3>';
        if (sec.p) html += '<p>' + esc(sec.p) + '</p>';
        if (sec.list) html += '<ul>' + sec.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      });
      html += '</div>';
      html += '<div class="btn-row" style="margin-top:16px"><button class="btn" data-action="guide-tab" data-v="guide">返回攻略列表</button></div>';
      html += '</div>';
    }
    return html;
  }

  let schoolFilter = '全部';

  function guideModal(id) {
    const g = D.GUIDES.find(function (x) { return x.id === id; });
    if (!g) return;
    let body = '<div class="list-meta" style="margin-bottom:12px"><span class="chip">' + esc(g.tag) + '</span><span>更新于 ' + esc(g.updated) + '</span></div>';
    body += '<div class="source-note"><b>来源</b>：' + esc(g.source) + '</div>';
    body += '<div class="article">';
    g.body.forEach(function (sec) {
      if (sec.h) body += '<h3>' + esc(sec.h) + '</h3>';
      if (sec.p) body += '<p>' + esc(sec.p) + '</p>';
      if (sec.list) body += '<ul>' + sec.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    });
    body += '</div>';
    body += '<div class="btn-row" style="margin-top:16px"><button class="btn" data-action="fav" data-id="' + esc(g.id) + '">' +
      (S.isFav(g.id) ? '取消收藏' : '收藏') + '</button></div>';
    Modal.open(g.title, body);
  }

  /* ================= 学习统计 ================= */

  function stats() {
    const wk = S.weekSeconds();
    const maxSec = Math.max(3600, Math.max.apply(null, wk.map(function (w) { return w.seconds; })));
    const comp = S.weekCompletion();

    let html = '<div class="grid grid-4" style="margin-bottom:16px">';
    const totalWeek = wk.reduce(function (s, w) { return s + w.seconds; }, 0);
    const totalMin = comp.reduce(function (s, c) { return s + c.total; }, 0);
    const doneMin = comp.reduce(function (s, c) { return s + c.done; }, 0);
    html += statCard('本周学习', (totalWeek / 3600).toFixed(1), '近 7 天累计', '小时');
    html += statCard('任务完成率', totalMin ? Math.round((doneMin / totalMin) * 100) + '%' : '—', doneMin + '/' + totalMin + ' 项');
    html += statCard('题库总量', String(D.QUESTIONS.length), '道题可练');
    html += statCard('知识点', String(D.NOTES.length), '篇资料');
    html += '</div>';

    html += '<div class="grid grid-2">';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">近 7 天学习时长</h3>' +
      '<p class="card-sub">单位：分钟</p></div></div>';
    html += '<div style="display:flex;align-items:flex-end;gap:10px;height:170px;padding-top:8px">';
    wk.forEach(function (w) {
      const h = Math.max(3, Math.round((w.seconds / maxSec) * 150));
      const label = w.date.slice(5).replace('-', '/');
      html += '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end">';
      html += '<div style="font-size:11px;color:var(--text-3)">' + Math.round(w.seconds / 60) + '</div>';
      html += '<div style="width:100%;height:' + h + 'px;background:' + (w.seconds ? 'var(--accent)' : 'var(--surface-2)') + ';border-radius:6px 6px 0 0"></div>';
      html += '<div style="font-size:11px;color:var(--text-3)">' + label + '</div>';
      html += '</div>';
    });
    html += '</div></div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">各科正确率</h3>' +
      '<p class="card-sub">按刷题记录统计</p></div></div>';
    const acc = S.subjectAccuracy();
    let any = false;
    acc.forEach(function (a) {
      if (!a.answered) return;
      any = true;
      html += '<div class="bar-row"><span class="bar-label">' + esc(a.name) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + a.rate + '%;background:' + S.subject(a.id).color + '"></span></span>' +
        '<span class="bar-val">' + a.rate + '%</span></div>';
    });
    if (!any) html += '<div class="empty">还没有练习记录。</div>';
    html += '<div style="margin-top:14px" class="list-desc">正确率低于 70% 的科目建议在「今日学习」里优先安排错题复习。</div>';
    html += '</div>';

    html += '</div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">近 7 天任务完成情况</h3></div></div><div class="list">';
    comp.forEach(function (c) {
      const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
      html += '<div class="list-item"><div class="list-main">';
      html += '<div class="list-title">' + esc(S.humanDate(c.date)) + ' ' + esc(S.weekday(c.date)) + '</div>';
      html += '<div class="progress" style="margin-top:6px"><span style="width:' + pct + '%"></span></div>';
      html += '</div><div class="list-meta" style="margin:0;align-items:center"><span>' + c.done + '/' + c.total + ' 项</span></div></div>';
    });
    html += '</div></div>';

    return html;
  }

  /* ================= 个人中心 ================= */

  function me() {
    const p = S.profile();
    const favs = S.favList();
    const wrongs = S.wrongList();

    let html = '<div class="grid grid-2">';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">我的信息</h3>' +
      '<p class="card-sub">数据保存在本机浏览器，不上传</p></div></div>';
    const curM = S.major();
    html += '<div class="list-meta" style="margin-bottom:14px">';
    html += '<span>称呼：' + esc(p.name || '未填写') + '</span>';
    html += '<span>招考类别：' + esc(curM ? curM.name : '未设置') + '</span>';
    html += '<span>专业课：' + esc(curM ? curM.courseName : '未设置') + '</span>';
    html += '<span>考试日期：' + esc(p.examDate || '未设置') + '</span>';
    html += '<span>目标院校：' + esc(p.targetSchool || '未设置') + '</span>';
    html += '<span>每日时长：' + (p.dailyMinutes || 120) + ' 分钟</span>';
    html += '</div>';
    html += '<div class="btn-row"><button class="btn" data-action="goto" data-v="plan">修改设置</button>' +
      '<button class="btn" data-action="export-data">导出数据</button>' +
      '<button class="btn" data-action="import-data">导入数据</button>' +
      '<button class="btn" data-action="reset-data">清空重置</button></div>';
    html += '</div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">学习统计摘要</h3></div></div>';
    html += '<div class="grid grid-2" style="gap:12px">';
    html += statCard('累计学习', fmtDur(S.todaySeconds()), '今日');
    html += statCard('连续打卡', String(S.streak()), '天');
    html += statCard('错题累计', String(wrongs.length), '道待消灭');
    html += statCard('收藏内容', String(favs.length), '条');
    html += '</div></div>';

    html += '</div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">我的收藏</h3></div></div>';
    if (!favs.length) {
      html += '<div class="empty">还没有收藏。在攻略或知识点页面点「收藏」即可。</div>';
    } else {
      html += '<div class="list">';
      favs.forEach(function (f) {
        html += '<div class="list-item"><div class="list-main"><div class="list-title">' +
          esc(f.item.title) + '</div><div class="list-meta"><span>' + (f.type === 'guide' ? '攻略' : '知识点') + '</span></div></div>' +
          '<button class="btn btn-sm" data-action="fav" data-id="' + esc(f.item.id) + '">取消收藏</button></div>';
      });
      html += '</div>';
    }
    html += '</div>';

    html += '<div class="card"><div class="card-head"><div><h3 class="card-title">使用说明</h3></div></div><div class="article">';
    html += '<h3>数据存在哪</h3><p>全部学习记录保存在你这台电脑的浏览器本地存储中，不上传服务器。换浏览器或清理浏览器数据会丢失，重要记录请用「导出数据」备份。</p>';
    html += '<h3>关于政策信息</h3><p>攻略板块只提供框架性参考。江西专升本的报名条件、考试科目、招生计划、分数线与录取规则每年可能调整，务必以江西省教育考试院与目标院校官网当年发布的文件为准。</p>';
    html += '<h3>关于院校库</h3><p>院校库只整理了常见的省内办学主体与常见 IT 类专业方向，不含未经官方确认的分数线和招生人数，避免误导填报。</p>';
    html += '</div></div>';

    return html;
  }

  /* ================= Modal / Toast ================= */

  const Modal = {
    open: function (title, html) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = html;
      document.getElementById('modalRoot').hidden = false;
    },
    close: function () {
      document.getElementById('modalRoot').hidden = true;
    }
  };

  function toast(msg) {
    const wrap = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity .3s';
      setTimeout(function () { el.remove(); }, 300);
    }, 2200);
  }

  return {
    today: today, plan: plan, study: study, practice: practiceView, guides: guides,
    stats: stats, me: me,
    openNote: noteModal, openGuide: guideModal, startPractice: startPractice, startAiQuestion: startAiQuestion,
    quiz: quiz, shuffle: shuffle, toast: toast, Modal: Modal,
    esc: esc, fmtDur: fmtDur, fmtClock: fmtClock,
    setStudyFilter: function (s, c) { studyFilter = { subject: s, chapter: c || 'all' }; },
    getStudyFilter: function () { return studyFilter; },
    setGuideTab: function (t) { guideTab = t; },
    setSchoolFilter: function (f) { schoolFilter = f; }
  };
})();
