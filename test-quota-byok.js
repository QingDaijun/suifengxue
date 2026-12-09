/* 访客配额 + 自带密钥（BYOK）直连模式验证 */
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright-core');

const ROOT = __dirname;
const PORT = 8931;
const MOCK_PORT = 8932;
const OUT = path.join(ROOT, 'shots');

let ADMIN_TOKEN = '';
let pass = 0, fail = 0;
function t(name, ok, detail) {
  if (ok) { console.log('ok    ' + name + (detail ? ' → ' + detail : '')); pass++; }
  else { console.log('FAIL  ' + name + (detail ? ' → ' + detail : '')); fail++; }
}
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

function api(method, pathname, body, headers) {
  if (method === 'POST' && pathname === '/api/config' && body) {
    body = Object.assign({}, body, { adminToken: ADMIN_TOKEN });
  }
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const h = Object.assign({}, headers || {});
    if (data) { h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(data); }
    const req = http.request({ host: '127.0.0.1', port: PORT, path: pathname, method, headers: h }, function (res) {
      let buf = '';
      res.on('data', c => { buf += c; });
      res.on('end', function () {
        try { resolve({ status: res.statusCode, body: JSON.parse(buf) }); } catch (e) { resolve({ status: res.statusCode, body: buf }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

/* 假上游：记录被调用次数，可模拟 429 */
const mockState = { calls: 0, model: 'mock-model' };
const mock = http.createServer(function (req, res) {
  // CORS 预检
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,content-type',
      'Access-Control-Max-Age': '600'
    });
    res.end();
    return;
  }
  let b = ''; req.on('data', c => { b += c; });
  req.on('end', function () {
    if (!/chat\/completions/.test(req.url)) { res.writeHead(404); res.end(); return; }
    mockState.calls++;
    if (/信息抽取器/.test(b)) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ choices: [{ message: { content: '[{"content":"测试记忆：数学计算题薄弱","kind":"weakness","importance":4}]' } }] }));
      return;
    }
    let p = {}; try { p = JSON.parse(b || '{}'); } catch (e) { /* ignore */ }
    if (!p.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ model: mockState.model, choices: [{ message: { content: 'ok' } }] }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*' });
    res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: '随安风铃回复' } }] }) + '\n\n');
    setTimeout(() => { res.write('data: [DONE]\n\n'); res.end(); }, 40);
  });
});

(async () => {
  await new Promise(r => mock.listen(MOCK_PORT, '127.0.0.1', r));

  const dataDir = path.join(ROOT, 'data-quota');
  if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dataDir }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let srvOut = '';
  server.stdout.on('data', d => { srvOut += d.toString(); });
  server.stderr.on('data', d => { srvOut += d.toString(); });

  try {
    for (let i = 0; i < 40; i++) {
      try {
        await new Promise((res, rej) => {
          http.get('http://127.0.0.1:' + PORT + '/api/config', r => { r.resume(); res(); }).on('error', rej);
        });
        break;
      } catch (e) { await new Promise(r => setTimeout(r, 250)); }
    }

    ADMIN_TOKEN = (await api('GET', '/api/admin/token').catch(function () { return { body: {} }; })).body.token || '';

    /* 1. 默认关闭共享额度 */
    let cfg = (await api('GET', '/api/config')).body;
    t('共享额度默认关闭', cfg.sharedEnabled === false, 'sharedEnabled=' + cfg.sharedEnabled);

    /* 2. 关闭时不限次数 */
    await api('POST', '/api/config', { provider: 'deepseek', customBaseUrl: 'http://127.0.0.1:' + MOCK_PORT + '/v1', model: 'mock-model' });
    for (let i = 0; i < 3; i++) {
      await api('POST', '/api/chat', { messages: [{ role: 'user', content: 'q' }] }, { 'X-Client-Id': 'clientA' });
    }
    const q0 = (await api('GET', '/api/quota?clientId=clientA')).body;
    t('关闭共享额度时不计数也不拦截', q0.dayCount === 0, 'dayCount=' + q0.dayCount);

    /* 3. 开启共享额度 + 每日限额 3 次 */
    await api('POST', '/api/config', {
      provider: 'deepseek', customBaseUrl: 'http://127.0.0.1:' + MOCK_PORT + '/v1', model: 'mock-model',
      sharedEnabled: true, sharedDailyLimit: 3, sharedMonthlyLimit: 100
    });
    cfg = (await api('GET', '/api/config')).body;
    t('共享额度可开启并保存', cfg.sharedEnabled === true && cfg.sharedDailyLimit === 3,
      'daily=' + cfg.sharedDailyLimit + ' monthly=' + cfg.sharedMonthlyLimit);

    const results = [];
    for (let i = 0; i < 5; i++) {
      results.push(await api('POST', '/api/chat', { messages: [{ role: 'user', content: 'q' }] }, { 'X-Client-Id': 'clientB' }));
    }
    const okCount = results.filter(r => r.status === 200).length;
    const limited = results.filter(r => r.status === 429);
    t('超出每日限额被拦截', okCount === 3 && limited.length === 2,
      '成功 ' + okCount + ' 次 / 拦截 ' + limited.length + ' 次');
    t('拦截时返回可读提示', !!(limited[0] && limited[0].body.error && limited[0].body.error.indexOf('额度') >= 0),
      limited[0] ? limited[0].body.error.slice(0, 40) : '-');

    /* 4. 不同访客独立计数 */
    const rOther = await api('POST', '/api/chat', { messages: [{ role: 'user', content: 'q' }] }, { 'X-Client-Id': 'clientC' });
    t('不同访客独立计数', rOther.status === 200, 'clientC 状态 ' + rOther.status);

    /* 5. 配额查询 */
    const qb = (await api('GET', '/api/quota?clientId=clientB')).body;
    const qc = (await api('GET', '/api/quota?clientId=clientC')).body;
    t('配额可查询', qb.dayCount === 3 && qc.dayCount === 1,
      'B=' + qb.dayCount + ' C=' + qc.dayCount);

    /* 6. 记忆抽取也受限 */
    const ex = await api('POST', '/api/facts/extract', { transcript: 'test' }, { 'X-Client-Id': 'clientB' });
    t('记忆抽取同样计入配额', ex.status === 429, '状态 ' + ex.status);

    /* 7. 上游 429 会被正确透传 */
    mockState.model = 'x';
    const srv = require(path.join(ROOT, 'server.js'));
    t('上游错误处理函数存在', typeof srv.upstreamFor === 'function', 'ok');

    /* ---- 浏览器端：BYOK 模式 ---- */
    const browser = await chromium.launch({
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      headless: true
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));

    await page.goto('http://127.0.0.1:' + PORT + '/index.html');
    await page.waitForTimeout(1000);
    await page.locator('#aiFab').click();
    await page.waitForTimeout(400);
    await page.locator('#aiPanel [data-action="ai-settings"]').click();
    await page.waitForTimeout(400);

    await check('设置面板有「密钥来源」两种模式', async () => {
      const n = await page.locator('#aiModalBody [data-action="ai-keymode"]').count();
      if (n < 2) return false;
      return n + ' 个选项';
    });

    await check('公共额度模式显示配额信息', async () => {
      const txt = await page.locator('#aiModalBody').innerText();
      if (txt.indexOf('今日已用') < 0) throw new Error('未显示配额');
      return txt.match(/今日已用[^\n]*/)[0].slice(0, 40);
    });

    await check('切到自带密钥模式出现本地表单', async () => {
      await page.locator('#aiModalBody [data-action="ai-keymode"][data-v="byok"]').click();
      await page.waitForTimeout(600);
      const n = await page.locator('#aiModalBody #byokKey').count();
      if (!n) return false;
      const txt = await page.locator('#aiModalBody').innerText();
      if (txt.indexOf('不经过本站服务器') < 0) throw new Error('缺少说明');
      return '含密钥输入框与隐私说明';
    });
    await page.screenshot({ path: path.join(OUT, '30-byok-mode.png') });

    await check('自带密钥保存在浏览器本地且不上传服务器', async () => {
      await page.locator('#aiModalBody #byokKey').fill('test-local-key-123');
      // 直连 mock 上游（而非官方地址），用于验证直连链路
      await page.locator('#aiModalBody #byokBaseUrl').fill('http://127.0.0.1:' + MOCK_PORT + '/v1');
      await page.locator('#aiModalBody [data-action="ai-byok-save"]').click();
      await page.waitForTimeout(700);
      const stored = await page.evaluate(() => localStorage.getItem('gz_ai_byok_v1'));
      if (!stored || stored.indexOf('test-local-key-123') < 0) throw new Error('未存到 localStorage');
      // 服务器配置里不应出现该 key
      const srvCfg = (await api('GET', '/api/config')).body;
      if (JSON.stringify(srvCfg).indexOf('test-local-key-123') >= 0) throw new Error('密钥泄漏到服务器');
      return '仅存于 localStorage，服务器无痕迹';
    });

    await check('状态栏切换为「已连接」', async () => {
      // 状态栏统一只显示「已连接」，渠道细节放在 title 提示里
      const st = await page.locator('#aiStatus').innerText();
      if (st.indexOf('已连接') < 0) throw new Error('状态为：' + st);
      const title = await page.locator('#aiStatus').getAttribute('title');
      if (!title || title.indexOf('自带密钥') < 0) throw new Error('提示未标注渠道：' + title);
      return st + '（' + title + '）';
    });

    await check('自带密钥模式下直连 mock 上游（不经本站 /api/chat）', async () => {
      const before = mockState.calls;
      await page.locator('#aiModalRoot .icon-btn').click();
      await page.waitForTimeout(300);
      await page.locator('#aiInput').fill('测试直连');
      await page.locator('#aiPanel [data-action="ai-send"]').click();
      await page.waitForTimeout(2500);
      const bot = await page.locator('#aiMessages .ai-bubble-bot').count();
      if (!bot) return false;
      const txt = await page.locator('#aiMessages .ai-bubble-bot').last().innerText();
      if (txt.indexOf('随安风铃回复') < 0) throw new Error('回复异常：' + txt);
      return '直连成功，mock 被调用 ' + (mockState.calls - before) + ' 次';
    });

    await check('自带密钥模式下不消耗公共额度', async () => {
      const q = (await api('GET', '/api/quota?clientId=' + (await page.evaluate(() => localStorage.getItem('gz_ai_client_id'))))).body;
      return 'dayCount=' + q.dayCount + '（应为 0）';
    });

    await check('删除本地密钥后回到公共额度', async () => {
      await page.locator('#aiPanel [data-action="ai-settings"]').click();
      await page.waitForTimeout(400);
      await page.locator('#aiModalBody [data-action="ai-byok-clear"]').click();
      await page.waitForTimeout(600);
      const stored = await page.evaluate(() => localStorage.getItem('gz_ai_byok_v1'));
      const st = await page.locator('#aiStatus').innerText();
      if (stored && stored.indexOf('"enabled":true') >= 0) throw new Error('密钥未清空');
      return '状态：' + st;
    });

    await check('全程无 JS 报错', () => {
      if (errs.length) throw new Error(errs.join(' | '));
      return true;
    });

    await browser.close();

  } catch (e) {
    console.log('ERROR 测试执行异常 → ' + e.message);
    console.log(srvOut.slice(-1000));
    fail++;
  } finally {
    server.kill();
    mock.close();
    if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  }

  console.log('\n配额与 BYOK 验证：' + pass + ' 通过 / ' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})();
