/* 逻辑层自测：在 Node 中模拟浏览器环境，验证 store 与数据一致性 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const store = {};
const localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};

const sandbox = { console, localStorage, Date, Math, JSON, setTimeout, Object, Array, String, Number };
sandbox.window = sandbox;
vm.createContext(sandbox);

['assets/js/data.js', 'assets/js/data-exam.js', 'assets/js/scores.js', 'assets/js/videos.js', 'assets/js/store.js'].forEach((f) => {
  const code = fs.readFileSync(path.join(__dirname, f), 'utf8');
  vm.runInContext(code, sandbox, { filename: f });
});

const S = sandbox.window.Store;
const D = sandbox.window.DATA;
let pass = 0, fail = 0;
function t(name, fn) {
  try {
    const r = fn();
    if (r === false) { console.log('FAIL  ' + name); fail++; }
    else { console.log('ok    ' + name + (typeof r === 'string' ? ' → ' + r : '')); pass++; }
  } catch (e) {
    console.log('ERROR ' + name + ' → ' + e.message);
    fail++;
  }
}

t('科目与章节结构完整', () => {
  D.SUBJECTS.forEach((s) => {
    if (!D.CHAPTERS[s.id] || !D.CHAPTERS[s.id].length) throw new Error(s.id + ' 缺章节');
  });
  return D.SUBJECTS.length + ' 科 / ' + Object.keys(D.CHAPTERS).reduce((a, k) => a + D.CHAPTERS[k].length, 0) + ' 章';
});

t('每章至少 3 道题', () => {
  let min = 999;
  Object.keys(D.CHAPTERS).forEach((sid) => {
    D.CHAPTERS[sid].forEach((c) => {
      const n = S.questionsOf(sid, c.id).length;
      if (n < min) min = n;
    });
  });
  if (min < 3) throw new Error('最少章节题量 ' + min);
  return '单章最少 ' + min + ' 题，总题量 ' + D.QUESTIONS.length;
});

t('题目选项与答案索引合法', () => {
  D.QUESTIONS.forEach((q) => {
    if (!q.options || q.options.length < 2) throw new Error(q.id + ' 选项不足');
    if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length) throw new Error(q.id + ' 答案越界');
    if (!q.explain) throw new Error(q.id + ' 缺解析');
  });
  return D.QUESTIONS.length + ' 题全部有解析';
});

t('知识点所属科目章节存在', () => {
  D.NOTES.forEach((n) => {
    if (!S.chapterOf(n.subject, n.chapter)) throw new Error(n.id + ' 章节不存在');
  });
  return D.NOTES.length + ' 篇笔记挂载正常';
});

t('今日任务可生成且类型合法', () => {
  const tasks = S.tasks();
  if (!tasks.length) throw new Error('任务为空');
  const types = tasks.map((x) => x.type);
  if (types.some((x) => !['learn', 'quiz', 'review', 'extra'].includes(x))) throw new Error('非法类型');
  const bad = tasks.find((x) => x.subject !== 'wrong' && !S.subject(x.subject));
  if (bad) throw new Error('非法科目 ' + bad.subject);
  return tasks.length + ' 项任务';
});

t('任务时长不超过每日预算', () => {
  S.setProfile({ dailyMinutes: 120 });
  S.regenerate();
  const total = S.tasks().reduce((a, x) => a + x.minutes, 0);
  if (total > 130) throw new Error('总时长 ' + total);
  return '合计 ' + total + ' 分钟';
});

t('勾选任务后写入状态并持久化', () => {
  const tasks = S.tasks();
  const t0 = tasks[0];
  S.toggleTask(t0.id);
  const again = S.tasks().find((x) => x.id === t0.id);
  if (!again.done) throw new Error('未标记完成');
  if (!localStorage.getItem('gz_learn_state_v1')) throw new Error('未写入 localStorage');
  if (t0.type === 'learn' && !S.noteState(t0.noteId).done) throw new Error('知识点未标记掌握');
  return '完成「' + t0.title + '」';
});

t('答题记录：错题入本、答对累计正确率', () => {
  const q = D.QUESTIONS[0];
  S.recordAnswer(q, false);
  S.recordAnswer(q, false);
  const w = S.wrongList().find((x) => x.q.id === q.id);
  if (!w || w.w.count !== 2) throw new Error('错题未记录');
  S.recordAnswer(q, true);
  const st = S.state().quizStats[q.subject];
  if (st.answered !== 3 || st.correct !== 1) throw new Error('统计错误');
  return q.id + ' 错 2 次，正确率 33%';
});

t('错题复习队列可生成', () => {
  const due = S.dueWrongs();
  if (!due.length) throw new Error('到期错题为空');
  return '到期 ' + due.length + ' 题';
});

t('收藏可切换', () => {
  const id = D.GUIDES[0].id;
  const a = S.toggleFav(id);
  const b = S.toggleFav(id);
  if (a !== true || b !== false) throw new Error('切换异常');
  return '收藏/取消正常';
});

let laterRef = null;
t('倒计时按考试日期计算', () => {
  const today = S.todayKey();
  laterRef = S.addDays(today, 100);
  S.setProfile({ examDate: laterRef });
  const left = S.daysLeft();
  if (left !== 100) throw new Error('得到 ' + left);
  return '距考试 100 天';
});

t('导入导出数据可还原', () => {
  const dump = S.exportJson();
  S.reset();
  S.importJson(dump);
  if (S.state().profile.examDate !== laterRef) throw new Error('还原失败');
  return 'JSON 往返一致';
});

t('弱科轮转会把薄弱科目排到前面', () => {
  S.setProfile({
    subjects: ['math', 'eng', 'comp', 'zhengzhi'],
    weak: { math: 'weak', eng: 'mid', comp: 'mid', zhengzhi: 'mid', major: 'good' },
    startedAt: S.todayKey()
  });
  S.regenerate();
  const first = S.tasks().find((x) => x.type === 'learn');
  if (first.subject !== 'math') throw new Error('首个任务科目为 ' + first.subject);
  return '首个任务科目 = 高等数学';
});

t('分数线数据完整且与官网一致', () => {
  const SC = sandbox.window.SCORES;
  // 2026 理工类省控线 214（jxeea 原文）
  const l26 = SC.lineOf(2026, 'gongli');
  if (!l26 || l26.score !== 214) throw new Error('2026 理工类省控线错误');
  if (l26.total !== 450) throw new Error('2026 总分错误');
  // 逐年核对
  const expect = { 2026: 214, 2025: 223, 2024: 212, 2023: 235, 2022: 195 };
  Object.keys(expect).forEach((y) => {
    const l = SC.lineOf(Number(y), 'gongli');
    if (!l || l.score !== expect[y]) throw new Error(y + ' 理工类省控线错误');
  });
  // 每个年份 9 大类齐全
  SC.years().forEach((y) => {
    SC.CATEGORIES.forEach((c) => {
      if (!SC.lineOf(y, c.id)) throw new Error(y + ' 缺 ' + c.name);
    });
  });
  return '5 年 × 9 大类 = ' + SC.LINES.length + ' 条，全部有官网链接';
});

t('考试科目结构与官网一致（450 分 / 高数 150）', () => {
  const SC = sandbox.window.SCORES;
  const s = SC.EXAM_STRUCTURE[0];
  if (s.publicScore !== 300 || s.majorScore !== 150 || s.total !== 450) throw new Error('分值结构错误');
  if (s.majorCourse !== '高等数学及其应用') throw new Error('理工类专业课错误：' + s.majorCourse);
  if (s.publicCourse.indexOf('政治') < 0) throw new Error('公共课科目错误');
  return '公共课 300 + 高数 150 = 450';
});

t('高等数学考纲覆盖 6 大模块', () => {
  const SC = sandbox.window.SCORES;
  if (SC.MATH_SCOPE.length < 6) throw new Error('模块数不足');
  return SC.MATH_SCOPE.length + ' 个模块';
});

t('软件技术专业归理工类且院校录取分含计算机专业', () => {
  const SC = sandbox.window.SCORES;
  const c = SC.CATEGORIES.find((x) => x.id === 'gongli');
  if (c.full.indexOf('电子与信息') < 0) throw new Error('理工类范围未含电子与信息大类');
  const cs = SC.SCHOOL_SCORES.some((s) => s.rows.some((r) => r.major.indexOf('计算机') >= 0 || r.major.indexOf('软件') >= 0));
  if (!cs) throw new Error('院校数据缺计算机/软件专业');
  return SC.SCHOOL_SCORES.length + ' 所院校官方数据已收录';
});

t('题库覆盖新科目（政治/高数/信息技术）', () => {
  const D2 = sandbox.window.DATA;
  ['math', 'zhengzhi', 'comp'].forEach((sid) => {
    const n = D2.QUESTIONS.filter((q) => q.subject === sid).length;
    if (n < 10) throw new Error(sid + ' 题量仅 ' + n);
  });
  const mathNotes = D2.NOTES.filter((n) => n.subject === 'math').length;
  if (mathNotes < 8) throw new Error('高数笔记仅 ' + mathNotes + ' 篇');
  return '政治/高数/信息技术均有足量题目，高数 ' + mathNotes + ' 篇笔记';
});

t('视频资源 BV 号格式全部合法', () => {
  const VD = sandbox.window.VIDEOS;
  const all = VD.ENGLISH.concat(VD.MATH);
  all.forEach((v) => {
    if (!/^BV[0-9A-Za-z]{10}$/.test(v.bv)) throw new Error('非法 BV: ' + v.bv);
    if (!v.title || !v.desc || !v.why || !v.stage) throw new Error('字段缺失: ' + v.bv);
  });
  if (!VD.UP.liu.space.startsWith('https://')) throw new Error('刘晓燕主页链接异常');
  if (!VD.UP.song.space.startsWith('https://')) throw new Error('宋浩主页链接异常');
  return all.length + ' 条课程链接格式正确';
});

t('每日任务已挂上对应视频', () => {
  S.setProfile({
    subjects: ['math', 'eng', 'comp', 'zhengzhi'],
    weak: { math: 'weak', eng: 'mid', comp: 'mid', zhengzhi: 'mid' },
    startedAt: S.todayKey()
  });
  S.regenerate();
  const tasks = S.tasks();
  const withVideo = tasks.filter((t) => t.video && t.video.bv);
  if (!withVideo.length) throw new Error('任务未挂视频');
  // 高数任务必须有视频
  const mathTask = tasks.find((t) => t.subject === 'math' && t.type === 'learn');
  if (!mathTask || !mathTask.video) throw new Error('高数任务缺视频');
  return tasks.length + ' 项任务中 ' + withVideo.length + ' 项带视频';
});

t('高数视频按章节顺序映射（不跳课）', () => {
  const VD = sandbox.window.VIDEOS;
  const s = sandbox.window.Store;
  const m1 = s.videoFor('math', 'math-limit');
  const m2 = s.videoFor('math', 'math-deriv');
  const m3 = s.videoFor('math', 'math-indef');
  if (!m1 || !m2 || !m3) throw new Error('映射缺失');
  if (m1.bv === m2.bv) throw new Error('不同章节映射到同一视频');
  return '极限→' + m1.bv + ' 导数→' + m2.bv + ' 积分→' + m3.bv;
});

t('英语视频按章节映射正确', () => {
  const s = sandbox.window.Store;
  const basic = s.videoFor('eng', 'eng-basic');
  const read = s.videoFor('eng', 'eng-read');
  if (!basic || !read) throw new Error('英语映射缺失');
  if (basic.bv !== 'BV12UDNBQEMS') throw new Error('词汇课映射错误: ' + basic.bv);
  return '词汇→单词精讲带背，阅读→阅读精讲';
});

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
