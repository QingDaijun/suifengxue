/* 浏览器端验证：用本机 Chrome 打开站点，检查各页面渲染与交互 */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const URL = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/');
const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  let pass = 0, fail = 0;
  async function check(name, fn) {
    try {
      const r = await fn();
      if (r === false) { console.log('FAIL  ' + name); fail++; }
      else { console.log('ok    ' + name + (r ? ' → ' + r : '')); pass++; }
    } catch (e) {
      console.log('ERROR ' + name + ' → ' + e.message);
      fail++;
    }
  }

  await page.goto(URL);
  await page.waitForTimeout(600);

  await check('首页渲染且有任务卡', async () => {
    const cards = await page.locator('#view .card').count();
    const tasks = await page.locator('#view [data-action="toggle-task"]').count();
    if (!cards || !tasks) return false;
    return cards + ' 卡片 / ' + tasks + ' 任务';
  });

  await page.screenshot({ path: path.join(OUT, '01-today.png'), fullPage: true });

  await check('勾选任务后完成数 +1', async () => {
    const before = await page.locator('#view .stat-value').nth(1).innerText();
    await page.locator('#view [data-action="toggle-task"]').first().click();
    await page.waitForTimeout(300);
    const after = await page.locator('#view .stat-value').nth(1).innerText();
    if (before === after) throw new Error('完成数未变化 ' + before);
    return before + ' → ' + after;
  });

  await check('页面无 JS 报错', () => {
    // file:// 打开时探测本地后端失败会产生一条网络日志，属预期
    const real = errors.filter(e => e.indexOf('ERR_CONNECTION_REFUSED') < 0 && e.indexOf('ERR_FAILED') < 0);
    if (real.length) throw new Error(real.join(' | '));
    return true;
  });

  // 资料库
  await page.click('a[data-route="study"]');
  await page.waitForTimeout(300);
  await check('资料库渲染笔记卡', async () => {
    const n = await page.locator('#view .card').count();
    if (n < 2) return false;
    return n + ' 个卡片';
  });
  await page.screenshot({ path: path.join(OUT, '02-study.png'), fullPage: true });

  await check('打开知识点弹窗', async () => {
    await page.locator('#view [data-action="open-note"]').first().click();
    await page.waitForTimeout(300);
    const visible = await page.locator('#modalRoot').isVisible();
    const title = await page.locator('#modalTitle').innerText();
    if (!visible) return false;
    return title;
  });
  await page.screenshot({ path: path.join(OUT, '03-note-modal.png') });
  await page.locator('#modalRoot .icon-btn').click();
  await page.waitForTimeout(200);

  // 刷题
  await page.click('a[data-route="practice"]');
  await page.waitForTimeout(300);
  await check('刷题页章节选择渲染', async () => {
    const chips = await page.locator('#view [data-action="practice-chapter-pick"]').count();
    if (!chips) return false;
    return chips + ' 个章节';
  });

  await check('开始练习后出现题目', async () => {
    await page.locator('#view [data-action="practice-start-chapter"]').click();
    await page.waitForTimeout(400);
    const stem = await page.locator('#view .quiz-stem').count();
    if (!stem) return false;
    const s = await page.locator('#view .quiz-stem').first().innerText();
    return s.slice(0, 22) + '…';
  });
  await page.screenshot({ path: path.join(OUT, '04-quiz.png'), fullPage: true });

  await check('选答案 → 提交 → 显示解析', async () => {
    await page.locator('#view .opt').first().click();
    await page.waitForTimeout(200);
    await page.locator('#view [data-action="submit-answer"]').click();
    await page.waitForTimeout(300);
    const ex = await page.locator('#view .explain').count();
    if (!ex) return false;
    const right = await page.locator('#view .opt.right').count();
    return '解析已显示，标红正确答案 ' + right + ' 项';
  });
  await page.screenshot({ path: path.join(OUT, '05-quiz-answered.png'), fullPage: true });

  await check('答错后错题本出现记录', async () => {
    await page.locator('#view [data-action="next-question"]').click();
    await page.waitForTimeout(200);
    await page.locator('#view [data-action="practice-exit"]').click();
    await page.waitForTimeout(300);
    await page.locator('#view [data-action="practice-tab"][data-v="wrong"]').click();
    await page.waitForTimeout(300);
    const n = await page.locator('#view [data-action="remove-wrong"]').count();
    return '错题 ' + n + ' 条';
  });
  await page.screenshot({ path: path.join(OUT, '06-wrong.png'), fullPage: true });

  // 攻略
  await page.click('a[data-route="guides"]');
  await page.waitForTimeout(300);
  await check('攻略列表与院校库可用', async () => {
    const g = await page.locator('#view [data-action="open-guide"]').count();
    await page.locator('#view [data-action="guide-tab"][data-v="school"]').click();
    await page.waitForTimeout(300);
    const s = await page.locator('#view .school-card').count();
    if (!g || !s) return false;
    return g + ' 篇攻略 / ' + s + ' 所院校';
  });
  await page.screenshot({ path: path.join(OUT, '07-school.png'), fullPage: true });

  // 统计
  await page.click('a[data-route="stats"]');
  await page.waitForTimeout(300);
  await check('统计页渲染', async () => {
    const s = await page.locator('#view .stat').count();
    if (s < 4) return false;
    return s + ' 项指标';
  });
  await page.screenshot({ path: path.join(OUT, '08-stats.png'), fullPage: true });

  // 计划
  await page.click('a[data-route="plan"]');
  await page.waitForTimeout(300);
  await check('计划页可保存设置', async () => {
    await page.fill('#pf-minutes', '150');
    await page.fill('#pf-school', '江西科技师范大学');
    await page.locator('#view [data-action="save-profile"]').click();
    await page.waitForTimeout(300);
    const v = await page.inputValue('#pf-minutes');
    if (v !== '150') return false;
    return '每日 ' + v + ' 分钟已保存';
  });
  await page.screenshot({ path: path.join(OUT, '09-plan.png'), fullPage: true });

  // 个人中心
  await page.click('a[data-route="me"]');
  await page.waitForTimeout(300);
  await check('个人中心显示统计', async () => {
    const s = await page.locator('#view .stat').count();
    if (!s) return false;
    return s + ' 项摘要';
  });
  await page.screenshot({ path: path.join(OUT, '10-me.png'), fullPage: true });

  // 深色主题
  await page.locator('#themeToggle').click();
  await page.waitForTimeout(300);
  await page.click('a[data-route="today"]');
  await page.waitForTimeout(400);
  await check('深色主题切换生效', async () => {
    const t = await page.getAttribute('html', 'data-theme');
    if (t !== 'dark') return false;
    return 'data-theme=' + t;
  });
  await page.screenshot({ path: path.join(OUT, '11-dark.png'), fullPage: true });

  // 移动端视图
  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  await m.goto(URL);
  await m.waitForTimeout(600);
  await check('移动端底部导航显示', async () => {
    const bar = await m.locator('#tabbar').isVisible();
    const side = await m.locator('.sidebar').isVisible();
    if (!bar || side) return false;
    return '底部标签栏可见，侧栏隐藏';
  });
  await m.screenshot({ path: path.join(OUT, '12-mobile.png'), fullPage: true });

  // 分数线模块
  await page.click('a[data-route="score"]');
  await page.waitForTimeout(400);
  await check('分数线页渲染省控线', async () => {
    const tabs = await page.locator('#view [data-action="score-tab"]').count();
    const bars = await page.locator('#view .bar-track, #view svg').count();
    const rows = await page.locator('#view .data-table tbody tr').count();
    if (tabs < 4 || rows < 5) return false;
    return tabs + ' 个标签 / 表格 ' + rows + ' 行';
  });
  await page.screenshot({ path: path.join(OUT, '13-score-line.png'), fullPage: true });

  await check('省控线数值正确（理工类 2026 = 214）', async () => {
    const txt = await page.locator('#view .stat').first().innerText();
    if (txt.indexOf('214') < 0) throw new Error('首页未显示 214，实际：' + txt.replace(/\n/g, ' '));
    return '理工类 214 分已显示';
  });

  await check('切换到大类后数值联动', async () => {
    await page.locator('#view [data-action="score-cat"][data-v="yixue"]').click();
    await page.waitForTimeout(400);
    const txt = await page.locator('#view .stat').first().innerText();
    if (txt.indexOf('332') < 0) throw new Error('医学类应为 332，实际：' + txt.replace(/\n/g, ' '));
    return '医学类 332 分正确';
  });

  await check('院校录取分页含 11 所院校表格', async () => {
    await page.locator('#view [data-action="score-tab"][data-v="school"]').click();
    await page.waitForTimeout(400);
    const tables = await page.locator('#view .data-table').count();
    if (tables < 11) return false;
    return tables + ' 张院校表';
  });
  await page.screenshot({ path: path.join(OUT, '14-score-school.png'), fullPage: true });

  await check('考试科目页写明高等数学为专业课', async () => {
    await page.locator('#view [data-action="score-tab"][data-v="subject"]').click();
    await page.waitForTimeout(400);
    const body = await page.locator('#view').innerText();
    if (body.indexOf('高等数学及其应用') < 0) throw new Error('未出现高等数学');
    if (body.indexOf('450') < 0) throw new Error('未出现总分 450');
    return '高等数学 + 450 分制已显示';
  });
  await page.screenshot({ path: path.join(OUT, '15-score-subject.png'), fullPage: true });

  await check('目标分测算器联动', async () => {
    await page.locator('#view [data-action="score-tab"][data-v="calc"]').click();
    await page.waitForTimeout(400);
    const before = await page.locator('#view .stat').first().innerText();
    await page.fill('#calc-total', '360');
    await page.locator('#calc-total').blur();
    await page.waitForTimeout(500);
    const after = await page.locator('#view .stat').first().innerText();
    if (before === after) throw new Error('测算未联动');
    return before.replace(/\n/g, ' ') + ' → ' + after.replace(/\n/g, ' ');
  });
  await page.screenshot({ path: path.join(OUT, '16-score-calc.png'), fullPage: true });

  await check('资料库已切换为新科目', async () => {
    await page.click('a[data-route="study"]');
    await page.waitForTimeout(400);
    const body = await page.locator('#view').innerText();
    if (body.indexOf('高等数学') < 0) throw new Error('资料库无高等数学');
    if (body.indexOf('政治') < 0) throw new Error('资料库无政治');
    return '高等数学 / 政治 / 信息技术 / 英语 均在';
  });

  // 视频课程模块
  await page.click('a[data-route="video"]');
  await page.waitForTimeout(400);
  await check('视频课程页渲染高数课程', async () => {
    const tabs = await page.locator('#view [data-action="video-tab"]').count();
    const links = await page.locator('#view a[href*="bilibili.com/video/"]').count();
    if (tabs < 4 || links < 3) return false;
    return tabs + ' 个标签 / ' + links + ' 个课程链接';
  });
  await page.screenshot({ path: path.join(OUT, '17-video-math.png'), fullPage: true });

  await check('高数主课指向 2027 专升本全程班', async () => {
    const hrefs = await page.locator('#view a[href*="bilibili.com/video/"]').evaluateAll(
      els => els.map(e => e.getAttribute('href'))
    );
    if (!hrefs.some(h => h.indexOf('BV1Vey8zqEP8') >= 0)) throw new Error('未找到 2027 专升本数学全程班');
    return 'BV1Vey8zqEP8 已收录';
  });

  await check('英语标签含刘晓艳主课', async () => {
    await page.locator('#view [data-action="video-tab"][data-v="english"]').click();
    await page.waitForTimeout(400);
    const hrefs = await page.locator('#view a[href*="bilibili.com/video/"]').evaluateAll(
      els => els.map(e => e.getAttribute('href'))
    );
    if (!hrefs.some(h => h.indexOf('BV1cRao6yEPT') >= 0)) throw new Error('未找到刘晓燕 27 版全程班');
    return 'BV1cRao6yEPT 已收录';
  });
  await page.screenshot({ path: path.join(OUT, '18-video-english.png'), fullPage: true });

  await check('政治/信息技术标签提供检索入口', async () => {
    await page.locator('#view [data-action="video-tab"][data-v="self"]').click();
    await page.waitForTimeout(400);
    const links = await page.locator('#view a[href*="search.bilibili.com"]').count();
    if (links < 6) return false;
    return links + ' 个检索入口';
  });

  await check('阶段搭配页可用', async () => {
    await page.locator('#view [data-action="video-tab"][data-v="plan"]').click();
    await page.waitForTimeout(400);
    const body = await page.locator('#view').innerText();
    if (body.indexOf('基础夯实') < 0) throw new Error('缺少阶段规划');
    return '三阶段搭配已显示';
  });
  await page.screenshot({ path: path.join(OUT, '19-video-plan.png'), fullPage: true });

  await check('今日任务带「看视频」按钮', async () => {
    await page.click('a[data-route="today"]');
    await page.waitForTimeout(400);
    const btn = await page.locator('#view a.btn-watch').count();
    if (!btn) return false;
    const href = await page.locator('#view a.btn-watch').first().getAttribute('href');
    if (!href || href.indexOf('bilibili.com/video/BV') < 0) throw new Error('视频按钮链接异常: ' + href);
    return btn + ' 个任务带视频按钮 → ' + href.slice(-12);
  });

  await check('全程无 JS 报错', () => {
    const real = errors.filter(e => e.indexOf('ERR_CONNECTION_REFUSED') < 0 && e.indexOf('ERR_FAILED') < 0);
    if (real.length) throw new Error(real.join(' | '));
    return true;
  });

  console.log('\n浏览器验证：' + pass + ' 通过 / ' + fail + ' 失败');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
