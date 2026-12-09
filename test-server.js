/* 随安风铃 AI 后端自测
 * 起一个假的上游（OpenAI 兼容 SSE）+ 真后端，验证：
 * 配置存取 / 连通性测试 / SSE 流式对话 / 会话持久化 / 记忆抽取 / 记忆 CRUD / 静态托管
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = __dirname;
const PORT = 8901;
const MOCK_PORT = 8902;

let ADMIN_TOKEN = '';
let pass = 0, fail = 0;
function t(name, ok, detail) {
  if (ok) { console.log('ok    ' + name + (detail ? ' → ' + detail : '')); pass++; }
  else { console.log('FAIL  ' + name + (detail ? ' → ' + detail : '')); fail++; }
}

/* ---------- 假上游：OpenAI 兼容 SSE ---------- */
const mock = http.createServer(function (req, res) {
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', function () {
    const isExtract = /你是信息抽取器/.test(body);
    if (!/chat\/completions/.test(req.url)) { res.writeHead(404); res.end(); return; }

    if (isExtract) {
      // 根据输入内容生成不同的事实，便于验证去重与新增
      let transcript = '';
      try { transcript = JSON.parse(body || '{}').messages?.[1]?.content || ''; } catch (e) { /* ignore */ }
      const marker = transcript.split('对话：').pop().trim().slice(0, 40);
      const facts = marker
        ? [{ content: '标记事实：' + marker, kind: 'fact', importance: 4 }]
        : [{ content: '空输入事实', kind: 'fact', importance: 1 }];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        model: 'mock-extract',
        choices: [{ message: { content: JSON.stringify(facts) } }]
      }));
      return;
    }

    const parsed = JSON.parse(body || '{}');
    const stream = parsed.stream;
    if (!stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ model: 'mock-model', choices: [{ message: { content: 'ok' } }] }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const chunks = ['随安', '风铃', '收到', '：', '你今天', '该学', '高等数学', '。'];
    let i = 0;
    const timer = setInterval(function () {
      if (i < chunks.length) {
        res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: chunks[i] } }] }) + '\n\n');
        i++;
      } else {
        res.write('data: [DONE]\n\n');
        res.end();
        clearInterval(timer);
      }
    }, 25);
  });
});

/* ---------- 工具 ---------- */
function api(method, pathname, body) {
  if (method === 'POST' && pathname === '/api/config' && body) {
    body = Object.assign({}, body, { adminToken: ADMIN_TOKEN });
  }
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      host: '127.0.0.1', port: PORT, path: pathname, method,
      headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}
    }, function (res) {
      let buf = '';
      res.on('data', c => { buf += c; });
      res.on('end', function () {
        try { resolve(JSON.parse(buf)); } catch (e) { resolve({ raw: buf }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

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
          const t = line.trim();
          if (!t.startsWith('data:')) return;
          const p = t.slice(5).trim();
          if (p === '[DONE]') return;
          try {
            const o = JSON.parse(p);
            if (o.error) reject(new Error(o.error));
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

function waitFor(fn, timeout) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    (function poll() {
      Promise.resolve()
        .then(fn)
        .then(function (ok) {
          if (ok) return resolve(true);
          if (Date.now() - start > timeout) return reject(new Error('等待超时'));
          setTimeout(poll, 250);
        })
        .catch(function () {
          if (Date.now() - start > timeout) return reject(new Error('等待超时'));
          setTimeout(poll, 250);
        });
    })();
  });
}

(async function () {
  await new Promise(r => mock.listen(MOCK_PORT, '127.0.0.1', r));

  // 独立数据目录，避免污染真实数据
  const dataDir = path.join(ROOT, 'data-test');
  if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: Object.assign({}, process.env, { PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dataDir }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let serverOut = '';
  server.stdout.on('data', d => { serverOut += d.toString(); });
  server.stderr.on('data', d => { serverOut += d.toString(); });

  try {
    await waitFor(async function () {
      const r = await api('GET', '/api/config');
      return r && r.provider !== undefined;
    }, 12000);
    // 取管理员令牌（配置写入需要）
    ADMIN_TOKEN = (await api('GET', '/api/admin/token').catch(function () { return {}; })).token || '';

    /* 1. 配置默认值 */
    const cfg0 = await api('GET', '/api/config');
    t('配置接口返回默认值', cfg0.provider === 'deepseek' && cfg0.hasDeepseekKey === false,
      'provider=' + cfg0.provider);

    /* 2. 保存配置（自定义端点） */
    const base = 'http://127.0.0.1:' + MOCK_PORT + '/v1';
    const saved = await api('POST', '/api/config', { provider: 'deepseek', customBaseUrl: base, model: 'mock-model' });
    const cfg1 = await api('GET', '/api/config');
    t('保存自定义 Base URL', saved.ok === true && cfg1.customBaseUrl === base, cfg1.customBaseUrl);

    /* 3. 连通性测试 */
    const test = await api('POST', '/api/test', { provider: 'deepseek', customBaseUrl: base, model: 'mock-model' });
    t('连通性测试通过', test.ok === true && /ok/.test(test.reply || ''), 'reply=' + (test.reply || test.error));

    /* 4. SSE 流式对话 */
    const reply = await sseChat({
      system: '你是随安风铃',
      messages: [{ role: 'user', content: '今天该学什么' }],
      persistUser: '今天该学什么',
      sessionId: null
    });
    t('SSE 流式返回完整内容', reply === '随安风铃收到：你今天该学高等数学。', reply);

    /* 5. 会话创建与消息落库 */
    const s = await api('POST', '/api/sessions', { title: '测试会话' });
    const sid = s.session.id;
    t('创建会话', !!sid, sid);

    await api('POST', '/api/sessions/' + sid + '/messages', { role: 'user', content: '你好' });
    const got = await api('GET', '/api/sessions/' + sid);
    t('会话消息持久化', got.session.messages.length === 1 && got.session.messages[0].content === '你好',
      got.session.messages.length + ' 条');

    /* 6. 记忆抽取（手动）—— 用与自动抽取不同的内容，避免命中去重 */
    const ext = await api('POST', '/api/facts/extract', { transcript: '我晚上效率高，喜欢先做数学计算题，目标院校是南昌航空大学。' });
    t('记忆抽取返回结果', Array.isArray(ext.added) && ext.added.length >= 1, ext.added.length + ' 条');

    /* 6b. 重复内容应被去重 */
    const ext2 = await api('POST', '/api/facts/extract', { transcript: '我晚上效率高，喜欢先做数学计算题，目标院校是南昌航空大学。' });
    t('重复记忆自动去重', Array.isArray(ext2.added) && ext2.added.length === 0, ext2.added.length + ' 条新增');

    /* 7. 记忆列表 */
    const fl = await api('GET', '/api/facts');
    t('记忆库可读取', fl.facts.length >= 1, fl.facts.length + ' 条');
    t('自动抽取已写入记忆', fl.facts.some(f => f.source === 'auto'), fl.facts.map(f => f.source).join(','));

    /* 8. 手动添加 + 删除记忆 */
    const add = await api('POST', '/api/facts', { content: '晚上学习效率高', kind: 'preference', importance: 4 });
    const fl2 = await api('GET', '/api/facts');
    t('手动添加记忆', fl2.facts.some(f => f.content === '晚上学习效率高'), fl2.facts.length + ' 条');
    await api('DELETE', '/api/facts/' + add.fact.id);
    const fl3 = await api('GET', '/api/facts');
    t('删除记忆', !fl3.facts.some(f => f.id === add.fact.id), fl3.facts.length + ' 条');

    /* 9. 会话列表与删除 */
    const sl = await api('GET', '/api/sessions');
    t('会话列表可读', Array.isArray(sl.sessions) && sl.sessions.length >= 1, sl.sessions.length + ' 个');
    await api('DELETE', '/api/sessions/' + sid);
    const sl2 = await api('GET', '/api/sessions');
    t('删除会话', !sl2.sessions.some(x => x.id === sid), sl2.sessions.length + ' 个');

    /* 10. 静态托管 */
    const html = await new Promise(function (resolve) {
      http.get('http://127.0.0.1:' + PORT + '/index.html', function (res) {
        let b = ''; res.on('data', c => b += c); res.on('end', () => resolve({ code: res.statusCode, body: b }));
      });
    });
    t('静态首页可访问', html.code === 200 && html.body.indexOf('aiFab') >= 0, 'HTTP ' + html.code);

    /* 11. 目录穿越防护（用编码形式，避免被客户端规范化掉） */
    const trav = await new Promise(function (resolve) {
      const req = http.request({
        host: '127.0.0.1', port: PORT, path: '/%2e%2e%2f%2e%2e%2fpackage.json', method: 'GET'
      }, function (res) {
        let b = ''; res.on('data', c => b += c);
        res.on('end', function () { resolve({ code: res.statusCode, len: b.length, head: b.slice(0, 40) }); });
      });
      req.on('error', e => resolve({ code: 0, len: 0, head: e.message }));
      req.end();
    });
    t('目录穿越被拦截', trav.code !== 200 || trav.len < 50, 'HTTP ' + trav.code + ' ' + trav.head.replace(/\s+/g, ' '));

    /* 12. 未知接口 */
    const unk = await api('GET', '/api/nope');
    t('未知接口返回 404', unk.error === '未知接口', unk.error);

    /* 13. 豆包通道解析（单元级） */
    const srv = require(path.join(ROOT, 'server.js'));
    const ark = srv.upstreamFor({ provider: 'doubao', doubaoKey: 'k' });
    t('豆包默认走方舟官方地址',
      ark.url === 'https://ark.cn-beijing.volces.com/api/v3/chat/completions' && ark.key === 'k',
      ark.url);

    const arkModel = srv.upstreamFor({ provider: 'doubao', doubaoKey: 'k', model: 'doubao-seed-1-6-250615' });
    t('豆包预置模型用 Model ID 调用', arkModel.model === 'doubao-seed-1-6-250615', arkModel.model);

    const arkEp = srv.upstreamFor({ provider: 'doubao', doubaoKey: 'k', doubaoEndpoint: 'ep-20241234abc' });
    t('豆包接入点 ID 优先于 Model ID', arkEp.model === 'ep-20241234abc', arkEp.model);

    const arkUrl = srv.upstreamFor({ provider: 'doubao', doubaoKey: 'k', doubaoEndpoint: 'https://x.test/v1/chat/completions' });
    t('豆包填完整 URL 时不误当模型名',
      arkUrl.url === 'https://x.test/v1/chat/completions' && arkUrl.model !== 'https://x.test/v1/chat/completions',
      arkUrl.model);

    const noKey = srv.upstreamFor({ provider: 'doubao', doubaoKey: '' });
    t('豆包缺 Key 时给出明确提示', !!noKey.error && noKey.error.indexOf('API Key') >= 0, noKey.error);

    const custom = srv.upstreamFor({ provider: 'deepseek', customBaseUrl: 'http://127.0.0.1:11434' });
    t('自定义端点自动补 /v1/chat/completions',
      custom.url === 'http://127.0.0.1:11434/v1/chat/completions', custom.url);

    const ds = srv.upstreamFor({ provider: 'deepseek', deepseekKey: 'sk-x' });
    t('DeepSeek 默认地址正确', ds.url === 'https://api.deepseek.com/chat/completions' && ds.model === 'deepseek-chat',
      ds.url + ' / ' + ds.model);

  } catch (e) {
    t('测试执行异常', false, e.message);
    console.log('\n服务器输出：\n' + serverOut.slice(-1500));
  } finally {
    server.kill();
    mock.close();
    if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  }

  console.log('\n后端自测：' + pass + ' 通过 / ' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})();
