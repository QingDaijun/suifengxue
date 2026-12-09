/* 随安风铃 AI 前端 UI 验证
 * 起假上游 + 真后端，浏览器里验证：面板开合 / 快捷问题 / 流式回复 / 记忆库 / 设置 / 上下文注入
 */
const { chromium } = require('playwright-core');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const ROOT = __dirname;
const PORT = 8911;
const MOCK_PORT = 8912;
const OUT = path.join(ROOT, 'shots');
fs.mkdirSync(OUT, { recursive: true });

let ADMIN_TOKEN = '';
let pass = 0, fail = 0;
async function check(name, fn) {
  try {
    const r = await fn();
    if (r === false) { console.log('FAIL  ' + name); fail++; }
    else { console.log('ok    ' + name + (r ? ' → ' + r : '')); pass++; }
  } catch (e) {
    console.log('ERROR ' + name + ' → ' + e.message.split('\n')[0]);
    fail++;
  }
}

/* ---------- 假上游 ---------- */
const mock = http.createServer(function (req, res) {
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', function () {
    if (!/chat\/completions/.test(req.url)) { res.writeHead(404); res.end(); return; }
    let parsed = {}; try { parsed = JSON.parse(body || '{}'); } catch (e) { /* ignore */ }
    const isExtract = /信息抽取器/.test(body);
    if (isExtract) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ model: 'mock', choices: [{ message: { content: '[{"content":"清大人数学计算题容易出错，晚上效率高","kind":"weakness","importance":5}]' } }] }));
      return;
    }
    if (!parsed.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ model: 'mock-model', choices: [{ message: { content: 'ok' } }] }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const chunks = ['你今天该学', '高等数学', '的', '换元积分', '，', '数学是', '150分', '专业课。'];
    let i = 0;
    const timer = setInterval(function () {
      if (i < chunks.length) {
        res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: chunks[i] } }] }) + '\n\n');
        i++;
      } else { res.write('data: [DONE]\n\n'); res.end(); clearInterval(timer); }
    }, 40);
  });
});

(async () => {
  await new Promise(r => mock.listen(MOCK_PORT, '127.0.0.1', r));

  const dataDir = path.join(ROOT, 'data-e2e');
  if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dataDir }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let srvOut = '';
  server.stdout.on('data', d => { srvOut += d.toString(); });
  server.stderr.on('data', d => { srvOut += d.toString(); });

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });

  try {
    // 等待服务
    for (let i = 0; i < 40; i++) {
      try {
        await new Promise((res, rej) => {
          http.get('http://127.0.0.1:' + PORT + '/api/config', r => { r.resume(); res(); }).on('error', rej);
        });
        break;
      } catch (e) { await new Promise(r => setTimeout(r, 250)); }
    }
    // 取管理员令牌（配置写入需要）
    ADMIN_TOKEN = await new Promise(function (resolve) {
      http.get('http://127.0.0.1:' + PORT + '/api/admin/token', function (r) {
        let b = ''; r.on('data', c => { b += c; });
        r.on('end', function () { try { resolve(JSON.parse(b).token || ''); } catch (e) { resolve(''); } });
      }).on('error', function () { resolve(''); });
    });

    // 配置假上游
    await new Promise((res, rej) => {
      const body = JSON.stringify({ provider: 'deepseek', customBaseUrl: 'http://127.0.0.1:' + MOCK_PORT + '/v1', model: 'mock-model', autoMemory: true });
      const req = http.request({ host: '127.0.0.1', port: PORT, path: '/api/config', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'X-Admin-Token': ADMIN_TOKEN } }, r => { r.resume(); r.on('end', res); });
      req.on('error', rej); req.write(body); req.end();
    });

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

    await page.goto('http://127.0.0.1:' + PORT + '/index.html');
    // 注入管理员令牌，测试管理员视角的设置面板
    await page.evaluate(function (tok) { localStorage.setItem('gz_ai_admin_v1', tok); }, ADMIN_TOKEN);
    await page.reload();
    await page.waitForTimeout(800);
    await page.waitForTimeout(900);

    await check('AI 悬浮按钮存在', async () => {
      const vis = await page.locator('#aiFab').isVisible();
      if (!vis) return false;
      return '右下角可见';
    });

    await check('打开 AI 面板', async () => {
      await page.locator('#aiFab').click();
      await page.waitForTimeout(500);
      const open = await page.locator('#aiPanel').evaluate(e => e.classList.contains('open'));
      if (!open) return false;
      return '面板已展开';
    });
    await page.screenshot({ path: path.join(OUT, '20-ai-open.png'), fullPage: false });

    await check('欢迎页显示 5 个快捷问题', async () => {
      const n = await page.locator('#view ~ * #aiMessages .ai-quick-btn, #aiMessages .ai-quick-btn').count();
      if (n < 5) return false;
      return n + ' 个';
    });

    await check('点击快捷问题触发流式回复', async () => {
      await page.locator('#aiMessages .ai-quick-btn').first().click();
      await page.waitForTimeout(2500);
      const bot = await page.locator('#aiMessages .ai-bubble-bot').count();
      if (!bot) return false;
      const txt = await page.locator('#aiMessages .ai-bubble-bot').last().innerText();
      if (!txt || txt.indexOf('高等数学') < 0) throw new Error('回复内容异常: ' + txt);
      return '回复: ' + txt.slice(0, 40);
    });
    await page.screenshot({ path: path.join(OUT, '21-ai-chat.png'), fullPage: false });

    await check('请求体含学习档案与长期记忆', async () => {
      const p = await page.evaluate(() => window.AI.buildSystemPrompt());
      if (p.indexOf('【学习者档案】') < 0) throw new Error('缺学习者档案');
      if (p.indexOf('高等数学') < 0) throw new Error('缺考试结构');
      if (p.indexOf('【长期记忆') < 0) throw new Error('缺长期记忆段');
      if (p.indexOf('错题') < 0) throw new Error('缺错题段');
      return p.length + ' 字，含档案/结构/记忆/错题';
    });

    await check('记忆自动抽取并入库', async () => {
      await page.waitForTimeout(3200);
      const res = await page.evaluate(async () => {
        // 必须带上与聊天请求相同的 clientId，否则取不到自己的记忆
        const cid = localStorage.getItem('gz_ai_client_id') || '';
        const r = await fetch('/api/facts', { headers: { 'X-Client-Id': cid } });
        return (await r.json()).facts;
      });
      if (!res.length) return false;
      return res.length + ' 条: ' + res[0].content.slice(0, 30);
    });

    await check('记忆库面板可打开并显示条目', async () => {
      await page.locator('#aiPanel [data-action="ai-open-facts"]').click();
      await page.waitForTimeout(600);
      const n = await page.locator('#aiModalBody .ai-fact').count();
      if (!n) return false;
      return n + ' 条记忆';
    });
    await page.screenshot({ path: path.join(OUT, '22-ai-facts.png'), fullPage: false });

    await check('设置面板含 Key 输入与连通性测试', async () => {
      await page.locator('#aiModalRoot .icon-btn').click();
      await page.waitForTimeout(600);
      await page.locator('[data-action="ai-settings"]').click();
      await page.waitForTimeout(600);
      const key = await page.locator('#aiKey').count();
      const base = await page.locator('#aiBaseUrl').count();
      if (!key || !base) return false;
      return '含 Key / 模型 / 自定义端点 / 测试按钮';
    });
    await page.screenshot({ path: path.join(OUT, '23-ai-settings.png'), fullPage: false });

    await check('连通性测试按钮返回结果', async () => {
      await page.locator('[data-action="ai-test"]').click();
      await page.waitForTimeout(2500);
      const txt = await page.locator('#aiTestResult').innerText();
      if (txt.indexOf('连接成功') < 0) throw new Error(txt);
      return txt.slice(0, 50);
    });

    await check('删除记忆生效', async () => {
      // 从面板头部的记忆库按钮直接进入（设置弹窗关闭后其内容仍在 DOM 中但不可见）
      await page.locator('#aiModalRoot .icon-btn').click();
      await page.waitForTimeout(500);
      await page.locator('#aiPanel [data-action="ai-open-facts"]').click();
      await page.waitForTimeout(600);
      const before = await page.locator('#aiModalBody .ai-fact').count();
      if (!before) throw new Error('记忆库为空，无法测删除');
      await page.locator('#aiModalBody .ai-fact-del').first().click();
      await page.waitForTimeout(1000);
      const after = await page.locator('#aiModalBody .ai-fact').count();
      if (after >= before) throw new Error(before + ' → ' + after);
      return before + ' → ' + after;
    });

    await check('面板关闭后悬浮按钮恢复', async () => {
      await page.locator('#aiModalRoot .icon-btn').click();
      await page.waitForTimeout(500);
      await page.locator('#aiPanel [data-action="ai-close"]').click();
      await page.waitForTimeout(600);
      const vis = await page.locator('#aiFab').isVisible();
      if (!vis) return false;
      return '按钮已恢复';
    });

    await check('移动端面板全屏展开', async () => {
      const m = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
      await m.goto('http://127.0.0.1:' + PORT + '/index.html');
      await m.waitForTimeout(800);
      await m.locator('#aiFab').click();
      await m.waitForTimeout(600);
      const w = await m.locator('#aiPanel').evaluate(e => e.getBoundingClientRect().width);
      if (w < 380) throw new Error('面板宽度 ' + w);
      await m.screenshot({ path: path.join(OUT, '24-ai-mobile.png'), fullPage: false });
      await m.close();
      return '宽度 ' + Math.round(w) + 'px';
    });

    await check('全程无 JS 报错', () => {
      if (errors.length) throw new Error(errors.join(' | '));
      return true;
    });

  } catch (e) {
    console.log('ERROR 测试执行异常 → ' + e.message);
    console.log(srvOut.slice(-1000));
    fail++;
  } finally {
    await browser.close();
    server.kill();
    mock.close();
    if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  }

  console.log('\nAI 前端验证：' + pass + ' 通过 / ' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})();
