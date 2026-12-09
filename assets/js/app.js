(function () {
  const S = window.Store;
  const V = window.Views;

  const ROUTES = {
    today: { title: '今日学习', sub: '按计划推进，先做今天的第一项', render: function () { return V.today(); } },
    plan: { title: '学习计划', sub: '设定目标与基础，任务自动生成', render: function () { return V.plan(); } },
    study: { title: '学习资料库', sub: '知识点讲解 · 考点 · 例题 · 易错点', render: function () { return V.study(); } },
    video: { title: '视频课程', sub: '宋浩讲高数 · 刘晓艳讲英语 · 视频与阶段搭配', render: function () { return window.VideoView.render(); } },
    practice: { title: '刷题与错题本', sub: '刷过的题会自动记录正确率', render: function () { return V.practice(); } },
    guides: { title: '攻略与院校', sub: '备考方法 · 报名流程 · 院校参考', render: function () { return V.guides(); } },
    score: { title: '分数线与目标分', sub: '逐年省控线 · 院校官方录取分 · 目标测算', render: function () { return window.ScoreView.render(); } },
    stats: { title: '学习统计', sub: '用数据看进度和薄弱点', render: function () { return V.stats(); } },
    me: { title: '个人中心', sub: '数据本地保存，可导出备份', render: function () { return V.me(); } }
  };

  let current = 'today';

  window.App = {
    render: function () { render(); },
    route: function (r) { location.hash = '#/' + r; }
  };

  function route() {
    const hash = (location.hash || '#/today').replace('#/', '');
    const name = ROUTES[hash] ? hash : 'today';
    current = name;
    const r = ROUTES[name];
    document.getElementById('pageTitle').textContent = r.title;
    document.getElementById('pageSub').textContent = r.sub;
    document.querySelectorAll('.nav-item').forEach(function (el) {
      el.classList.toggle('active', el.dataset.route === name);
    });
    document.querySelectorAll('.tab-item').forEach(function (el) {
      el.classList.toggle('active', el.dataset.route === name);
    });
    render();
  }

  function render() {
    const r = ROUTES[current];
    const view = document.getElementById('view');
    view.innerHTML = r.render();
    if (current === 'today') injectTimerBar();
    updateChrome();
  }

  function updateChrome() {
    const left = S.daysLeft();
    // 侧边栏副标题跟随当前招考类别
    const mj = S.major();
    const sub = document.querySelector('.brand-sub');
    if (sub && mj) sub.textContent = '江西专升本 · ' + mj.name;
    const cd = document.getElementById('countdownMini');
    if (cd) {
      cd.innerHTML = '距离考试<b>' + (left == null ? '未设置' : (left < 0 ? '已结束' : left + ' 天')) + '</b>' +
        (S.profile().examDate || '去学习计划设置考试日期');
    }
    const pill = document.getElementById('streakPill');
    if (pill) {
      pill.innerHTML = '连续打卡 <b>' + S.streak() + '</b> 天 · 今日学习 <b>' + V.fmtDur(S.todaySeconds()) + '</b>';
    }
  }

  /* ---------- 图标 ---------- */
  const ICONS = {
    today: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.6 9.6h16.8M8.2 3.4v3.2M15.8 3.4v3.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="15.4" r="1.9"/>',
    plan: '<path d="M4.8 6h13M4.8 12h9M4.8 18h13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="18.4" cy="12" r="2.3"/>',
    study: '<path d="M3.6 5.6c2.7-1.4 5.4-1.4 8.4 0v12.8c-3-1.4-5.7-1.4-8.4 0V5.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M20.4 5.6c-1.9-1.1-3.9-1.4-6-1v12.8c2.1-.4 4.1-.1 6 1V5.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    practice: '<path d="M4.6 19.4l.9-3.6L15.9 5.4l2.7 2.7L8.2 18.5l-3.6.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14.3 7l2.7 2.7" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    guides: '<path d="M12 3.6l7.4 3.1v6.1c0 4-3 7.1-7.4 8.1-4.4-1-7.4-4.1-7.4-8.1V6.7L12 3.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 11.3l2.2 2.2 4-4.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    stats: '<rect x="3.8" y="13" width="3.7" height="7.2" rx="1.1"/><rect x="10.2" y="8.4" width="3.7" height="11.8" rx="1.1"/><rect x="16.5" y="4.4" width="3.7" height="15.8" rx="1.1"/>',
    video: '<rect x="2.8" y="5.4" width="18.4" height="13.2" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10.2 9.4l5 2.6-5 2.6V9.4z"/>',
    score: '<path d="M3.6 19.4h16.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="5.4" y="12.6" width="3" height="4.4" rx="1"/><rect x="10.5" y="8.4" width="3" height="8.6" rx="1"/><rect x="15.6" y="5" width="3" height="12" rx="1"/>',
    me: '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.9 19.9c.6-3.8 3.6-6.1 7.1-6.1s6.5 2.3 7.1 6.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
  };

  function paintIcons() {
    document.querySelectorAll('[data-ico]').forEach(function (el) {
      const key = el.dataset.ico;
      if (!ICONS[key]) return;
      el.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden="true">' + ICONS[key] + '</svg>';
      el.style.background = 'transparent';
    });
  }

  /* ---------- 专注计时器 ---------- */
  let timerId = null;

  function injectTimerBar() {
    const t = S.timerState();
    if (!t.running) return;
    const view = document.getElementById('view');
    const bar = document.createElement('div');
    bar.className = 'timer-float';
    bar.style.marginBottom = '16px';
    bar.innerHTML =
      '<div><div class="timer-time running" id="timerText">' + V.fmtClock(t.accumulated) + '</div>' +
      '<div class="list-meta" style="margin:0">专注中 · ' + (t.subject ? V.esc(S.subject(t.subject).name) : '自由专注') + '</div></div>' +
      '<div class="btn-row"><button class="btn btn-primary btn-sm" data-action="stop-timer">结束专注</button></div>';
    view.insertBefore(bar, view.firstChild);
    startTicking();
  }

  function startTicking() {
    if (timerId) return;
    timerId = setInterval(function () {
      const t = S.timerState();
      if (!t.running) {
        clearInterval(timerId);
        timerId = null;
        return;
      }
      const acc = S.tick();
      const el = document.getElementById('timerText');
      if (el) el.textContent = V.fmtClock(acc);
      const pill = document.getElementById('streakPill');
      if (pill) pill.innerHTML = '连续打卡 <b>' + S.streak() + '</b> 天 · 今日学习 <b>' + V.fmtDur(S.todaySeconds()) + '</b>';
    }, 1000);
  }

  /* ---------- 事件 ---------- */
  /* 学习计划设置项即时保存 */
  function applyProfileInputs(showToast) {
    const name = document.getElementById('pf-name');
    const exam = document.getElementById('pf-exam');
    const minutes = document.getElementById('pf-minutes');
    const school = document.getElementById('pf-school');
    if (!name && !exam && !minutes && !school) return;
    const patch = {};
    if (name) patch.name = name.value.trim();
    if (exam && exam.value) patch.examDate = exam.value;
    if (minutes && minutes.value) patch.dailyMinutes = Math.max(30, Math.min(720, parseInt(minutes.value, 10) || 120));
    if (school) patch.targetSchool = school.value.trim();
    const before = S.profile().examDate;
    S.setProfile(patch);
    if (patch.examDate && patch.examDate !== before) S.regenerate();
    else S.regenerate();
    render();
    if (showToast) {
      const left = S.daysLeft();
      V.toast('已更新：剩余 ' + (left == null ? '未设置' : left + ' 天') + '，阶段路线与今日任务同步调整');
    }
  }

  function onClick(e) {
    const closeAi = e.target.closest('[data-close-ai-modal]');
    if (closeAi) {
      document.getElementById('aiModalRoot').hidden = true;
      return;
    }

    const aiEl = e.target.closest('[data-action^="ai-"]');
    if (aiEl) {
      window.AI.onAction(aiEl.dataset.action, aiEl);
      return;
    }

    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) { V.Modal.close(); return; }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;
    const v = el.dataset.v;

    switch (action) {
      case 'toggle-task': {
        const t = S.toggleTask(id);
        if (t && t.done) V.toast('完成：' + t.title);
        render();
        break;
      }
      case 'regen-day':
        S.regenerate();
        V.toast('今日任务已重新排');
        render();
        break;
      case 'open-note':
        V.openNote(id);
        break;
      case 'mark-note':
        S.markNote(id, true);
        V.toast('已标记为掌握');
        V.Modal.close();
        render();
        break;
      case 'fav': {
        const on = S.toggleFav(id);
        V.toast(on ? '已收藏' : '已取消收藏');
        if (!V.Modal.open && false) { /* noop */ }
        const root = document.getElementById('modalRoot');
        const wasOpen = !root.hidden;
        if (wasOpen) {
          const gid = id;
          const g = window.DATA.GUIDES.find(function (x) { return x.id === gid; });
          if (g) V.openGuide(gid);
        }
        render();
        break;
      }
      case 'go-practice':
        V.quiz.tab = 'chapter';
        V.quiz.subject = el.dataset.sub || 'eng';
        V.quiz.chapter = el.dataset.ch || '';
        location.hash = '#/practice';
        break;
      case 'go-practice-sub':
        V.quiz.tab = 'chapter';
        V.quiz.subject = el.dataset.sub;
        V.quiz.chapter = '';
        location.hash = '#/practice';
        break;
      case 'go-wrong':
        V.quiz.tab = 'wrong';
        location.hash = '#/practice';
        break;
      case 'goto':
        location.hash = '#/' + v;
        break;
      case 'filter-subject':
        V.setStudyFilter(v, 'all');
        render();
        break;
      case 'filter-chapter':
        V.setStudyFilter(V.getStudyFilter().subject, v);
        render();
        break;
      case 'filter-school':
        V.setSchoolFilter(v);
        render();
        break;
      case 'guide-tab':
        V.setGuideTab(v);
        render();
        break;
      case 'open-guide':
        V.openGuide(id);
        break;
      case 'set-target':
        S.setProfile({ targetSchool: el.dataset.name });
        V.toast('已设为目标院校：' + el.dataset.name);
        render();
        break;
      case 'toggle-subject': {
        const p = S.profile();
        const subs = p.subjects.slice();
        const i = subs.indexOf(id);
        if (i >= 0) { if (subs.length > 1) subs.splice(i, 1); }
        else subs.push(id);
        S.setProfile({ subjects: subs });
        S.regenerate();
        render();
        break;
      }
      case 'set-major': {
        const m = S.setMajor(v);
        S.regenerate();
        V.setStudyFilter('all', 'all');
        V.toast(m ? ('已切换到 ' + m.name + '，专业课：' + m.courseName) : '已切换专业类别');
        render();
        break;
      }
      case 'set-weak':
        S.setProfile({ weak: Object.assign({}, S.profile().weak, (function () { const w = Object.assign({}, S.profile().weak); w[id] = v; return w; })()) });
        S.regenerate();
        render();
        break;
      case 'save-profile': {
        const name = document.getElementById('pf-name');
        const exam = document.getElementById('pf-exam');
        const minutes = document.getElementById('pf-minutes');
        const school = document.getElementById('pf-school');
        const patch = {};
        if (name) patch.name = name.value.trim();
        if (exam && exam.value) patch.examDate = exam.value;
        if (minutes && minutes.value) patch.dailyMinutes = Math.max(30, Math.min(720, parseInt(minutes.value, 10) || 120));
        if (school) patch.targetSchool = school.value.trim();
        S.setProfile(patch);
        S.regenerate();
        V.toast('设置已保存，今日任务已更新');
        render();
        break;
      }
      case 'timer-task': {
        const t = S.tasks().find(function (x) { return x.id === id; });
        S.startTimer(t ? t.subject : '', id);
        V.toast('专注开始，先专注 25 分钟');
        render();
        break;
      }
      case 'stop-timer':
        S.stopTimer();
        V.toast('专注结束，已记录 ' + V.fmtDur(S.timerState().accumulated));
        render();
        break;
      /* 刷题 */
      case 'practice-tab':
        V.quiz.tab = v;
        if (v !== 'chapter' && v !== 'wrong') V.quiz.list = [];
        render();
        break;
      case 'practice-subject':
        V.quiz.subject = v;
        V.quiz.chapter = '';
        render();
        break;
      case 'practice-chapter-pick':
        V.quiz.chapter = v;
        render();
        break;
      case 'practice-start-chapter': {
        const ch = V.quiz.chapter;
        let list = ch ? S.questionsOf(V.quiz.subject, ch) : S.questionsOf(V.quiz.subject);
        if (!list.length) { V.toast('该章节暂无题目'); break; }
        V.startPractice(V.shuffle(list), 'practice');
        break;
      }
      case 'practice-ai-gen': {
        if (!window.AI || !window.AI.generateQuestion) { V.toast('AI 未就绪'); break; }
        const subj = V.quiz.subject;
        const ch = V.quiz.chapter;
        const btn = el;
        if (btn) { btn.disabled = true; btn.textContent = '正在出题…'; }
        V.toast('AI 正在按考点出题，稍等几秒…');
        window.AI.generateQuestion(subj, ch).then(function (q) {
          V.startAiQuestion(q);
          V.toast('题目已生成');
        }).catch(function (e) {
          V.toast('出题失败：' + (e && e.message ? e.message : e));
          render();
        });
        break;
      }
      case 'practice-start-random': {
        const list = V.shuffle(window.DATA.QUESTIONS).slice(0, 20);
        V.startPractice(list, 'practice');
        break;
      }
      case 'practice-start-mock': {
        const all = window.DATA.QUESTIONS;
        const list = [];
        // 按真实卷面结构抽题：公共基础课三门 + 专业基础课
        [['zhengzhi', 5], ['eng', 8], ['comp', 6], ['math', 9]].forEach(function (pair) {
          const sid = pair[0];
          const sub = V.shuffle(all.filter(function (q) { return q.subject === sid; }));
          list.push.apply(list, sub.slice(0, pair[1]));
        });
        V.startPractice(V.shuffle(list), 'mock');
        break;
      }
      case 'practice-start-wrong': {
        const list = S.wrongList().map(function (x) { return x.q; });
        if (!list.length) { V.toast('错题本是空的'); break; }
        V.startPractice(list, 'wrong');
        break;
      }
      case 'practice-exit':
        V.quiz.list = [];
        V.quiz.mode = 'browse';
        render();
        break;
      case 'pick-answer':
        if (V.quiz.revealed) break;
        V.quiz.picked = parseInt(el.dataset.i, 10);
        render();
        break;
      case 'submit-answer': {
        if (V.quiz.picked == null) break;
        const q = V.quiz.list[V.quiz.index];
        const correct = V.quiz.picked === q.answer;
        V.quiz.revealed = true;
        V.quiz.answered += 1;
        if (correct) V.quiz.correct += 1;
        S.recordAnswer(q, correct);
        render();
        break;
      }
      case 'next-question':
        V.quiz.index += 1;
        V.quiz.picked = null;
        V.quiz.revealed = false;
        if (V.quiz.index >= V.quiz.list.length) {
          const acc = V.quiz.answered ? Math.round((V.quiz.correct / V.quiz.answered) * 100) : 0;
          V.toast('本轮完成：' + V.quiz.correct + '/' + V.quiz.answered + '，正确率 ' + acc + '%');
        }
        render();
        break;
      case 'remove-wrong':
        S.removeWrong(id);
        V.toast('已移出错题本');
        render();
        break;
      /* 分数线模块 */
      case 'score-tab':
        window.ScoreView.setTab(v);
        render();
        break;
      case 'score-cat':
        window.ScoreView.setCat(v);
        render();
        break;
      /* 视频课程 */
      case 'video-tab':
        window.VideoView.setTab(v);
        render();
        break;
      case 'copy-link': {
        const url = 'https://www.bilibili.com/video/' + id;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            V.toast('链接已复制');
          }, function () { V.toast(url); });
        } else {
          V.toast(url);
        }
        break;
      }
      case 'mark-video': {
        const seen = S.state().videosSeen || (S.state().videosSeen = {});
        if (seen[id]) delete seen[id];
        else seen[id] = Date.now();
        S.save();
        V.toast(seen[id] ? '已标记为看过' : '已取消标记');
        render();
        break;
      }
      case 'calc-total':
        // 输入中不重绘，避免失焦；用 change 事件另行处理
        window.ScoreView.setCalc('total', parseInt(el.value, 10) || 0);
        break;
      case 'calc-target': {
        const opt = el.options[el.selectedIndex];
        const label = opt ? opt.text.replace(/（.*$/, '') : '';
        window.ScoreView.setCalc('target', label);
        render();
        break;
      }
      case 'practice-chapter': {
        V.Modal.close();
        V.quiz.tab = 'chapter';
        V.quiz.subject = el.dataset.sub;
        V.quiz.chapter = el.dataset.ch;
        location.hash = '#/practice';
        break;
      }
      /* 数据 */
      case 'export-data': {
        const blob = new Blob([S.exportJson()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'gz_learn_backup_' + S.todayKey() + '.json';
        a.click();
        V.toast('数据已导出');
        break;
      }
      case 'import-data': {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'application/json';
        inp.onchange = function () {
          const f = inp.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = function () {
            try {
              S.importJson(reader.result);
              V.toast('导入成功');
              render();
            } catch (e) {
              V.toast('文件格式不正确');
            }
          };
          reader.readAsText(f);
        };
        inp.click();
        break;
      }
      case 'reset-data':
        if (confirm('确定清空全部学习数据？此操作不可撤销。')) {
          S.reset();
          V.toast('已重置');
          route();
        }
        break;
      default:
        break;
    }
  }

  /* ---------- 主题 ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('gz_theme', t);
  }

  function initTheme() {
    const saved = localStorage.getItem('gz_theme');
    if (saved) applyTheme(saved);
    document.getElementById('themeToggle').addEventListener('click', function () {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    initTheme();
    paintIcons();
    document.addEventListener('click', onClick);
    // 入场幕布：动画播完移除节点，避免常驻遮挡
    const introEl = document.getElementById('intro');
    if (introEl) {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) introEl.remove();
      else setTimeout(function () { introEl.remove(); }, 2900);
    }
    if (window.AI) window.AI.init();
  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-action="calc-total"]');
    if (el) {
      window.ScoreView.setCalc('total', parseInt(el.value, 10) || 0);
      render();
      return;
    }
    // 学习计划里的设置项：改完立即生效（阶段路线、倒计时、今日任务同步更新）
    const id = e.target.id;
    if (id === 'pf-exam' || id === 'pf-minutes' || id === 'pf-name' || id === 'pf-school') {
      applyProfileInputs(true);
    }
  });
  // 文本框失焦时也保存，避免用户改完直接切走
  document.addEventListener('blur', function (e) {
    const id = e.target.id;
    if (id === 'pf-name' || id === 'pf-school') applyProfileInputs(false);
  }, true);
    window.addEventListener('hashchange', route);
    route();
    // 跨天自动刷新任务
    setInterval(function () {
      if (S.state()._day !== S.todayKey()) {
        S.state()._day = S.todayKey();
        S.ensureDay();
        render();
      }
    }, 60000);
    // 计时器心跳
    setInterval(function () {
      if (S.timerState().running) startTicking();
    }, 5000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
