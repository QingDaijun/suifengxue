window.Store = (function () {
  const KEY = 'gz_learn_state_v1';
  const D = window.DATA;

  const DEFAULTS = {
    version: 1,
    profile: {
      name: '',
      examDate: '2027-04-17',
      dailyMinutes: 120,
      major: 'gongli',
      subjects: ['math', 'eng', 'comp', 'zhengzhi'],
      weak: { math: 'weak', eng: 'mid', comp: 'mid', zhengzhi: 'mid', major: 'good' },
      targetSchool: '',
      startedAt: ''
    },
    days: {},
    notes: {},
    wrong: {},
    quizStats: {},
    favs: {},
    timeLog: {},
    streak: { last: '', count: 0 },
    timer: { running: false, subject: '', startedAt: 0, accumulated: 0, taskId: '' }
  };

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULTS);
      const parsed = JSON.parse(raw);
      return merge(clone(DEFAULTS), parsed);
    } catch (e) {
      return clone(DEFAULTS);
    }
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function merge(base, patch) {
    Object.keys(patch || {}).forEach(function (k) {
      const v = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        base[k] = merge(base[k], v);
      } else {
        base[k] = v;
      }
    });
    return base;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* quota */ }
  }

  /* ---------- date helpers ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return key(new Date()); }
  function parseKey(k) {
    const p = k.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function addDays(k, n) {
    const d = parseKey(k);
    d.setDate(d.getDate() + n);
    return key(d);
  }
  function daysBetween(a, b) {
    return Math.round((parseKey(b) - parseKey(a)) / 86400000);
  }
  function humanDate(k) {
    const d = parseKey(k);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function weekday(k) {
    return '周' + '日一二三四五六'[parseKey(k).getDay()];
  }

  /* ---------- profile ---------- */
  function profile() { return state.profile; }
  function setProfile(patch) {
    state.profile = merge(state.profile, patch);
    if (!state.profile.startedAt) state.profile.startedAt = todayKey();
    save();
  }

  /* ---------- 专业类别 ---------- */
  function majors() { return window.DATA_MAJORS ? window.DATA_MAJORS.MAJORS : []; }
  function major() {
    const id = state.profile.major || 'ligong';
    return window.DATA_MAJORS ? window.DATA_MAJORS.majorOf(id) : null;
  }
  /* 切换招考类别：公共课保留，专业基础课随之替换 */
  function setMajor(id) {
    if (!window.DATA_MAJORS) return;
    const m = window.DATA_MAJORS.majorOf(id);
    const old = major();
    const subs = state.profile.subjects.slice();
    // 移除所有专业基础课（除本科衔接用的 major 课外课）
    const courseIds = window.DATA_MAJORS.allMajorCourses().concat(['math']);
    courseIds.forEach(function (cid) {
      if (!subs.includes(cid)) return;
      if (cid === m.courseId) return;
      if (cid === 'major') return;      // 本科衔接课保留
      const i = subs.indexOf(cid);
      if (i >= 0) subs.splice(i, 1);
    });
    if (!subs.includes(m.courseId)) subs.unshift(m.courseId);
    // 保证公共课在列
    window.DATA_MAJORS.COMMON.forEach(function (cid) {
      if (!subs.includes(cid)) subs.push(cid);
    });
    const weak = Object.assign({}, state.profile.weak);
    if (!weak[m.courseId]) weak[m.courseId] = 'mid';
    state.profile = merge(state.profile, { major: m.id, subjects: subs, weak: weak });
    if (!state.profile.startedAt) state.profile.startedAt = todayKey();
    save();
    return m;
  }

  /* ---------- subject helpers ---------- */
  function subject(id) { return D.SUBJECTS.find(function (s) { return s.id === id; }); }
  function chapters(id) { return D.CHAPTERS[id] || []; }
  function notesOf(subjectId, chapterId) {
    return D.NOTES.filter(function (n) {
      return n.subject === subjectId && (!chapterId || n.chapter === chapterId);
    });
  }
  function questionsOf(subjectId, chapterId) {
    return D.QUESTIONS.filter(function (q) {
      return q.subject === subjectId && (!chapterId || q.chapter === chapterId);
    });
  }
  function noteById(id) { return D.NOTES.find(function (n) { return n.id === id; }); }
  function chapterName(chapterId) {
    let name = chapterId;
    Object.keys(D.CHAPTERS).forEach(function (sid) {
      const c = D.CHAPTERS[sid].find(function (x) { return x.id === chapterId; });
      if (c) name = c.name;
    });
    return name;
  }
  function chapterOf(subjectId, chapterId) {
    return (D.CHAPTERS[subjectId] || []).find(function (c) { return c.id === chapterId; });
  }

  /* ---------- day / tasks ---------- */
  function ensureDay(k) {
    k = k || todayKey();
    if (!state.days[k]) {
      state.days[k] = { tasks: buildTasks(k), generatedAt: Date.now(), reviewed: false };
      save();
    }
    return state.days[k];
  }

  function buildTasks(k) {
    const subjects = state.profile.subjects.slice();
    const tasks = [];
    const dayIdx = state.profile.startedAt ? Math.max(0, daysBetween(state.profile.startedAt, k)) : 0;
    const daily = state.profile.dailyMinutes || 120;

    // 1. 错题复习优先
    const due = dueWrongs(k);
    if (due.length) {
      tasks.push({
        id: k + '-review',
        type: 'review',
        title: '错题复习 · ' + due.length + ' 题到期',
        subject: 'wrong',
        chapter: '',
        noteId: '',
        minutes: Math.min(30, Math.max(10, due.length * 2)),
        done: false,
        link: '#/practice?tab=wrong'
      });
    }

    // 2. 主体任务：按科目权重轮转，每个科目取一个知识点 + 一个练习
    const ordered = orderSubjects(subjects, dayIdx);
    let budget = daily - tasks.reduce(function (s, t) { return s + t.minutes; }, 0);

    ordered.forEach(function (sid, i) {
      if (budget <= 0) return;
      const note = nextNote(sid);
      // 高等数学 150 分权重最高，分配更多时长
      const mins = sid === 'math' ? 45 : (sid === 'eng' ? 30 : (sid === 'comp' ? 25 : 20));
      if (note) {
        const vid = videoFor(sid, note.chapter);
        tasks.push({
          id: k + '-learn-' + sid + '-' + i,
          type: 'learn',
          title: note.title,
          subject: sid,
          chapter: note.chapter,
          noteId: note.id,
          minutes: Math.min(mins, budget),
          done: false,
          video: vid || null,
          link: '#/study'
        });
        budget -= mins;
      }
      const q = D.QUESTIONS.filter(function (x) { return x.subject === sid; });
      if (q.length && budget > 0) {
        tasks.push({
          id: k + '-quiz-' + sid + '-' + i,
          type: 'quiz',
          title: '章节练习 · ' + subject(sid).name + ' · ' + chapterName(pickChapter(sid, dayIdx + i)),
          subject: sid,
          chapter: pickChapter(sid, dayIdx + i),
          noteId: '',
          minutes: Math.min(20, budget),
          done: false,
          link: '#/practice'
        });
        budget -= 20;
      }
    });

    // 3. 补足：按剩余预算补最有价值的内容（高数计算题 > 时政 > 英语背诵）
    if (budget > 10) {
      const extras = [
        { sid: 'math', ch: 'math-indef', title: '高等数学计算题强化 · 换元积分与分部积分' },
        { sid: 'zhengzhi', ch: 'zp-sq', title: '政治时政与核心框架背诵' },
        { sid: 'eng', ch: 'eng-write', title: '英语长难句与作文模板背诵' }
      ];
      let placed = false;
      for (let i = 0; i < extras.length; i++) {
        const e = extras[i];
        if (budget <= 10) break;
        if (state.profile.subjects.indexOf(e.sid) < 0) continue;
        tasks.push({
          id: k + '-extra-' + e.sid,
          type: 'extra',
          title: e.title,
          subject: e.sid,
          chapter: e.ch,
          noteId: '',
          minutes: Math.min(25, budget),
          done: false,
          video: videoFor(e.sid, e.ch),
          link: '#/study'
        });
        budget -= 25;
        placed = true;
      }
      if (!placed) budget = 0;
    }
    return tasks;
  }

  function pickChapter(sid, seed) {
    const list = chapters(sid);
    if (!list.length) return '';
    return list[seed % list.length].id;
  }

  /* ---------- 视频课程映射：任务 → 对应 B 站课程 ---------- */
  function videoFor(subjectId, chapterId) {
    const VD = window.VIDEOS;
    if (!VD) return null;
    const pool = subjectId === 'math' ? VD.MATH : (subjectId === 'eng' ? VD.ENGLISH : null);
    if (!pool) return null;

    // 高数：按章节顺序推进课程，避免每天跳着看
    if (subjectId === 'math') {
      const order = ['math-limit', 'math-deriv', 'math-app', 'math-indef', 'math-def', 'math-ode', 'math-multi', 'math-double'];
      const idx = order.indexOf(chapterId);
      if (idx < 0) return null;
      const stage = idx <= 1 ? '基础' : (idx <= 4 ? '强化' : '冲刺');
      const list = VD.MATH.filter(function (v) { return v.stage === stage; });
      if (!list.length) return null;
      const v = list[idx % list.length];
      return { bv: v.bv, title: v.title, url: 'https://www.bilibili.com/video/' + v.bv };
    }

    // 英语：词汇与语法交替，阅读与技巧按阶段
    if (chapterId === 'eng-basic') {
      const v = VD.ENGLISH.find(function (x) { return x.bv === 'BV12UDNBQEMS'; });
      return v ? { bv: v.bv, title: v.title, url: 'https://www.bilibili.com/video/' + v.bv } : null;
    }
    if (chapterId === 'eng-write') {
      const v = VD.ENGLISH.find(function (x) { return x.bv === 'BV1JnquBnEwp'; });
      return v ? { bv: v.bv, title: v.title, url: 'https://www.bilibili.com/video/' + v.bv } : null;
    }
    if (chapterId === 'eng-read') {
      const v = VD.ENGLISH.find(function (x) { return x.bv === 'BV1H4Ej6eEiA'; });
      return v ? { bv: v.bv, title: v.title, url: 'https://www.bilibili.com/video/' + v.bv } : null;
    }
    if (chapterId === 'eng-cloze') {
      const v = VD.ENGLISH.find(function (x) { return x.bv === 'BV1QcEv6PEzK'; });
      return v ? { bv: v.bv, title: v.title, url: 'https://www.bilibili.com/video/' + v.bv } : null;
    }
    return null;
  }

  function orderSubjects(subs, dayIdx) {
    // 薄弱科目优先，再按权重交错
    const rank = { weak: 0, mid: 1, good: 2 };
    const sorted = subs.slice().sort(function (a, b) {
      const ra = rank[state.profile.weak[a] || 'mid'];
      const rb = rank[state.profile.weak[b] || 'mid'];
      if (ra !== rb) return ra - rb;
      return (subject(b).weight || 20) - (subject(a).weight || 20);
    });
    // 每天轮换起点，避免总是同一科目在前
    const shift = dayIdx % sorted.length;
    return sorted.slice(shift).concat(sorted.slice(0, shift));
  }

  function nextNote(sid) {
    const list = notesOf(sid);
    const learned = state.notes;
    for (let i = 0; i < list.length; i++) {
      if (!learned[list[i].id] || !learned[list[i].id].done) return list[i];
    }
    return list[0];
  }

  function tasks(k) { return ensureDay(k).tasks; }

  function toggleTask(taskId) {
    const k = todayKey();
    const day = ensureDay(k);
    const t = day.tasks.find(function (x) { return x.id === taskId; });
    if (!t) return null;
    t.done = !t.done;
    if (t.done) {
      if (t.type === 'learn' && t.noteId) {
        state.notes[t.noteId] = { done: true, at: Date.now() };
      }
      if (t.type === 'quiz') {
        const st = state.quizStats[t.subject] || (state.quizStats[t.subject] = { answered: 0, correct: 0, doneChapters: {} });
        st.doneChapters[t.chapter] = (st.doneChapters[t.chapter] || 0) + 1;
      }
    }
    updateStreak(k);
    save();
    return t;
  }

  function regenerate(k) {
    k = k || todayKey();
    state.days[k] = { tasks: buildTasks(k), generatedAt: Date.now(), reviewed: false };
    save();
  }

  /* ---------- note progress ---------- */
  function noteState(id) { return state.notes[id] || { done: false, at: 0 }; }
  function markNote(id, done) {
    state.notes[id] = { done: !!done, at: Date.now() };
    save();
  }
  function notesProgress(subjectId) {
    const list = notesOf(subjectId);
    const done = list.filter(function (n) { return noteState(n.id).done; }).length;
    return { done: done, total: list.length };
  }

  /* ---------- quiz ---------- */
  function recordAnswer(q, correct) {
    const st = state.quizStats[q.subject] || (state.quizStats[q.subject] = { answered: 0, correct: 0, doneChapters: {} });
    st.answered += 1;
    if (correct) st.correct += 1;
    const w = state.wrong[q.id] || (state.wrong[q.id] = { count: 0, streak: 0, lastWrong: '', lastResult: '' });
    w.lastResult = correct ? 'right' : 'wrong';
    if (correct) {
      w.streak += 1;
    } else {
      w.count += 1;
      w.streak = 0;
      w.lastWrong = todayKey();
    }
    save();
  }

  function dueWrongs(k) {
    k = k || todayKey();
    return Object.keys(state.wrong).filter(function (id) {
      const w = state.wrong[id];
      if (!w.lastWrong) return false;
      const gap = daysBetween(w.lastWrong, k);
      return gap < 2 || (w.streak < 2 && gap < 7);
    });
  }

  function wrongList() {
    return Object.keys(state.wrong).map(function (id) {
      const q = D.QUESTIONS.find(function (x) { return x.id === id; });
      return q ? { q: q, w: state.wrong[id] } : null;
    }).filter(Boolean).sort(function (a, b) {
      return (b.w.count - a.w.count) || (b.w.lastWrong > a.w.lastWrong ? 1 : -1);
    });
  }

  function removeWrong(id) {
    delete state.wrong[id];
    save();
  }

  /* ---------- timer & time log ---------- */
  function tick() {
    const t = state.timer;
    if (!t.running || !t.startedAt) return 0;
    const now = Date.now();
    const delta = Math.floor((now - t.startedAt) / 1000);
    if (delta <= 0) return 0;
    t.startedAt = now;
    t.accumulated += delta;
    const k = todayKey();
    state.timeLog[k] = (state.timeLog[k] || 0) + delta;
    save();
    return t.accumulated;
  }

  function startTimer(subjectId, taskId) {
    const t = state.timer;
    if (t.running) return;
    t.running = true;
    t.subject = subjectId || '';
    t.taskId = taskId || '';
    t.startedAt = Date.now();
    save();
  }

  function stopTimer() {
    const t = state.timer;
    if (!t.running) return;
    tick();
    t.running = false;
    t.startedAt = 0;
    save();
  }

  function timerState() { return state.timer; }

  function todaySeconds() { return state.timeLog[todayKey()] || 0; }

  function updateStreak(k) {
    const s = state.streak;
    if (s.last === k) { save(); return; }
    if (s.last && daysBetween(s.last, k) === 1) s.count += 1;
    else s.count = 1;
    s.last = k;
    save();
  }

  function streak() { return state.streak.count; }

  /* ---------- stats ---------- */
  function weekSeconds() {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(todayKey(), -i);
      out.push({ date: k, seconds: state.timeLog[k] || 0 });
    }
    return out;
  }

  function weekCompletion() {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(todayKey(), -i);
      const day = state.days[k];
      const total = day ? day.tasks.length : 0;
      const done = day ? day.tasks.filter(function (t) { return t.done; }).length : 0;
      out.push({ date: k, total: total, done: done });
    }
    return out;
  }

  function subjectAccuracy() {
    return state.profile.subjects.map(function (sid) {
      const st = state.quizStats[sid] || { answered: 0, correct: 0 };
      return {
        id: sid,
        name: subject(sid).name,
        answered: st.answered,
        correct: st.correct,
        rate: st.answered ? Math.round((st.correct / st.answered) * 100) : 0
      };
    });
  }

  /* ---------- favs ---------- */
  function toggleFav(id) {
    if (state.favs[id]) delete state.favs[id];
    else state.favs[id] = Date.now();
    save();
    return !!state.favs[id];
  }
  function isFav(id) { return !!state.favs[id]; }
  function favList() {
    return Object.keys(state.favs).map(function (id) {
      const g = D.GUIDES.find(function (x) { return x.id === id; });
      const n = D.NOTES.find(function (x) { return x.id === id; });
      return g ? { type: 'guide', item: g } : (n ? { type: 'note', item: n } : null);
    }).filter(Boolean);
  }

  /* ---------- countdown ---------- */
  function daysLeft() {
    const p = state.profile.examDate;
    if (!p) return null;
    return daysBetween(todayKey(), p);
  }

  function reset() {
    state = clone(DEFAULTS);
    state.profile.startedAt = todayKey();
    save();
  }

  function exportJson() { return JSON.stringify(state, null, 2); }

  function importJson(text) {
    const parsed = JSON.parse(text);
    state = merge(clone(DEFAULTS), parsed);
    save();
  }

  return {
    state: function () { return state; },
    save: save,
    profile: profile,
    setProfile: setProfile,
    majors: majors,
    major: major,
    setMajor: setMajor,
    subject: subject,
    chapters: chapters,
    notesOf: notesOf,
    questionsOf: questionsOf,
    noteById: noteById,
    chapterName: chapterName,
    chapterOf: chapterOf,
    videoFor: videoFor,
    ensureDay: ensureDay,
    tasks: tasks,
    toggleTask: toggleTask,
    regenerate: regenerate,
    noteState: noteState,
    markNote: markNote,
    notesProgress: notesProgress,
    recordAnswer: recordAnswer,
    dueWrongs: dueWrongs,
    wrongList: wrongList,
    removeWrong: removeWrong,
    tick: tick,
    startTimer: startTimer,
    stopTimer: stopTimer,
    timerState: timerState,
    todaySeconds: todaySeconds,
    streak: streak,
    weekSeconds: weekSeconds,
    weekCompletion: weekCompletion,
    subjectAccuracy: subjectAccuracy,
    toggleFav: toggleFav,
    isFav: isFav,
    favList: favList,
    daysLeft: daysLeft,
    reset: reset,
    exportJson: exportJson,
    importJson: importJson,
    todayKey: todayKey,
    addDays: addDays,
    daysBetween: daysBetween,
    humanDate: humanDate,
    weekday: weekday
  };
})();
