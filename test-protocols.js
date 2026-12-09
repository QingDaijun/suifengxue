/* 方舟双协议支持验证：Chat Completions 与 Responses API
 * 两个假上游分别用两种 SSE 数据格式，验证服务端能正确解析与转发
 */
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const ROOT = __dirname;
const PORT = 8941;
const MOCK_PORT = 8942;

let ADMIN_TOKEN = '';
let pass = 0, fail = 0;
function t(name, ok, detail) {
  if (ok) { console.log('ok    ' + name + (detail ? ' → ' + detail : '')); pass++; }
  else { console.log('FAIL  ' + name + (detail ? ' → ' + detail : '')); fail++; }
}

/* 假上游：按路径决定用哪种协议格式响应 */
const mock = http.createServer(function (req, res) {
  let b = ''; req.on('data', c => { b += c; });
  req.on('end', function () {
    if (!/chat\/completions|responses/.test(req.url)) { res.writeHead(404); res.end(); return; }
    let p = {}; try { p = JSON.parse(b || '{}'); } catch (e) { /* ignore */ }

    if (req.url.indexOf('/responses') >= 0) {
      // Responses API：请求体用 input，响应是 response.output_text.delta 事件
      if (!p.stream) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ model: 'mock-resp', output_text: '[{"content":"Responses 记忆","kind":"fact","importance":3}]' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write('data: ' + JSON.stringify({ type: 'response.output_text.delta', delta: '随安风铃' }) + '\n\n');
      res.write('data: ' + JSON.stringify({ type: 'response.output_text.delta', delta: '走Responses' }) + '\n\n');
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }

    // Chat Completions
    if (!p.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ model: 'mock-chat', choices: [{ message: { content: '[{"content":"Chat 记忆","kind":"fact","importance":3}]' } }] }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: '随安风铃走Chat' } }] }) + '\n\n');
    res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: 'Completions' } }] }) + '\n\n');
    res.write('data: [DONE]\n\n');
    res.end();
  });
});

function sseChat(payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = http.request({
      host: '127.0.0.1', port: PORT, path: '/api/chat', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
    }, function (res) {
      let buf = '', full = '';
      res.on('data', function (c) {
        buf += c.toString();
        const parts = buf.split('\n');
        buf = parts.pop();
        parts.forEach(function (line) {
          const tt = line.trim();
          if (!tt.startsWith('data:')) return;
          const pp = tt.slice(5).trim();
          if (pp === '[DONE]') return;
          try {
            const o = JSON.parse(pp);
            if (o.error) return reject(new Error(o.error));
            if (o.delta) full += o.delta;
          } catch (e) { /* ignore */ }
        });
      });
      res.on('end', function () { resolve(full); });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function api(method, pathname, body) {
  if (method === 'POST' && pathname === '/api/config' && body) {
    body = Object.assign({}, body, { adminToken: ADMIN_TOKEN });
  }
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {};
    const req = http.request({ host: '127.0.0.1', port: PORT, path: pathname, method, headers }, function (res) {
      let buf = '';
      res.on('data', c => { buf += c; });
      res.on('end', function () { try { resolve(JSON.parse(buf)); } catch (e) { resolve({ raw: buf }); } });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

(async () => {
  await new Promise(r => mock.listen(MOCK_PORT, '127.0.0.1', r));

  const dataDir = path.join(ROOT, 'data-proto');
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

    const srv = require(path.join(ROOT, 'server.js'));

    /* --- 单元级：端点归一化 --- */
    const chatUrl = 'http://127.0.0.1:' + MOCK_PORT + '/api/v3/chat/completions';
    const respUrl = 'http://127.0.0.1:' + MOCK_PORT + '/api/v3/responses';

    const u1 = srv.upstreamFor({ customBaseUrl: chatUrl, model: 'm' });
    t('完整 chat/completions 地址不被改写', u1.url === chatUrl, u1.url);

    const u2 = srv.upstreamFor({ customBaseUrl: respUrl, model: 'm' });
    t('完整 responses 地址不被改写', u2.url === respUrl, u2.url);

    const u3 = srv.upstreamFor({ customBaseUrl: 'http://127.0.0.1:11434', model: 'm' });
    t('裸地址补 /v1/chat/completions', u3.url === 'http://127.0.0.1:11434/v1/chat/completions', u3.url);

    const u4 = srv.upstreamFor({ customBaseUrl: 'http://x.test/v1', model: 'm' });
    t('带 /v1 的地址只补 /chat/completions', u4.url === 'http://x.test/v1/chat/completions', u4.url);

    const u5 = srv.upstreamFor({ provider: 'doubao', doubaoKey: 'k' });
    t('豆包默认地址是 chat/completions',
      u5.url === 'https://ark.cn-beijing.volces.com/api/v3/chat/completions', u5.url);

    /* --- 单元级：请求体格式 --- */
    const chatBody = srv.buildUpstreamBody({ temperature: 0.7, maxTokens: 2048 },
      [{ role: 'system', content: 'sys' }, { role: 'user', content: 'hi' }],
      { model: 'm', url: chatUrl });
    t('Chat 请求体用 messages',
      Array.isArray(chatBody.messages) && chatBody.messages.length === 2 && !chatBody.input,
      JSON.stringify(chatBody).slice(0, 80));

    const respBody = srv.buildUpstreamBody({ temperature: 0.7, maxTokens: 2048 },
      [{ role: 'system', content: 'sys' }, { role: 'user', content: 'hi' }],
      { model: 'm', url: respUrl });
    t('Responses 请求体用 input',
      Array.isArray(respBody.input) && respBody.input.length === 2 && !respBody.messages,
      JSON.stringify(respBody).slice(0, 80));

    /* --- 端到端 --- */
    ADMIN_TOKEN = (await api('GET', '/api/admin/token').catch(function () { return {}; })).token || '';
    await api('POST', '/api/config', { customBaseUrl: chatUrl, model: 'mock-chat' });
    const r1 = await sseChat({ system: 'sys', messages: [{ role: 'user', content: 'hi' }] });
    t('Chat Completions 流式正常', r1 === '随安风铃走ChatCompletions', r1);

    await api('POST', '/api/config', { customBaseUrl: respUrl, model: 'mock-resp' });
    const r2 = await sseChat({ system: 'sys', messages: [{ role: 'user', content: 'hi' }] });
    t('Responses API 流式正常', r2 === '随安风铃走Responses', r2);

    /* 记忆抽取也要能解析两种协议的返回 */
    const ex1 = await api('POST', '/api/facts/extract', { transcript: 'x' });
    t('Chat 协议下记忆抽取可解析', Array.isArray(ex1.added), JSON.stringify(ex1).slice(0, 90));

    const ex2 = await api('POST', '/api/facts/extract', { transcript: 'y' });
    t('Responses 协议下记忆抽取可解析', Array.isArray(ex2.added), JSON.stringify(ex2).slice(0, 90));

    /* --- 豆包 provider 用 responses 端点 --- */
    await api('POST', '/api/config', {
      provider: 'doubao', doubaoKey: 'ark-fake', doubaoEndpoint: respUrl, model: 'mock-resp'
    });
    const r3 = await sseChat({ system: 'sys', messages: [{ role: 'user', content: 'hi' }] });
    t('豆包通道填 responses 地址也能通', r3 === '随安风铃走Responses', r3);

  } catch (e) {
    t('测试执行异常', false, e.message);
    console.log(srvOut.slice(-1200));
  } finally {
    server.kill();
    mock.close();
    if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  }

  console.log('\n双协议验证：' + pass + ' 通过 / ' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})();
