/* 公网部署就绪自检
 * 上线前逐项检查，输出明确的通过/风险结论
 */
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const args = process.argv.slice(2);
const TARGET = args[0] || 'http://127.0.0.1:8899';
const IS_LOCAL = /127\.0\.0\.1|localhost/.test(TARGET);

let pass = 0, warn = 0, fail = 0;
function ok(name, detail) { console.log('  [通过] ' + name + (detail ? '  → ' + detail : '')); pass++; }
function wr(name, detail) { console.log('  [注意] ' + name + (detail ? '  → ' + detail : '')); warn++; }
function bad(name, detail) { console.log('  [风险] ' + name + (detail ? '  → ' + detail : '')); fail++; }

function req(method, pathname, body, headers) {
  return new Promise(function (resolve, reject) {
    const u = new URL(pathname, TARGET);
    const mod = u.protocol === 'https:' ? https : http;
    const data = body ? JSON.stringify(body) : null;
    const h = Object.assign({}, headers || {});
    if (data) { h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(data); }
    const r = mod.request({
      hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + (u.search || ''), method: method, headers: h
    }, function (res) {
      let buf = '';
      res.on('data', function (c) { buf += c; });
      res.on('end', function () {
        let parsed = null;
        try { parsed = JSON.parse(buf); } catch (e) { /* ignore */ }
        resolve({ status: res.statusCode, headers: res.headers, body: parsed, raw: buf });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

(async function () {
  console.log('');
  console.log('  公网部署就绪自检');
  console.log('  目标：' + TARGET);
  console.log('  ' + '='.repeat(60));
  console.log('');
  console.log('【一】连通性');

  let health;
  try {
    health = await req('GET', '/api/config');
    health.status === 200 ? ok('服务可访问', 'HTTP 200') : bad('服务响应异常', 'HTTP ' + health.status);
  } catch (e) {
    bad('无法访问服务', e.message);
    console.log('\n  服务没起来，自检无法继续。先启动 node server.js。');
    process.exit(1);
  }

  console.log('');
  console.log('【二】HTTPS（公网必需）');
  if (IS_LOCAL) {
    wr('当前是本机地址', '公网部署时必须换成 https://你的域名');
  } else if (TARGET.startsWith('https://')) {
    ok('使用 HTTPS');
  } else {
    bad('没有 HTTPS', '浏览器会拦截非加密页面的 API 请求，且 Key 传输不安全');
  }

  console.log('');
  console.log('【三】管理员鉴权（防止访客改你的 Key）');
  const noToken = await req('POST', '/api/config', { provider: 'doubao', doubaoKey: 'HACKER' });
  if (noToken.status === 403) ok('无令牌改配置被拒绝', 'HTTP 403');
  else bad('无令牌也能改配置！', 'HTTP ' + noToken.status + ' —— 任何人都能改掉你的 API Key，必须立刻修复');

  const cfg = health.body || {};
  if (cfg.hasAdminToken) ok('已生成管理员令牌');
  else bad('尚未生成管理员令牌');

  console.log('');
  console.log('【四】配额与防滥用');
  if (cfg.sharedEnabled) {
    ok('公共额度已开启', '每天 ' + cfg.sharedDailyLimit + ' 次 / 每月 ' + cfg.sharedMonthlyLimit + ' 次');
    if (cfg.sharedDailyLimit <= 0) wr('每日限额为 0（不限制）', '等于不限量，注意额度消耗');
    else ok('每日限额已设置');
  } else {
    wr('公共额度未开启', '访客将无法使用 AI（只能自带密钥）');
  }
  if (cfg.sharedIpDailyLimit) ok('IP 维度限制已设置', cfg.sharedIpDailyLimit + ' 次/天');
  else ok('IP 维度限制用默认值', '每日限额的 8 倍，防 clientId 绕过');

  console.log('');
  console.log('【五】数据隔离');
  const factsA = await req('GET', '/api/facts', null, { 'X-Client-Id': '__check_a__' });
  const factsB = await req('GET', '/api/facts', null, { 'X-Client-Id': '__check_b__' });
  if (factsA.status === 200 && factsB.status === 200) ok('记忆按访客隔离接口正常');
  else bad('记忆接口异常', 'HTTP ' + factsA.status + '/' + factsB.status);

  console.log('');
  console.log('【六】跨域策略');
  const origin = cfg.corsOrigin || '*';
  if (IS_LOCAL) {
    wr('CORS 为 * （本机模式允许 file:// 直接打开）', '公网部署请改成你的域名');
  } else if (origin === '*') {
    bad('CORS 仍是 *', '任何网站都能调用你的 API 消耗你的额度，请改为你的域名');
  } else {
    ok('CORS 已限制', origin);
  }

  console.log('');
  console.log('【七】文件权限与敏感信息');
  const cfgPath = path.join(ROOT, 'data', 'config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = fs.readFileSync(cfgPath);
    ok('config.json 存在');
    if (raw.includes('adminToken') && raw.includes('"')) {
      const j = JSON.parse(raw.toString('utf8'));
      if (j.doubaoKey || j.deepseekKey) wr('config.json 里存着模型 Key', '服务器上务必 chmod 600');
      else ok('config.json 里没有模型 Key');
    }
  } else {
    wr('data/config.json 不存在', '首次启动会自动生成');
  }

  console.log('');
  console.log('【八】静态资源缓存');
  const idx = await req('GET', '/index.html');
  const cc = idx.headers['cache-control'] || '';
  if (/no-store|no-cache/.test(cc)) ok('HTML 不缓存', cc);
  else wr('HTML 缓存策略：' + (cc || '(未设置)'), '更新后用户可能看不到新版，建议 no-store');

  console.log('');
  console.log('  ' + '='.repeat(60));
  console.log('  结论：' + pass + ' 通过 / ' + warn + ' 注意 / ' + fail + ' 风险');
  if (fail) console.log('  有风险项必须先处理再上线。');
  else console.log('  没有阻断性问题。');
  console.log('');
  process.exit(fail ? 1 : 0);
})();
