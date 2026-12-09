/* 多访客隔离验证：多人共用一个服务器时，记忆与会话不能互相串 */
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const ROOT = __dirname;
const PORT = 8951;
const MOCK_PORT = 8952;

let ADMIN_TOKEN = '';
let pass = 0, fail = 0;
function t(name, ok, detail) {
  if (ok) { console.log('ok    ' + name + (detail ? ' → ' + detail : '')); pass++; }
  else { console.log('FAIL  ' + name + (detail ? ' → ' + detail : '')); fail++; }
}

const mock = http.createServer(function (req, res) {
  let b = ''; req.on('data', c => { b += c; });
  req.on('end', function () {
    let p = {}; try { p = JSON.parse(b || '{}'); } catch (e) { /* ignore */ }
    if (!p.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ model: 'mock', choices: [{ message: { content: '[{"content":"测试记忆条目","kind":"fact","importance":3}]' } }] }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: 'ok' } }] }) + '\n\n');
    res.write('data: [DONE]\n\n');
    res.end();
  });
});

function api(method, pathname, body, clientId) {
  if (method === 'POST' && pathname === '/api/config' && body) {
    body = Object.assign({}, body, { adminToken: ADMIN_TOKEN });
  }
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = {};
    if (data) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(data); }
    if (clientId) headers['X-Client-Id'] = clientId;
    const req = http.request({ host: '127.0.0.1', port: PORT, path: pathname, method, headers }, function (res) {
      let buf = '';
      res.on('data', c => { buf += c; });
      res.on('end', function () { try { resolve({ status: res.statusCode, body: JSON.parse(buf) }); } catch (e) { resolve({ status: res.statusCode, body: buf }); } });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

(async () => {
  await new Promise(r => mock.listen(MOCK_PORT, '127.0.0.1', r));

  const dataDir = path.join(ROOT, 'data-iso');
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
    await api('POST', '/api/config', { customBaseUrl: 'http://127.0.0.1:' + MOCK_PORT + '/v1', model: 'mock' });

    const A = 'client-A';
    const B = 'client-B';

    /* A 添加记忆 */
    await api('POST', '/api/facts', { content: 'A的弱点是定积分', kind: 'weakness', importance: 4 }, A);

    /* B 不应看到 A 的记忆 */
    const bView = await api('GET', '/api/facts', null, B);
    t('B 看不到 A 的记忆', bView.body.facts.length === 0, 'B 看到 ' + bView.body.facts.length + ' 条');

    /* A 自己能看到 */
    const aView = await api('GET', '/api/facts', null, A);
    t('A 能看到自己的记忆', aView.body.facts.length === 1, aView.body.facts.length + ' 条');

    /* A 添加第二条，B 依然看不到 */
    await api('POST', '/api/facts', { content: 'B不该看到这条', kind: 'fact', importance: 3 }, A);
    const bView2 = await api('GET', '/api/facts', null, B);
    t('A 再加一条后 B 仍看不到', bView2.body.facts.length === 0, 'B 看到 ' + bView2.body.facts.length + ' 条');

    /* B 自己添加后各自独立 */
    await api('POST', '/api/facts', { content: 'B的弱点是数列', kind: 'weakness', importance: 4 }, B);
    const aView2 = await api('GET', '/api/facts', null, A);
    const bView3 = await api('GET', '/api/facts', null, B);
    t('A 有 2 条、B 有 1 条，互不干扰',
      aView2.body.facts.length === 2 && bView3.body.facts.length === 1,
      'A=' + aView2.body.facts.length + ' B=' + bView3.body.facts.length);

    /* B 不能删 A 的记忆 */
    const aFactId = aView2.body.facts[0].id;
    const delOther = await api('DELETE', '/api/facts/' + aFactId, null, B);
    const afterDel = await api('GET', '/api/facts', null, A);
    t('B 删不掉 A 的记忆', afterDel.body.facts.length === 2,
      '删后 A 仍有 ' + afterDel.body.facts.length + ' 条');

    /* A 能删自己的 */
    await api('DELETE', '/api/facts/' + aFactId, null, A);
    const afterDel2 = await api('GET', '/api/facts', null, A);
    t('A 能删自己的记忆', afterDel2.body.facts.length === 1, '剩 ' + afterDel2.body.facts.length + ' 条');

    /* 会话隔离 */
    const sA = await api('POST', '/api/sessions', { title: 'A的会话' }, A);
    const sB = await api('POST', '/api/sessions', { title: 'B的会话' }, B);
    const listA = await api('GET', '/api/sessions', null, A);
    const listB = await api('GET', '/api/sessions', null, B);
    t('会话列表按访客隔离',
      listA.body.sessions.length === 1 && listB.body.sessions.length === 1 &&
      listA.body.sessions[0].title === 'A的会话' && listB.body.sessions[0].title === 'B的会话',
      'A=' + listA.body.sessions.length + ' B=' + listB.body.sessions.length);

    const crossA = await api('GET', '/api/sessions/' + sB.body.session.id, null, A);
    t('A 访问 B 的会话被拒', crossA.status === 403, '状态 ' + crossA.status);

    const crossOwn = await api('GET', '/api/sessions/' + sA.body.session.id, null, A);
    t('A 访问自己的会话正常', crossOwn.status === 200, '状态 ' + crossOwn.status);

    /* 无 clientId 的请求（老客户端）归到 host，看不到 A/B 的 */
    const noId = await api('GET', '/api/facts');
    t('不带标识的请求看不到访客记忆', noId.body.facts.length === 0, noId.body.facts.length + ' 条');

    /* 自动抽取的记忆也要隔离 */
    await api('POST', '/api/chat', {
      system: 'sys', messages: [{ role: 'user', content: '我说我数学很弱' }], persistUser: '我说我数学很弱', clientId: A
    }, A);
    await new Promise(r => setTimeout(r, 600));
    const aAuto = await api('GET', '/api/facts', null, A);
    const bAuto = await api('GET', '/api/facts', null, B);
    t('自动抽取的记忆也按访客隔离',
      aAuto.body.facts.length >= 2 && bAuto.body.facts.length === 1,
      'A=' + aAuto.body.facts.length + ' B=' + bAuto.body.facts.length);

  } catch (e) {
    t('测试执行异常', false, e.message);
    console.log(srvOut.slice(-1000));
  } finally {
    server.kill();
    mock.close();
    if (fs.existsSync(dataDir)) fs.rmSync(dataDir, { recursive: true, force: true });
  }

  console.log('\n多访客隔离验证：' + pass + ' 通过 / ' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})();
