/* Cloudflare Tunnel 启动器
 * 用法：
 *   node tunnel.js            快速隧道（无需账号，随机 trycloudflare.com 网址）
 *   node tunnel.js --named    正式命名隧道（需先跑 cloudflare-setup.js）
 *
 * 做的事：
 *   1. 检查本地服务是否在跑，没跑就拉起来
 *   2. 拉起 cloudflared 隧道
 *   3. 从输出里抓出公网网址，自动打开浏览器
 *   4. Ctrl+C 时一并收掉子进程
 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const ROOT = __dirname;
const PORT = process.env.PORT || 8899;
const NAMED = process.argv.includes('--named');
const LOCAL = 'http://127.0.0.1:' + PORT;

/* ---------- 定位 cloudflared ---------- */
function findCloudflared() {
  const env = process.env.CLOUDFLARED_PATH;
  if (env && fs.existsSync(env)) return env;
  const candidates = [
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\WinGet\\Links\\cloudflared.exe')
  ];
  for (const c of candidates) if (c && fs.existsSync(c)) return c;
  // 退回 PATH
  const r = spawnSync('where', ['cloudflared'], { encoding: 'utf8', shell: true });
  if (r.status === 0) {
    const line = r.stdout.split(/\r?\n/).find(l => l.trim());
    if (line) return line.trim();
  }
  return null;
}

/* ---------- 检查本地服务 ---------- */
function ping() {
  return new Promise(resolve => {
    const req = http.get(LOCAL + '/api/config', r => { r.resume(); resolve(r.statusCode === 200); });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => { req.destroy(); resolve(false); });
  });
}

function waitPing(tries = 20) {
  return new Promise(resolve => {
    (async function () {
      for (let i = 0; i < tries; i++) {
        if (await ping()) { resolve(true); return; }
        await new Promise(r => setTimeout(r, 500));
      }
      resolve(false);
    })();
  });
}

/* ---------- 打开浏览器 ---------- */
function openBrowser(url) {
  try {
    const cmd = process.platform === 'win32' ? 'cmd' : (process.platform === 'darwin' ? 'open' : 'xdg-open');
    const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
    spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
  } catch (e) { /* ignore */ }
}

const children = [];
function cleanup() {
  console.log('');
  console.log('  正在关闭隧道...');
  children.forEach(c => { try { c.kill(); } catch (e) { /* ignore */ } });
  process.exit(0);
}
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

(async function () {
  const bin = findCloudflared();
  if (!bin) {
    console.error('');
    console.error('  找不到 cloudflared。请先安装：');
    console.error('    winget install --id Cloudflare.cloudflared');
    console.error('');
    process.exit(1);
  }

  console.log('');
  console.log('  ============================================');
  console.log('   随风学 · Cloudflare Tunnel 启动器');
  console.log('  ============================================');
  console.log('');
  console.log('  cloudflared: ' + bin);

  /* 1. 本地服务 */
  let serverProc = null;
  if (!(await ping())) {
    console.log('  本地服务未启动，正在拉起...');
    serverProc = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
      cwd: ROOT, stdio: 'ignore', env: Object.assign({}, process.env, { OPEN_BROWSER: '' })
    });
    children.push(serverProc);
    const ok = await waitPing();
    if (!ok) {
      console.error('  [错误] 本地服务启动失败，请先双击 启动随安风铃.bat 看看错误。');
      process.exit(1);
    }
    console.log('  本地服务已就绪');

    // 看门狗：本地服务挂了就把隧道一起收掉。
    // 否则隧道还活着，外面只会一直收到 502，却不知道为什么。
    serverProc.on('exit', function (code) {
      console.log('');
      console.log('  [错误] 本地服务已退出（代码 ' + code + '），隧道一并关闭。');
      console.log('         否则外面只会一直看到 502 Bad Gateway。');
      console.log('         请检查服务日志，或直接重跑本脚本。');
      console.log('');
      children.forEach(c => { try { c.kill(); } catch (e) { /* ignore */ } });
      process.exit(1);
    });
  } else {
    console.log('  本地服务已在运行');
  }
  console.log('  本地地址: ' + LOCAL);
  console.log('');

  /* 2. 隧道 */
  let args;
  if (NAMED) {
    const cfg = path.join(os.homedir(), '.cloudflared', 'config.yml');
    if (!fs.existsSync(cfg)) {
      console.error('  [错误] 还没配置命名隧道。先跑一次：node cloudflare-setup.js');
      process.exit(1);
    }
    args = ['tunnel', 'run'];
    console.log('  正在启动命名隧道...');
  } else {
    args = ['tunnel', '--no-autoupdate', '--url', LOCAL];
    console.log('  正在启动快速隧道（无需账号，网址随机，重启会变）...');
    console.log('  提示：快速隧道有严格限流，失败会自动重试。正式使用请用命名隧道。');
  }

  let opened = false;
  let attempts = 0;
  const MAX_ATTEMPTS = 6;

  const onLine = (buf) => {
    const text = buf.toString();
    process.stdout.write(text);
    const m = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (m && !opened) {
      opened = true;
      const url = m[0];
      console.log('');
      console.log('  ============================================');
      console.log('   公网地址已就绪：');
      console.log('     ' + url);
      console.log('  ============================================');
      console.log('');
      console.log('  把这个网址发给同学就能用了。');
      console.log('  关掉这个窗口，隧道就断。');
      console.log('');
      openBrowser(url);
    }
  };

  function startTunnel() {
    const cf = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    children.push(cf);
    cf.stdout.on('data', onLine);
    cf.stderr.on('data', onLine);
    cf.on('exit', code => {
      if (opened) {
        console.log('');
        console.log('  隧道已退出（代码 ' + code + '）');
        if (serverProc) { try { serverProc.kill(); } catch (e) { /* ignore */ } }
        process.exit(code || 0);
        return;
      }
      if (attempts < MAX_ATTEMPTS) {
        attempts++;
        console.log('  隧道未成功（多半是限流），20 秒后重试（第 ' + attempts + '/' + MAX_ATTEMPTS + ' 次）...');
        setTimeout(startTunnel, 20000);
      } else {
        console.log('');
        console.log('  [提示] 快速隧道限流较严，多次重试仍失败。');
        console.log('         正式方案请用命名隧道（不限流、有固定域名）：');
        console.log('           node cloudflare-setup.js 你的域名');
        console.log('           node tunnel.js --named');
        console.log('');
        if (serverProc) { try { serverProc.kill(); } catch (e) { /* ignore */ } }
        process.exit(1);
      }
    });
  }

  startTunnel();
})();
