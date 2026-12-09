/* file:// 直接打开 index.html 的场景验证
 * 复现用户实际遇到的问题：双击打开 → 后端未启动提示 / 测试按钮卡在"测试中…"
 */
const { chromium } = require('playwright-core');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const ROOT = __dirname;
const PORT = 8921;
const MOCK_PORT = 8922;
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

const mock = http.createServer(function (req, res) {
  let b = ''; req.on('data', c => { b += c; });
  req.on('end', function () {
    if (/信息抽取器/.test(b)) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ choices: [{ message: { content: '[]' } }] }));
      return;
    }
    let p = {}; try { p = JSON.parse(b || '{}'); } catch (e) { /* ignore */ }
    if (!p.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ model: 'mock', choices: [{ message: { content: 'ok' } }] }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*' });
    res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: '随安风铃在(file://下也能工作)' } }] }) + '\n\n');
    setTimeout(() => { res.write('data: [DONE]\n\n'); res.end(); }, 60);
  });
});

(async () => {
  await new Promise(r => mock.listen(MOCK_PORT, '127.0.0.1', r));

  // 场景一需要 8899 端口空闲，先释放
  const { execSync } = require('child_process');
  try {
    const out = execSync('netstat -ano | grep ":8899" | grep LISTENING', { encoding: 'utf8' });
    const pids = out.split('\n').map(l => l.trim().split(/\s+/).pop()).filter(Boolean);
    [...new Set(pids)].forEach(pid => { try { execSync('taskkill /F /PID ' + pid); } catch (e) { /* ignore */ } });
    await new Promise(r => setTimeout(r, 1200));
  } catch (e) { /* 端口本来就空闲 */ }

  const dataDir = path.join(ROOT, 'data-file');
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

    // 指向假上游
    await new Promise((res, rej) => {
      const body = JSON.stringify({ provider: 'deepseek', customBaseUrl: 'http://127.0.0.1:' + MOCK_PORT + '/v1', model: 'mock-model' });
      const rq = http.request({ host: '127.0.0.1', port: PORT, path: '/api/config', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'X-Admin-Token': ADMIN_TOKEN } }, r => { r.resume(); r.on('end', res); });
      rq.on('error', rej); rq.write(body); rq.end();
    });

    const fileUrl = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/');

    /* ---- 场景一：后端未运行 ---- */
    const p1 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errs1 = [];
    p1.on('pageerror', e => errs1.push(e.message));
    p1.on('console', m => { if (m.type() === 'error') errs1.push(m.text()); });

    await p1.goto(fileUrl);
    await p1.evaluate(function (tok) { localStorage.setItem('gz_ai_admin_v1', tok); }, ADMIN_TOKEN);
    await p1.reload();
    await p1.waitForTimeout(900);
    await p1.waitForTimeout(1200);
    await p1.locator('#aiFab').click();
    await p1.waitForTimeout(500);

    await check('后端未运行时给出明确提示而非空白', async () => {
      const body = await p1.locator('#aiMessages').innerText();
      if (body.indexOf('node server.js') < 0) throw new Error('未提示启动命令：' + body.slice(0, 80));
      if (body.indexOf('重新检测服务') < 0) throw new Error('缺少重试按钮');
      return '含启动命令与重试按钮';
    });
    await p1.screenshot({ path: path.join(OUT, '27-file-backend-down.png') });

    await check('后端未运行时全站顶部出现提示横幅', async () => {
      const vis = await p1.locator('#svcBanner').isVisible();
      if (!vis) return false;
      const txt = await p1.locator('#svcBanner').innerText();
      if (txt.indexOf('启动随风学') < 0 && txt.indexOf('启动随安风铃') < 0) throw new Error('横幅未指引启动：' + txt);
      return txt.replace(/\s+/g, ' ').slice(0, 46);
    });
    await p1.screenshot({ path: path.join(OUT, '27-file-backend-down.png') });

    await check('横幅可关闭且不反复弹出', async () => {
      await p1.locator('#svcBanner [data-action="ai-banner-close"]').click();
      await p1.waitForTimeout(500);
      if (await p1.locator('#svcBanner').isVisible()) throw new Error('关闭后仍在显示');
      return '关闭后不再显示';
    });

    await check('后端未运行时不给「测试连接」按钮（不可能卡住）', async () => {
      await p1.locator('#aiPanel [data-action="ai-settings"]').click();
      await p1.waitForTimeout(500);
      const n = await p1.locator('#aiModalBody [data-action="ai-test"]').count();
      if (n > 0) throw new Error('后端未起却仍显示测试按钮，可能又会卡住');
      const txt = await p1.locator('#aiModalBody').innerText();
      if (txt.indexOf('公共额度') < 0 && txt.indexOf('站点') < 0) throw new Error('未给出只读说明：' + txt.slice(0, 60));
      return '按钮不出现，且有只读说明';
    });

    await check('后端未运行时无 JS 报错', () => {
      // 探测未启动的服务必然产生一条浏览器网络错误，属预期行为
      const real = errs1.filter(e => e.indexOf('ERR_CONNECTION_REFUSED') < 0 && e.indexOf('ERR_FAILED') < 0);
      if (real.length) throw new Error(real.join(' | '));
      return '仅预期的探测失败';
    });
    await p1.close();

    /* ---- 场景二：后端运行中（file:// 打开） ---- */
    // 把真实服务端口改回 8899 供 file:// 页面访问
    const p2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errs2 = [];
    p2.on('pageerror', e => errs2.push(e.message));
    p2.on('console', m => { if (m.type() === 'error') errs2.push(m.text()); });

    // 用真实端口启动一个服务供 file:// 访问
    const server2 = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
      env: Object.assign({}, process.env, { PORT: '8899', HOST: '127.0.0.1', DATA_DIR: dataDir }),
      stdio: ['ignore', 'pipe', 'pipe']
    });
    await new Promise(r => setTimeout(r, 2000));
    await new Promise((res, rej) => {
      const body = JSON.stringify({ provider: 'deepseek', customBaseUrl: 'http://127.0.0.1:' + MOCK_PORT + '/v1', model: 'mock-model' });
      const rq = http.request({ host: '127.0.0.1', port: 8899, path: '/api/config', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'X-Admin-Token': ADMIN_TOKEN } }, r => { r.resume(); r.on('end', res); });
      rq.on('error', rej); rq.write(body); rq.end();
    });

    await p2.goto(fileUrl);
    await p2.evaluate(function (tok) { localStorage.setItem('gz_ai_admin_v1', tok); }, ADMIN_TOKEN);
    await p2.reload();
    await p2.waitForTimeout(900);
    await p2.waitForTimeout(1500);
    await p2.locator('#aiFab').click();
    await p2.waitForTimeout(600);

    await check('file:// 打开时能连上本地后端', async () => {
      const status = await p2.locator('#aiStatus').innerText();
      if (status.indexOf('已连接') < 0) throw new Error('状态为：' + status);
      return status;
    });

    await check('file:// 下测试连接成功', async () => {
      await p2.locator('#aiPanel [data-action="ai-settings"]').click();
      await p2.waitForTimeout(500);
      await p2.locator('#aiModalBody [data-action="ai-test"]').click();
      await p2.waitForTimeout(3000);
      const txt = await p2.locator('#aiTestResult').innerText();
      if (txt.indexOf('连接成功') < 0) throw new Error(txt);
      return txt.slice(0, 46);
    });

    await check('file:// 下可正常对话', async () => {
      await p2.locator('#aiModalRoot .icon-btn').click();
      await p2.waitForTimeout(300);
      await p2.locator('#aiInput').fill('我的数学最薄弱，帮我补');
      await p2.locator('#aiPanel [data-action="ai-send"]').click();
      await p2.waitForTimeout(2500);
      const bot = await p2.locator('#aiMessages .ai-bubble-bot').count();
      if (!bot) return false;
      return '收到回复';
    });
    await p2.screenshot({ path: path.join(OUT, '28-file-working.png') });

    await check('file:// 下无 JS 报错', () => {
      if (errs2.length) throw new Error(errs2.join(' | '));
      return true;
    });

    server2.kill();
    await p2.close();

  } catch (e) {
    console.log('ERROR 测试执行异常 → ' + e.message);
    console.log(srvOut.slice(-800));
    fail++;
  } finally {
    await browser.close();
    server.kill();
    mock.close();
    if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  }

  console.log('\nfile:// 场景验证：' + pass + ' 通过 / ' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})();
