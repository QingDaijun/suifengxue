/* Cloudflare 命名隧道一次性配置
 * 步骤：登录 → 创建隧道 → 把域名解析到隧道 → 写好 config.yml
 *
 * 用法：
 *   node cloudflare-setup.js <你的域名>        例如 node cloudflare-setup.js zsb.example.com
 *   node cloudflare-setup.js --quick           只登录并创建隧道，域名以后再配
 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = __dirname;
const CF_DIR = path.join(os.homedir(), '.cloudflared');
const TUNNEL_NAME = 'zsb-study';

function findCloudflared() {
  const candidates = [
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\WinGet\\Links\\cloudflared.exe')
  ];
  for (const c of candidates) if (c && fs.existsSync(c)) return c;
  const r = spawnSync('where', ['cloudflared'], { encoding: 'utf8', shell: true });
  if (r.status === 0) {
    const line = r.stdout.split(/\r?\n/).find(l => l.trim());
    if (line) return line.trim();
  }
  return null;
}

function run(bin, args, opts) {
  return spawnSync(bin, args, Object.assign({ stdio: 'inherit', shell: true }, opts || {}));
}

const bin = findCloudflared();
if (!bin) {
  console.error('找不到 cloudflared，请先运行：winget install --id Cloudflare.cloudflared');
  process.exit(1);
}

const domain = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].trim() : '';
const isQuick = process.argv.includes('--quick');

console.log('');
console.log('  ============================================');
console.log('   Cloudflare 命名隧道配置（一次性）');
console.log('  ============================================');
console.log('');
console.log('  需要准备：');
console.log('   1. 一个 Cloudflare 账号（dash.cloudflare.com 免费注册）');
console.log('   2. 一个域名托管在 Cloudflare（可先在 Cloudflare 注册商买，成本价）');
console.log('');

if (!fs.existsSync(CF_DIR)) fs.mkdirSync(CF_DIR, { recursive: true });

/* 1. 登录 */
const creds = path.join(CF_DIR, 'cert.pem');
if (fs.existsSync(creds)) {
  console.log('  [1/4] 已登录过，跳过');
} else {
  console.log('  [1/4] 浏览器登录 Cloudflare...');
  console.log('        选 "Log in with a web browser"，复制那串授权码粘贴到打开的页面');
  run(bin, ['tunnel', 'login']);
  if (!fs.existsSync(creds)) {
    console.error('  [错误] 登录未完成，重跑本脚本。');
    process.exit(1);
  }
}

/* 2. 创建隧道 */
console.log('');
console.log('  [2/4] 创建隧道：' + TUNNEL_NAME);
const existing = run(bin, ['tunnel', 'list'], { stdio: 'pipe' });
const listOut = (existing.stdout || '') + (existing.stderr || '');
if (listOut.indexOf(TUNNEL_NAME) >= 0) {
  console.log('        已存在，跳过');
} else {
  run(bin, ['tunnel', 'create', TUNNEL_NAME]);
}

/* 3. 域名解析 */
if (domain) {
  console.log('');
  console.log('  [3/4] 把域名指向隧道：' + domain);
  const r = run(bin, ['tunnel', 'route', 'dns', TUNNEL_NAME, domain], { stdio: 'pipe' });
  const out = (r.stdout || '') + (r.stderr || '');
  if (out.indexOf('error') >= 0 || r.status !== 0) {
    console.log('        提示：' + out.trim().split('\n').slice(-2).join(' '));
    console.log('        若提示域名不在你的账号下，请先在 Cloudflare 控制台添加该域名');
  } else {
    console.log('        完成');
  }
} else {
  console.log('');
  console.log('  [3/4] 未指定域名，跳过 DNS 绑定');
  console.log('        以后可运行：cloudflared tunnel route dns ' + TUNNEL_NAME + ' 你的域名');
}

/* 4. 写 config.yml */
console.log('');
console.log('  [4/4] 写入配置文件');
const credsJson = path.join(CF_DIR, TUNNEL_NAME + '.json');
let tunnelId = '';
if (fs.existsSync(credsJson)) {
  try { tunnelId = JSON.parse(fs.readFileSync(credsJson, 'utf8')).TunnelID || ''; } catch (e) { /* ignore */ }
}
const cfgPath = path.join(CF_DIR, 'config.yml');
const lines = [];
lines.push('# 随风学随安风铃 · Cloudflare Tunnel 配置');
lines.push('tunnel: ' + TUNNEL_NAME);
if (tunnelId) lines.push('credentials-file: ' + credsJson);
lines.push('');
lines.push('ingress:');
lines.push('  - hostname: ' + (domain || '你的域名'));
lines.push('    service: http://127.0.0.1:8899');
lines.push('  - service: http_status:404');
lines.push('');
fs.writeFileSync(cfgPath, lines.join('\n'), 'utf8');
console.log('        ' + cfgPath);

console.log('');
console.log('  ============================================');
if (domain) {
  console.log('   配置完成。启动隧道：');
  console.log('     node tunnel.js --named');
  console.log('');
  console.log('   公网地址：https://' + domain);
} else {
  console.log('   隧道已创建。绑定域名后重跑本脚本即可。');
  console.log('   启动隧道：node tunnel.js --named');
}
console.log('  ============================================');
console.log('');
console.log('  接下来在网站设置里把 corsOrigin 改成你的域名，收紧跨域。');
console.log('');
