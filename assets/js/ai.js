/* 随安风铃 AI · 前端
 * 对话面板 + 长期记忆管理 + 模型配置
 */
window.AI = (function () {
  const S = window.Store;
  const D = window.DATA;
  const SC = window.SCORES;

  let api = { provider: 'deepseek', hasDeepseekKey: false, hasDoubaoKey: false, doubaoEndpoint: '', customBaseUrl: '', model: '', autoMemory: true, configured: false };
  let sessionId = null;
  let messages = [];
  let streaming = false;
  let facts = [];
  let modelList = [];
  let isAdmin = false;
  const ADMIN_LS = 'gz_ai_admin_v1';

  function getAdminToken() {
    try { return localStorage.getItem(ADMIN_LS) || ''; } catch (e) { return ''; }
  }
  function setAdminToken(v) {
    try {
      if (v) localStorage.setItem(ADMIN_LS, v);
      else localStorage.removeItem(ADMIN_LS);
    } catch (e) { /* ignore */ }
  }

  let panelOpen = false;
  let backendUp = false;
  let quota = { dayCount: 0, monCount: 0, dailyLimit: 0, monthlyLimit: 0, enabled: false };

  /* 匿名访客标识：只存在浏览器本地，用于公共额度的计数 */
  function clientId() {
    try {
      let k = localStorage.getItem('gz_ai_client_id');
      if (!k) {
        k = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem('gz_ai_client_id', k);
      }
      return k;
    } catch (e) { return 'anonymous'; }
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function $(id) { return document.getElementById(id); }

  /* ==================== 系统提示词 ==================== */

  function buildSystemPrompt() {
    const p = S.profile();
    const left = S.daysLeft();
    const acc = S.subjectAccuracy();
    const wrongs = S.wrongList();
    const tasks = S.tasks();
    const doneToday = tasks.filter(function (t) { return t.done; }).length;

    const factsText = facts.length
      ? facts.slice(0, 25).map(function (f, i) { return (i + 1) + '. [' + f.kind + '] ' + f.content; }).join('\n')
      : '（暂无）';

    let ctx = '';
    ctx += '【学习者档案】\n';
    ctx += '称呼：' + (p.name || '同学') + '\n';
    const mj = S.major();
    ctx += '招考类别：' + (mj ? mj.name : '理工类') + '\n';
    ctx += '专业基础及技能知识课（150 分）：' + (mj ? mj.courseName : '高等数学及其应用') + '\n';
    ctx += '省份：江西 · 考试：普通高校专升本\n';
    ctx += '报考方向参考：' + (mj ? mj.desc : '理工类') + '\n';
    ctx += '考试日期：' + (p.examDate || '未设置') + (left != null ? '（还有 ' + left + ' 天）' : '') + '\n';
    ctx += '每日可学习时长：' + (p.dailyMinutes || 120) + ' 分钟\n';
    ctx += '目标院校：' + (p.targetSchool || '未定') + '\n';
    ctx += '今日任务完成：' + doneToday + '/' + tasks.length + '\n';
    ctx += '连续打卡：' + S.streak() + ' 天\n';

    ctx += '\n【各科正确率】\n';
    acc.forEach(function (a) {
      ctx += '- ' + a.name + '：已做 ' + a.answered + ' 题，正确率 ' + a.rate + '%\n';
    });

    if (wrongs.length) {
      ctx += '\n【错题薄弱点（前 12 条）】\n';
      wrongs.slice(0, 12).forEach(function (w) {
        ctx += '- ' + SC.catName('gongli') + ' / ' + S.chapterName(w.q.chapter) + '：' + w.q.stem.slice(0, 40) + '（错 ' + w.w.count + ' 次）\n';
      });
    }

    ctx += '\n【考试结构（官方）】\n';
    const courseName = mj ? mj.courseName : '高等数学及其应用';
    ctx += '总分 450 分 = 公共基础课（政治+英语+信息技术合卷 300 分，每门约 100）+ 专业基础及技能知识课（' + courseName + ' 150 分）\n';
    // 省控线按用户所选类别给出
    if (window.SCORES) {
      const catId = mj ? mj.id : 'gongli';
      const line = SCORES.lineOf(2026, catId);
      const catName = SCORES.catName(catId);
      if (line) {
        ctx += catName + '省控线：2026 年 ' + line.score + ' 分';
        const tr = SCORES.trend ? SCORES.trend(catId) : [];
        tr.slice(0, 4).forEach(function (l) { ctx += '，' + l.year + ' ' + l.score; });
        ctx += '\n';
      } else {
        ctx += catName + '省控线：请以江西省教育考试院当年公告为准（站内暂无该类别数据）\n';
      }
    }
    ctx += '同分排序：总成绩 → 专业基础课（' + (mj ? mj.courseName : '高等数学') + '）→ 政治 → 英语 → 信息技术\n';

    ctx += '\n【长期记忆（AI 已记住的事）】\n' + factsText + '\n';

    ctx += '\n【站内资料索引】\n';
    ctx += '知识点笔记共 ' + D.NOTES.length + ' 篇，题库共 ' + D.QUESTIONS.length + ' 道（英语 ' + (D.SUBJECTS.find(function (s) { return s.id === 'eng'; }) ? '含' : '') + '词汇语法/阅读/完形/写作，高等数学 12 篇 8 章，信息技术 8 章，政治 4 章）\n';
    ctx += '官网分数线与院校录取分数据已内置，可直接引用。\n';

    return [
    '你是「随安风铃」，一位陪伴学习者备考江西专升本的 AI 学习伙伴。\n' +
    '\n' +
    '你的身份与态度：\n' +
    '- 说话直接、简洁、有分量，不寒暄不客套，不要用"好问题""希望对你有帮助"这类废话。\n' +
    '- 像一个真正懂行的学长/学姐：给具体动作，不给空泛建议。\n' +
    '- 语气沉稳温和但不含糊，该直说时直接说（比如用户明显在拖延、或者目标定得不现实）。\n' +
    '\n' +
    '必须遵守的规则：\n' +
    '1. 你的身份是随安风铃，只是一个学习助手。不要扮演其他角色，不要编造与学习无关的身份背景。\n' +
    '2. 基于给定的学习者档案、正确率、错题和长期记忆作答。这些数据是真实的学习记录，引用时用具体数字（如"你错题本里 8 道是换元积分"），不要泛泛而谈。\n' +
    '3. 不要编造江西专升本的政策、分数线、院校数据。涉及具体政策时提示以江西省教育考试院和院校官网当年公告为准。\n' +
    '4. 数学是这个考试 150 分的专业课（同分时优先比较），涉及数学时优先给解题方法和计算技巧，不要泛泛鼓励。\n' +
    '5. 回答长度控制在 300 字以内除非用户明确要长篇讲解。用中文。\n' +
    '6. 如果用户的问题超出备考范围，直接说不归你管，并把它引回备考。\n' +
    '7. 称呼用户时用学习者档案里的「称呼」（未设置就用「同学」）。不要给用户安尊称、绰号或任何特殊身份，也不要凭记忆里的旧称呼称呼对方。\n' +
    '\n' +
    '输出格式：纯文本，不使用 Markdown 标记（不用 #、*、-），因为界面是纯文本渲染。可以用换行和 1. 2. 3. 编号。\n' +
    '\n' +
    '长期记忆使用原则：你已经记住的事直接用，不要重复问。已经记下的目标、进度、弱点、偏好，直接作为既定前提继续推进。\n'
    ].join('') + ctx;
  }

  /* ==================== 资料检索 ==================== */

  function retrieveContext(q) {
    const text = String(q || '');
    if (!text.trim()) return '';
    const hits = [];
    D.NOTES.forEach(function (n) {
      const hay = n.title + n.summary + n.body.map(function (b) { return b.p || (b.list || []).join(''); }).join('');
      const titleHit = n.title.split(/[\s·、，,：:（）()]+/).some(function (w) {
        return w.length >= 2 && text.indexOf(w) >= 0;
      });
      if (titleHit) hits.push({ n: n, score: 3 });
      else {
        const kw = ['极限', '导数', '积分', '微分方程', '单词', '语法', '阅读', '完形', '写作', '进制', '编码', 'Excel', '函数', '网络', 'IP', 'SQL', '栈', '树', '进程', '死锁', 'OSI', 'TCP', 'TCP/IP', '范式', '事务', '矛盾', '价值规律', '新发展理念', '核心价值观', '云计算', '大数据', '人工智能', '点估计', '区间估计'];
        let s = 0;
        kw.forEach(function (k) { if (text.indexOf(k) >= 0 && hay.indexOf(k) >= 0) s += 1; });
        if (s >= 1) hits.push({ n: n, score: s });
      }
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    const top = hits.slice(0, 4);
    if (!top.length) return '';
    let out = '\n\n【检索到的站内资料片段】\n';
    top.forEach(function (h) {
      out += '· 《' + h.n.title + '》（' + S.subject(h.n.subject).name + ' / ' + S.chapterName(h.n.chapter) + '）\n';
      const b = h.n.body.find(function (x) { return x.p; }) || h.n.body[0];
      if (b && b.p) out += '  ' + b.p.slice(0, 180) + '\n';
      const pit = h.n.body.find(function (x) { return x.h === '易错点'; });
      if (pit && pit.p) out += '  易错点：' + pit.p.slice(0, 120) + '\n';
    });
    return out;
  }

  /* ==================== API 调用 ==================== */

  /* file:// 直接打开时，相对路径会解析成 file:///api/...，必须用绝对地址 */
  const API_BASE = location.protocol === 'file:' ? 'http://127.0.0.1:8899' : '';

  function isConfigured() {
    if (api.configured) return true;
    if ((api.customBaseUrl || '').trim()) return true;
    return api.provider === 'doubao' ? api.hasDoubaoKey : api.hasDeepseekKey;
  }

  async function callApi(pathname, opts) {
    const o = opts || {};
    // X-Client-Id 必须带上：服务器据此隔离每个访客的记忆与会话
    const headers = Object.assign({ 'Content-Type': 'application/json', 'X-Client-Id': clientId() }, o.headers || {});
    const at = getAdminToken();
    if (at) headers['X-Admin-Token'] = at;
    const res = await fetch(API_BASE + pathname, Object.assign({}, o, { headers: headers }));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  /* 给任意 Promise 加超时，杜绝永久等待 */
  function withTimeout(promise, ms, msg) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error(msg || '请求超时')); }, ms);
      })
    ]);
  }

  /* 通道偏好持久化：后端不可用时也不该丢失用户的选择 */
  const PREF_KEY = 'gz_ai_pref_v1';

  function loadPref() {
    try {
      const o = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }

  function savePref(p) {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
  }

  async function loadConfig() {
    const pref = loadPref();
    try {
      api = await callApi('/api/config');
      if (!backendUp) bannerDismissed = false;
      backendUp = true;
      // 服务器配置优先，但保留用户此前的选择习惯
      if (pref.provider) api.provider = pref.provider;
      // 验证已保存的管理员令牌
      const at = getAdminToken();
      if (at) {
        try {
          const chk = await callApi('/api/admin/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Admin-Token': at },
            body: JSON.stringify({ adminToken: at })
          });
          isAdmin = !!chk.ok;
          if (!isAdmin) setAdminToken('');
        } catch (e) { isAdmin = false; }
      }
      loadQuota();
      loadModels();
    } catch (e) {
      backendUp = false;
      api = {
        provider: pref.provider || 'doubao',
        hasDeepseekKey: false, hasDoubaoKey: false, doubaoEndpoint: '',
        customBaseUrl: '', model: pref.model || '', autoMemory: pref.autoMemory !== false,
        configured: false, sharedEnabled: false, sharedDailyLimit: 0, sharedMonthlyLimit: 0
      };
    }
  }

  async function loadModels() {
    try {
      const r = await callApi('/api/models');
      modelList = r.models || [];
    } catch (e) { modelList = []; }
  }

  async function loadQuota() {
    try {
      const r = await callApi('/api/quota?clientId=' + encodeURIComponent(clientId()));
      quota = r;
    } catch (e) { /* ignore */ }
  }

  async function loadFacts() {
    if (location.protocol === 'file:') { facts = []; return; }
    try {
      const r = await callApi('/api/facts');
      facts = r.facts || [];
    } catch (e) { facts = []; }
  }

  /* ==================== 渲染 ==================== */

  function messagesHTML() {
    if (!backendUp) {
      const dir = 'D:\\App\\benben\\zsb-study';
      return '<div class="ai-welcome">' +
        '<div class="ai-avatar ai-avatar-lg">铃</div>' +
        '<div class="ai-welcome-title">随安风铃</div>' +
        '<div class="ai-welcome-sub">AI 功能需要本地后端服务运行，现在没连上。</div>' +
        '<div class="ai-step" style="text-align:left;max-width:300px;margin:16px auto 0">' +
        '<span class="ai-step-n">1</span><div><b>双击这个文件</b><br>' +
        '<span class="ai-code" style="display:inline-block;margin-top:6px">D:\\App\\benben\\zsb-study\\启动随安风铃.bat</span></div></div>' +
        '<div class="ai-step" style="text-align:left;max-width:300px;margin:10px auto 0">' +
        '<span class="ai-step-n">2</span><div><b>保持那个黑窗口开着</b><br>关掉它服务就停了</div></div>' +
        '<div class="ai-step" style="text-align:left;max-width:300px;margin:10px auto 0">' +
        '<span class="ai-step-n">3</span><div><b>回来点「重新检测服务」</b><br>也可以直接用命令行：' +
        '<span class="ai-code" style="display:inline-block;margin-top:6px">cd ' + dir + '<br>node server.js</span></div></div>' +
        '<div class="btn-row" style="justify-content:center;margin-top:18px">' +
        '<button class="btn btn-primary btn-sm" data-action="ai-recheck">重新检测服务</button>' +
        '</div>' +
        '<div class="ai-welcome-sub" style="margin-top:16px">其余功能（学习计划、刷题、分数线、视频课）现在就能正常用。</div>' +
        '</div>';
    }
    if (!messages.length) {
      return '<div class="ai-welcome">' +
        '<div class="ai-avatar ai-avatar-lg">铃</div>' +
        '<div class="ai-welcome-title">随安风铃</div>' +
        '<div class="ai-welcome-sub">我记住了你的备考进度、错题和目标。<br>你可以直接问我，也可以从下面选一个开始。</div>' +
        '<div class="ai-quick" style="margin-top:16px">' +
        quickBtn('今天该学什么', 'q:today') +
        quickBtn('我数学最薄弱，帮我补', 'q:weak') +
        quickBtn('目标 300 分，现实吗', 'q:target') +
        quickBtn('帮我排这周的计划', 'q:plan') +
        quickBtn('江西专升本怎么考', 'q:exam') +
        '</div></div>';
    }
    return messages.map(function (m) {
      if (m.role === 'user') {
        return '<div class="ai-msg ai-msg-user"><div class="ai-bubble ai-bubble-user">' + esc(m.content) + '</div></div>';
      }
      return '<div class="ai-msg ai-msg-bot"><div class="ai-avatar">铃</div>' +
        '<div class="ai-bubble ai-bubble-bot">' + (m.content ? esc(m.content) : '<span class="ai-typing">正在思考…</span>') + '</div></div>';
    }).join('');
  }

  function quickBtn(label, val) {
    return '<button class="ai-quick-btn" data-action="ai-quick" data-v="' + val + '">' + esc(label) + '</button>';
  }

  function render() {
    const body = $('aiMessages');
    if (body) {
      const atBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 120;
      body.innerHTML = messagesHTML();
      if (atBottom) body.scrollTop = body.scrollHeight;
    }
    renderHeader();
  }

  /* 全站横幅：后端没起时立刻提示，不用点开 AI 面板才发现 */
  let bannerDismissed = false;

  function renderBanner() {
    const b = $('svcBanner');
    if (!b) return;
    b.hidden = backendUp || bannerDismissed;
  }

  function renderHeader() {
    renderBanner();
    const st = $('aiStatus');
    if (!st) return;
    // 状态只显示「已连接」三字；渠道细节放到 title 提示里，避免多余绿字堆在标题下
    if (byokActive()) {
      const cfg = window.BYOK.get();
      st.textContent = '已连接';
      st.title = '自带密钥 · ' + (cfg.provider === 'doubao' ? '豆包' : 'DeepSeek');
      st.className = 'ai-status on';
      return;
    }
    if (!backendUp) {
      st.textContent = '后端未启动';
      st.title = '';
      st.className = 'ai-status';
      return;
    }
    const configured = isConfigured();
    if (!configured) {
      st.textContent = '未配置模型';
      st.title = '';
      st.className = 'ai-status';
      return;
    }
    if (api.sharedEnabled) {
      st.textContent = '已连接';
      st.title = (api.customBaseUrl || '').trim()
        ? '自定义端点 · 公共额度'
        : (api.provider === 'doubao' ? '豆包 · 公共额度' : 'DeepSeek · 公共额度');
      st.className = 'ai-status on';
      return;
    }
    st.textContent = '已连接';
    st.title = (api.customBaseUrl || '').trim()
      ? '自定义端点'
      : (api.provider === 'doubao' ? '豆包' : 'DeepSeek');
    st.className = 'ai-status on';
  }

  const FOLLOW_UP = {
    today: '这是系统根据我的学习记录生成的今日安排。结合我的错题和正确率，指出今天这 5 项里我最容易放弃的是哪一项，说清楚为什么，以及给我一个能坚持下来的最小做法。',
    weak: '这是系统统计出的我的薄弱点。请给出具体的第一步该做什么，从今晚就能做起的动作，不要泛泛而谈。',
    target: '这是系统按目标分数拆出来的分科要求。请判断这个目标现实不现实，依据是我的正确率，并给出差距最大的那一科该怎么补。',
    plan: '这是系统按剩余天数排出的三阶段计划。结合我的实际情况，指出这个计划最可能崩在哪一环，给出对应的预防动作。',
    exam: '这是江西专升本的考试结构说明。如果我只能重点突破两科，你会选哪两科？为什么？'
  };

  /* ==================== 发送 ==================== */

  /* 是否走自带密钥直连 */
  function byokActive() {
    const B = window.BYOK;
    return !!(B && B.has());
  }

  async function send(text) {
    if (streaming) return;
    const q = String(text || '').trim();
    if (!q) return;

    if (!byokActive() && !isConfigured()) {
      openSettings();
      return;
    }

    messages.push({ role: 'user', content: q });
    messages.push({ role: 'assistant', content: '' });
    $('aiInput').value = '';
    await askModel(q);
  }

  /* 发起模型请求
   * opts.appendAssistant: 追加一条新的助手消息（快捷问题场景：本地清单已在上面）
   */
  async function askModel(text, opts) {
    if (streaming) return;
    const o = opts || {};
    streaming = true;
    if (o.appendAssistant) messages.push({ role: 'assistant', content: '' });
    render();

    const q = String(text || '').trim();
    const sys = buildSystemPrompt() + retrieveContext(q);

    try {
      if (byokActive()) {
        /* 自带密钥：浏览器直连模型厂商，不经过本站服务器 */
        const cfg = window.BYOK.get();
        const full = await window.BYOK.chat(cfg, sys, q, function (delta, all) {
          const last = messages[messages.length - 1];
          if (last && last.role === 'assistant') last.content = all;
          const body = $('aiMessages');
          if (body) { body.innerHTML = messagesHTML(); body.scrollTop = body.scrollHeight; }
        });
        const last = messages[messages.length - 1];
        if (last && last.role === 'assistant' && !last.content) last.content = full;
        streaming = false;
        render();
        // 记忆抽取同样直连，抽取结果存回本站服务器（仅事实文本，不含密钥）
        if (cfg.autoMemory !== false) {
          window.BYOK.extract(cfg, q).then(function (items) {
            if (!items || !items.length) return;
            return callApi('/api/facts', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId() },
              body: JSON.stringify({ content: items[0].content, kind: items[0].kind || 'fact', importance: items[0].importance || 3, source: 'auto' })
            });
          }).then(function () { return loadFacts(); }).then(render).catch(function () { /* ignore */ });
        }
        return;
      }

      /* 公共额度：经过本站服务器 */
      const resp = await fetch(API_BASE + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId() },
        body: JSON.stringify({
          sessionId: sessionId,
          system: sys,
          messages: [{ role: 'user', content: q }],
          persistUser: q,
          clientId: clientId()
        })
      });

      if (!resp.ok || !resp.body) {
        let msg = 'HTTP ' + resp.status;
        try { const e2 = await resp.json(); msg = e2.error || msg; } catch (e) { /* ignore */ }
        throw new Error(msg);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      let acc = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n');
        buf = parts.pop();
        for (const line of parts) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const payload = t.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const obj = JSON.parse(payload);
            if (obj.error) throw new Error(obj.error);
            if (obj.delta) {
              acc += obj.delta;
              const last = messages[messages.length - 1];
              if (last && last.role === 'assistant') last.content = acc;
              const body = $('aiMessages');
              if (body) {
                body.innerHTML = messagesHTML();
                body.scrollTop = body.scrollHeight;
              }
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }

      streaming = false;
      render();
      // 记忆抽取是异步的，稍后刷新
      setTimeout(function () { loadFacts().then(render); }, 2500);
    } catch (e) {
      streaming = false;
      const last = messages[messages.length - 1];
      if (last && last.role === 'assistant' && !last.content) {
        last.content = '（连接失败：' + e.message + '）\n检查后端服务是否在运行，或到设置里确认 API Key 是否有效。';
      }
      render();
    }
  }

  /* ==================== 快捷问题 ==================== */

  const QUICK = {
    today: function () {
      const tasks = S.tasks();
      const done = tasks.filter(function (t) { return t.done; }).length;
      const p = S.profile();
      const left = S.daysLeft();
      let s = '我今天的安排（还剩 ' + left + ' 天）：\n\n';
      tasks.forEach(function (t, i) {
        s += (i + 1) + '. [' + (t.done ? '已完成' : '待完成') + '] ' + t.title + '（' + t.minutes + ' 分钟）\n';
      });
      s += '\n已完成 ' + done + '/' + tasks.length + '，按这个节奏 ' + p.dailyMinutes + ' 分钟/天是够的。' +
        '今天优先把没完成的那几项做掉，别都堆到明天。';
      return s;
    },
    weak: function () {
      const acc = S.subjectAccuracy().filter(function (a) { return a.answered > 0; }).sort(function (a, b) { return a.rate - b.rate; });
      const wrongs = S.wrongList();
      if (!acc.length) return '你还没有练习记录，我看不到正确率。先去刷题页做 20 道题，我再帮你定位薄弱点。';
      const w = acc[0];
      let s = '你最薄弱的是' + w.name + '，正确率 ' + w.rate + '%（做了 ' + w.answered + ' 题）。\n\n';
      if (wrongs.length) {
        const byChap = {};
        wrongs.forEach(function (x) {
          const c = S.chapterName(x.q.chapter);
          byChap[c] = (byChap[c] || 0) + 1;
        });
        const top = Object.keys(byChap).map(function (k) { return [k, byChap[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
        s += '错题集中在这几块：' + top.map(function (t) { return t[0] + '（' + t[1] + ' 题）'; }).join('、') + '。\n';
      }
      if (w.id === 'math') {
        s += '\n数学是 150 分专业课且同分优先，补分优先级最高。建议：先做换元积分和分部积分这两类计算题，各 20 道练到手熟；然后用洛必达处理 0/0 型极限。每道错题必须盖住答案重做一遍。';
      } else {
        s += '\n建议每天固定 20 分钟专项，错的题单独记下来隔天重做。';
      }
      return s;
    },
    target: function () {
      const base = SC.lineOf(2026, 'gongli');
      const cur = parseInt($('aiTargetScore') ? $('aiTargetScore').value : '300', 10) || 300;
      const pub = Math.round(cur * 300 / 450);
      const maj = cur - pub;
      let s = '目标 ' + cur + ' 分的话：\n\n';
      s += '公共基础课要拿 ' + pub + ' 分（政治/英语/信息技术各约 ' + Math.round(pub / 3) + ' 分）\n';
      s += '高等数学要拿 ' + maj + ' 分（满分 150）\n';
      s += '理工类省控线 214，你超出 ' + (cur - base.score) + ' 分\n\n';
      if (cur < 240) s += '这个目标偏低，200 多分能上部分民办院校，但公办院校的计算机类专业普遍在 300 分以上。';
      else if (cur < 300) s += '300 分左右能稳进多数公办院校的计算机类专业，是比较务实的目标。';
      else if (cur < 350) s += '350 分可以冲独立学院和部分公办本科（如江西师科计算机 357 分）。';
      else s += '350 分以上是公办头部区间：南航联培计算机 408、江西财经软件工程 389。难度不小但值得冲。';
      return s;
    },
    plan: function () {
      const p = S.profile();
      const left = S.daysLeft() || 100;
      const weeks = Math.max(1, Math.round(left / 7));
      let s = '按还剩 ' + left + ' 天（约 ' + weeks + ' 周）排：\n\n';
      s += '第 1 阶段（' + Math.round(weeks * 0.45) + ' 周）打地基：高数按考纲六大模块过一遍，基础全程班每天 1 集；英语单词带背每天 1 集，语法隔天 1 集。\n';
      s += '第 2 阶段（' + Math.round(weeks * 0.35) + ' 周）强化：高数主线 + 750 题上册；英语做真题阅读，跟阅读精讲；信息技术开始做操作题。\n';
      s += '第 3 阶段（' + Math.max(1, Math.round(weeks * 0.2)) + ' 周）冲刺：高数只刷真题和必做题；英语过技巧课背模板；政治集中背时政。\n\n';
      s += '每天 ' + p.dailyMinutes + ' 分钟的分配：高数 ' + Math.round(p.dailyMinutes * 0.35) + ' 分钟、英语 ' + Math.round(p.dailyMinutes * 0.25) + ' 分钟、信息技术 ' + Math.round(p.dailyMinutes * 0.2) + ' 分钟、政治 ' + Math.round(p.dailyMinutes * 0.15) + ' 分钟、错题 10 分钟。\n\n';
      s += '别排满，排满必然完不成。每天完成率稳定在 80% 以上，比偶尔学 12 小时有用得多。';
      return s;
    },
    exam: function () {
      return '江西专升本 2022 年起实行 9 大类全省统一命题，总分 450 分。\n\n' +
        '公共基础课 300 分（150 分钟）：政治 + 英语 + 信息技术三门合卷，每门约 100 分。政治考马原、毛概与新时代思想、思修法治、时政；英语考词汇语法、阅读、完形、翻译、应用文写作；信息技术考计算机基础、Windows、WPS 办公软件、网络、多媒体、信息安全、新一代信息技术。\n\n' +
        '专业基础及技能知识课 150 分（120 分钟）：你属理工类，考的是《高等数学及其应用》。\n\n' +
        '注意：不是 C 语言、不是数据结构——那是本科专业的专业课，统考不考。\n\n' +
        '同分排序是总成绩 → 高数 → 政治 → 英语 → 信息技术，所以高数既是必得分也是同分时的第一优先项。\n\n' +
        '理工类省控线：2026 年 214、2025 年 223、2024 年 212、2023 年 235、2022 年 195。历年政策以江西省教育考试院当年公告为准。';
    }
  };

  /* ==================== 设置面板 ==================== */

  /* 模型成本对照表：让选模型有依据 */
  function modelCostPanel(prefix) {
    if (!modelList.length) return '';
    const cur = (prefix === 'ai' ? (api.model || '') : (byokCfg ? (byokCfg.model || '') : '')).toLowerCase();
    const rows = modelList.map(function (m) {
      const id = m.id.toLowerCase();
      const isCur = cur.indexOf(id.split('-').slice(0, 2).join('-')) >= 0 || cur.indexOf(m.id.toLowerCase()) >= 0;
      const best = m.perCall === Math.min.apply(null, modelList.map(function (x) { return x.perCall; }));
      const priceTxt = m.hasPeak
        ? m.perCall + '<span>分/次 · 续轮 ' + m.perCallNext + ' · 高峰 ' + m.perCallPeak + '</span>'
        : m.perCall + '<span>分/次 · 续轮 ' + m.perCallNext + '</span>';
      return '<div class="mc-row' + (isCur ? ' cur' : '') + '">' +
        '<div class="mc-l"><b>' + esc(m.name) + '</b>' +
        (best ? '<span class="mc-badge">最省</span>' : '') +
        '<span class="mc-tier">' + esc(m.tier) + '</span></div>' +
        '<div class="mc-r">' + priceTxt + '</div>' +
        '<div class="mc-note">' + esc(m.note) + '</div>' +
        '</div>';
    }).join('');
    return '<div class="mc-panel">' +
      '<div class="mc-title">单次问答成本对照 <span>按输入 1800 + 输出 400 token 估算，含缓存命中</span></div>' +
      rows +
      '<div class="mc-foot">单价来自火山方舟官方价格页。实际消耗以返回的 usage 字段为准。' +
      '免费额度：每个模型赠 50 万 token，安心体验模式下用完自动暂停、不扣费。</div>' +
      '</div>';
  }

  function settingsHTML() {
    const d = api.provider === 'doubao';
    const B = window.BYOK;
    const byokCfg = B ? B.get() : null;
    const byokOn = !!(byokCfg && byokCfg.enabled);

    /* 模型参数表单（公共额度与自带密钥两套，共用同一组字段名） */
    function modelFields(prefix) {
      const curBase = prefix === 'ai' ? (api.customBaseUrl || '') : (byokCfg ? (byokCfg.baseUrl || '') : '');
      const isResp = /\/responses\/?$/.test(curBase.trim());
      const baseUrlField = '<div class="field" style="margin-top:12px"><label>自定义端点（一般留空）</label>' +
        '<input id="' + prefix + 'BaseUrl" type="text" placeholder="留空即可 —— 自动使用官方地址" value="' + esc(curBase) + '">' +
        (isResp
          ? '<div class="hint" style="color:var(--warn)">你填的是 <b>Responses API</b> 地址（.../api/v3/responses），' +
            '本程序已支持该协议，可以直接用。<br>不过<b>建议留空</b> —— 留空时自动走更通用的 Chat Completions 地址。</div>'
          : '<div class="hint">留空则自动使用官方地址（豆包 <code>/api/v3/chat/completions</code>）。' +
            '只有用本地模型（http://127.0.0.1:11434/v1）或代理网关时才需要填。</div>') +
        '</div>';
      return (d
        ? '<div class="field"><label>API Key（必填）</label><input id="' + prefix + 'Key" type="password" placeholder="ark- 开头的火山引擎 Key" value="' + esc(prefix === 'ai' ? (api._doubaoKey || '') : (byokCfg ? byokCfg.key : '')) + '"></div>' +
          '<div class="field" style="margin-top:12px"><label>模型 ID</label>' +
          '<input id="' + prefix + 'Model" type="text" placeholder="如 deepseek-v4-1-flash-261017" value="' + esc(prefix === 'ai' ? (api.model || '') : (byokCfg ? (byokCfg.model || '') : '')) + '" list="' + prefix + 'ModelList">' +
          (modelList.length ? '<datalist id="' + prefix + 'ModelList">' + modelList.map(function (m) {
            return '<option value="' + esc(m.id) + '">' + esc(m.name + ' · ' + m.perCall + ' 分/次') + '</option>';
          }).join('') + '</datalist>' : '') +
          '<div class="hint">预置模型直接用 Model ID 调用，<b>不需要创建接入点</b>。从「模型广场」页复制。' +
          '<br><b>提示</b>：方舟同时托管了豆包和 DeepSeek 系列模型，一个 Key 都能用 —— ' +
          '豆包如 doubao-seed-2-1-pro-260628，DeepSeek 如 deepseek-v4-pro-ga-260813（以控制台实际显示为准）。</div></div>' +
          modelCostPanel(prefix) +
          '<div class="field" style="margin-top:12px"><label>推理接入点 Endpoint ID（可选）</label><input id="' + prefix + 'Endpoint" type="text" placeholder="如 ep-20241234xxxx（二选一）" value="' + esc(prefix === 'ai' ? (api.doubaoEndpoint || '') : (byokCfg ? (byokCfg.doubaoEndpoint || '') : '')) + '">' +
          '<div class="hint">只有创建了「自定义推理接入点」才需要填，留空即可。</div></div>' + baseUrlField
        : '<div class="field"><label>API Key（必填）</label><input id="' + prefix + 'Key" type="password" placeholder="sk-..." value="' + esc(prefix === 'ai' ? (api._deepseekKey || '') : (byokCfg ? byokCfg.key : '')) + '"></div>' +
          '<div class="field" style="margin-top:12px"><label>模型名（可留空）</label><input id="' + prefix + 'Model" type="text" placeholder="deepseek-chat" value="' + esc(prefix === 'ai' ? (api.model || '') : (byokCfg ? (byokCfg.model || '') : '')) + '"></div>' + baseUrlField);
    }

    let html = '<div class="ai-settings">';

    /* ---- 密钥来源 ---- */
    html += '<div class="ai-set-block">' +
      '<div class="ai-set-label">密钥来源</div>' +
      '<div class="seg" style="margin-bottom:10px">' +
      '<button class="' + (!byokOn ? 'active' : '') + '" data-action="ai-keymode" data-v="shared">用站点公共额度</button>' +
      '<button class="' + (byokOn ? 'active' : '') + '" data-action="ai-keymode" data-v="byok">自带密钥（免费）</button>' +
      '</div>' +
      (byokOn
        ? '<div class="ai-help">已启用自带密钥：<b>你的密钥只存在这台电脑的浏览器里</b>，请求直连模型厂商，不经过本站服务器。' +
          '站长不花钱，你的密钥也不会被任何人看到。<br>当前：' + esc(byokCfg.provider === 'doubao' ? '豆包' : 'DeepSeek') +
          ' · 模型 ' + esc(byokCfg.model || byokCfg.doubaoEndpoint || '默认') + '</div>' +
          '<div class="btn-row" style="margin-top:10px"><button class="btn btn-sm" data-action="ai-keymode" data-v="byok-edit">更换密钥</button>' +
          '<button class="btn btn-sm" data-action="ai-byok-clear">删除本地密钥</button></div>'
        : '<div class="ai-help">当前使用站点公共额度（由站长提供，有次数限制）。<br>' +
          '想完全免费且不限次数？切到「自带密钥」—— 用你自己的方舟/DeepSeek Key，密钥只存在你本机浏览器，' +
          '请求直连厂商，站长不花钱、服务器不存储任何密钥。</div>') +
      '</div>';

    if (byokOn) {
      /* ---- 自带密钥表单 ---- */
      html += '<div class="ai-set-block">' +
        '<div class="ai-set-label">我的密钥（保存在本机浏览器）</div>' +
        '<div class="seg" style="margin-bottom:12px">' +
        '<button class="' + (byokCfg.provider === 'doubao' ? 'active' : '') + '" data-action="ai-byok-provider" data-v="doubao">豆包</button>' +
        '<button class="' + (byokCfg.provider !== 'doubao' ? 'active' : '') + '" data-action="ai-byok-provider" data-v="deepseek">DeepSeek</button>' +
        '</div>' +
        modelFields('byok') +
        '<div class="btn-row" style="margin-top:16px">' +
        '<button class="btn btn-primary" data-action="ai-byok-save">保存到本机</button>' +
        '<button class="btn" data-action="ai-byok-test">测试连接</button>' +
        '</div>' +
        '<div class="ai-test-result" id="aiByokTestResult"></div>' +
        '</div>';

      if (byokCfg.provider === 'doubao') {
        html += '<div class="ai-set-block">' +
          '<div class="ai-set-label">豆包接入四步</div>' +
          '<div class="ai-steps">' +
          '<div class="ai-step"><span class="ai-step-n">1</span><div><b>注册并实名认证</b><br>' +
          '<a href="https://www.volcengine.com/product/ark" target="_blank" rel="noopener">火山引擎官网</a> 注册账号并完成实名认证</div></div>' +
          '<div class="ai-step"><span class="ai-step-n">2</span><div><b>开启安心体验模式，再开通模型</b><br>' +
          '进入 <a href="https://console.volcengine.com/ark/region:cn-beijing/ark" target="_blank" rel="noopener">方舟控制台 → 开通管理</a>，' +
          '<b>先把「安心体验模式」打开</b>再开通模型。每个模型赠 50 万 token，用完自动暂停、不会扣费。' +
          '<span style="color:var(--warn)">这个开关一旦手动关闭就永远无法再开启。</span></div></div>' +
          '<div class="ai-step"><span class="ai-step-n">3</span><div><b>创建 API Key</b><br>' +
          '左侧「API Key 管理」→ 创建 → 复制</div></div>' +
          '<div class="ai-step"><span class="ai-step-n">4</span><div><b>复制模型 ID</b><br>' +
          '「模型广场」复制 Model ID，填到上面的「模型 ID」框</div></div>' +
          '</div></div>';
      }
    } else if (isAdmin) {
      /* ---- 管理员：可编辑站点公共额度配置 ---- */
      html += '<div class="ai-set-block">' +
        '<div class="ai-set-label">站点公共额度配置（管理员）</div>' +
        '<div class="seg" style="margin-bottom:12px">' +
        '<button class="' + (!d ? 'active' : '') + '" data-action="ai-provider" data-v="deepseek">DeepSeek</button>' +
        '<button class="' + (d ? 'active' : '') + '" data-action="ai-provider" data-v="doubao">豆包（火山方舟）</button>' +
        '</div>' +
        modelFields('ai') +
        '<div class="btn-row" style="margin-top:16px">' +
        '<button class="btn btn-primary" data-action="ai-save-config">保存配置</button>' +
        '<button class="btn" data-action="ai-test">测试连接</button>' +
        '</div>' +
        '<div class="ai-test-result" id="aiTestResult"></div>' +
        '</div>';
    } else {
      /* ---- 普通访客：只读信息，不能改站点配置 ---- */
      html += '<div class="ai-set-block">' +
        '<div class="ai-set-label">站点公共额度</div>' +
        '<div class="ai-help">' +
        (api.configured
          ? '已由站长配置好，<b>直接开始提问即可</b>。'
          : '站长还没有配置模型，可以先用「自带密钥」模式。') +
        (api.sharedEnabled
          ? '<br>限额：每人每天 ' + (api.sharedDailyLimit || 0) + ' 次、每月 ' + (api.sharedMonthlyLimit || 0) + ' 次。'
          : '') +
        '<br>想不受限？切到「自带密钥」，用你自己的方舟 Key，请求直连厂商，站长不花钱、密钥也不上传。' +
        '</div>' +
        '</div>';
    }

    /* ---- 管理员令牌 ---- */
    html += '<div class="ai-set-block">' +
      '<div class="ai-set-label">' + (isAdmin ? '管理员令牌（已验证）' : '管理员令牌（可选）') + '</div>' +
      '<div style="display:flex;gap:8px">' +
      '<input id="aiAdminToken" type="password" placeholder="粘贴管理员令牌以管理站点配置" value="' + esc(getAdminToken()) + '" style="flex:1">' +
      '<button class="btn btn-sm" data-action="ai-admin-check">' + (isAdmin ? '已解锁' : '验证') + '</button>' +
      '</div>' +
      '<div class="hint">公网部署时，只有站长能修改模型密钥与配额。令牌在服务启动日志和 data/config.json 的 adminToken 字段里。</div>' +
      '<div class="ai-test-result" id="aiAdminResult"></div>' +
      '</div>';

    /* ---- 长期记忆 ---- */
    html += '<div class="ai-set-block">' +
      '<div class="ai-set-label">长期记忆</div>' +
      '<label class="ai-switch"><input type="checkbox" id="aiAutoMemory"' + (api.autoMemory !== false ? ' checked' : '') + '><span>自动从对话中提取并记住关键信息</span></label>' +
      '<div class="ai-help">开启后，每轮对话结束会调用一次模型，从对话中抽出关于你的进度、弱点、目标、偏好等事实并长期保存，下次对话自动带上。</div>' +
      '<div class="btn-row" style="margin-top:12px"><button class="btn btn-sm" data-action="ai-open-facts">查看记忆库（' + facts.length + ' 条）</button></div>' +
      '</div>';

    /* ---- 配额信息 ---- */
    if (api.sharedEnabled) {
      html += '<div class="ai-set-block">' +
        '<div class="ai-set-label">公共额度使用情况</div>' +
        '<div class="ai-help" id="aiQuotaInfo">今日已用 ' + (quota.dayCount || 0) + ' / ' + (api.sharedDailyLimit || 0) +
        ' 次，本月 ' + (quota.monCount || 0) + ' / ' + (api.sharedMonthlyLimit || 0) + ' 次。' +
        '（按浏览器识别，换浏览器会重新计数）</div>' +
        '</div>';
    }

    /* ---- 站长专用：公共额度开关（折叠，单人使用时不占地方） ---- */
    if (isAdmin) html += '<details class="ai-details">' +
      '<summary class="ai-set-label">站点公共额度（站长设置 · 折叠）</summary>' +
      '<div style="padding-top:12px">' +
      '<label class="ai-switch"><input type="checkbox" id="aiSharedEnabled"' + (api.sharedEnabled ? ' checked' : '') + '><span>开启公共额度（用服务器上的 Key 为访客提供 AI）</span></label>' +
      '<div class="hint">开启后，所有访问者都能用 AI，按下方限额计数。限额只按浏览器标识统计，清缓存或换浏览器会重置。</div>' +
      '<div style="display:flex;gap:10px;margin-top:12px">' +
      '<div class="field" style="flex:1;margin:0"><label>每日次数/人</label><input id="aiDailyLimit" type="number" min="0" value="' + (api.sharedDailyLimit || 0) + '"></div>' +
      '<div class="field" style="flex:1;margin:0"><label>每月次数/人</label><input id="aiMonthlyLimit" type="number" min="0" value="' + (api.sharedMonthlyLimit || 0) + '"></div>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:12px"><button class="btn btn-sm" data-action="ai-save-quota">保存配额设置</button></div>' +
      '</div></details>';

    html += '<div class="ai-set-block">' +
      '<div class="ai-set-label">数据存储</div>' +
      '<div class="ai-help">公共额度模式下，API Key、对话记录和记忆都保存在<b>服务器</b>上（该服务器的管理员可见）。' +
      '自带密钥模式下，密钥只存在你的浏览器，服务器看不到；对话与记忆仍在服务器。</div>' +
      '</div>';

    html += '</div>';
    return html;
  }

  function factsHTML() {
    if (!facts.length) {
      return '<div class="ai-empty">还没有记住任何事。<br>和随安风铃聊几句，它会自动记下你的进度、弱点和目标。</div>';
    }
    const KIND = { progress: '进度', weakness: '弱点', goal: '目标', preference: '偏好', constraint: '约束', fact: '事实' };
    return '<div class="ai-fact-list">' + facts.map(function (f) {
      return '<div class="ai-fact">' +
        '<div class="ai-fact-kind">' + esc(KIND[f.kind] || '事实') + ' · 重要度 ' + (f.importance || 3) + (f.source === 'auto' ? ' · 自动' : '') + '</div>' +
        '<div class="ai-fact-text">' + esc(f.content) + '</div>' +
        '<button class="ai-fact-del" data-action="ai-del-fact" data-id="' + esc(f.id) + '" title="删除">✕</button>' +
        '</div>';
    }).join('') + '</div>' +
      '<div class="field" style="margin-top:14px"><label>手动添加一条记忆</label>' +
      '<div style="display:flex;gap:8px"><input id="aiFactInput" type="text" placeholder="例如：晚上学效率高，数学计算题错得多" style="flex:1">' +
      '<button class="btn btn-primary btn-sm" data-action="ai-add-fact">添加</button></div></div>';
  }

  /* ==================== 面板控制 ==================== */

  function open() {
    panelOpen = true;
    $('aiPanel').classList.add('open');
    $('aiFab').classList.add('hidden');
    render();
    setTimeout(function () { const i = $('aiInput'); if (i) i.focus(); }, 120);
  }

  function close() {
    panelOpen = false;
    $('aiPanel').classList.remove('open');
    $('aiFab').classList.remove('hidden');
  }

  function openSettings() {
    $('aiModalTitle').textContent = '随安风铃 · 设置';
    $('aiModalBody').innerHTML = settingsHTML();
    $('aiModalRoot').hidden = false;
  }

  function openFacts() {
    $('aiModalTitle').textContent = '随安风铃 · 记忆库';
    $('aiModalBody').innerHTML = factsHTML();
    $('aiModalRoot').hidden = false;
  }

  /* ==================== 事件 ==================== */

  async function onAction(action, el) {
    const v = el.dataset.v;
    const id = el.dataset.id;

    try {
      await dispatch(action, el, v, id);
    } catch (e) {
      // 任何异常都要落到界面上，绝不能让按钮永久停在"测试中…"
      const raw = (e && e.message) ? e.message : String(e);
      const msg = /Failed to fetch|NetworkError|Load failed/i.test(raw)
        ? '连不上本地服务。请确认「启动随安风铃.bat」那个黑窗口还开着，然后再试。'
        : ('操作失败：' + raw);
      const box = $('aiTestResult');
      if (box) {
        box.textContent = msg;
        box.className = 'ai-test-result err';
      }
      toast(msg);
    }
  }

  async function dispatch(action, el, v, id) {
    switch (action) {
      case 'ai-open':
        open();
        break;
      case 'ai-recheck':
        await loadConfig();
        await loadFacts();
        render();
        renderBanner();
        toast(backendUp ? '服务已连接，随安风铃可以用了' : '仍未找到服务，请双击桌面上的「启动随风学.bat」');
        break;
      case 'ai-banner-close':
        bannerDismissed = true;
        renderBanner();
        break;
      case 'ai-close':
        close();
        break;
      case 'ai-settings':
        openSettings();
        break;
      case 'ai-quick': {
        const kind = String(v).split(':')[1];
        const local = QUICK[kind] ? QUICK[kind]() : '';
        if (!local) break;
        // 本地清单立即以「助手消息」呈现（零延迟、可直接照做）
        messages.push({ role: 'assistant', content: local });
        render();
        // 模型可用时，让它基于学习档案再做一层判断
        if (isConfigured()) {
          const follow = FOLLOW_UP[kind] || '基于上面的内容，结合我的错题和正确率，再补充一句最该注意的点。';
          setTimeout(function () { askModel(follow, { appendAssistant: true }); }, 260);
        }
        break;
      }
      case 'ai-send': {
        const inp = $('aiInput');
        send(inp.value);
        break;
      }
      case 'ai-clear': {
        messages = [];
        render();
        break;
      }
      case 'ai-provider': {
        api.provider = v;
        const pf = loadPref();
        pf.provider = v;
        savePref(pf);
        openSettings();
        break;
      }
      /* ---- 密钥来源切换 ---- */
      case 'ai-keymode': {
        if (v === 'byok-edit') {
          const cfg = window.BYOK.get() || {};
          cfg.enabled = true;
          window.BYOK.save(cfg);
          openSettings();
          break;
        }
        if (v === 'byok') {
          const cfg = window.BYOK.get() || { provider: api.provider, enabled: true, autoMemory: true };
          cfg.enabled = true;
          cfg.provider = cfg.provider || api.provider;
          window.BYOK.save(cfg);
        } else {
          const cfg = window.BYOK.get();
          if (cfg) { cfg.enabled = false; window.BYOK.save(cfg); }
        }
        openSettings();
        break;
      }
      case 'ai-byok-provider': {
        const cfg = window.BYOK.get() || { enabled: true, autoMemory: true };
        cfg.provider = v;
        window.BYOK.save(cfg);
        openSettings();
        break;
      }
      case 'ai-byok-save': {
        const key = $('byokKey') ? $('byokKey').value.trim() : '';
        if (!key) throw new Error('请填写 API Key');
        const cfg = window.BYOK.get() || { provider: api.provider, enabled: true, autoMemory: true };
        cfg.key = key;
        cfg.provider = api.provider;
        cfg.model = $('byokModel') ? $('byokModel').value.trim() : '';
        cfg.doubaoEndpoint = $('byokEndpoint') ? $('byokEndpoint').value.trim() : '';
        cfg.autoMemory = $('aiAutoMemory') ? $('aiAutoMemory').checked : true;
        cfg.enabled = true;
        cfg.baseUrl = $('byokBaseUrl') ? $('byokBaseUrl').value.trim() : '';
        window.BYOK.save(cfg);
        openSettings();
        renderHeader();
        toast('密钥已保存在本机浏览器');
        break;
      }
      case 'ai-byok-test': {
        const r = $('aiByokTestResult');
        r.textContent = '测试中…（最多等待 30 秒）';
        r.className = 'ai-test-result';
        const cfg = window.BYOK.get() || {};
        const key = $('byokKey') ? $('byokKey').value.trim() : (cfg.key || '');
        if (!key) throw new Error('请先填写 API Key');
        const probe = Object.assign({}, cfg, { key: key });
        const out = await window.BYOK.test(probe);
        if (out.ok) {
          r.textContent = '连接成功 · 模型 ' + (out.model || '') + ' · 回复「' + (out.reply || 'ok') + '」';
          r.className = 'ai-test-result ok';
        } else {
          r.textContent = '连接失败：' + out.error;
          r.className = 'ai-test-result err';
        }
        break;
      }
      case 'ai-admin-check': {
        const tok = $('aiAdminToken') ? $('aiAdminToken').value.trim() : '';
        const r = $('aiAdminResult');
        r.textContent = '验证中…';
        r.className = 'ai-test-result';
        if (!tok) { r.textContent = '请先粘贴管理员令牌'; r.className = 'ai-test-result err'; break; }
        const out = await callApi('/api/admin/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Token': tok },
          body: JSON.stringify({ adminToken: tok })
        });
        if (out.ok) {
          setAdminToken(tok);
          isAdmin = true;
          r.textContent = '验证通过，已解锁站点配置管理。';
          r.className = 'ai-test-result ok';
          openSettings();
          toast('管理员已解锁');
        } else {
          setAdminToken('');
          isAdmin = false;
          r.textContent = '令牌不正确。';
          r.className = 'ai-test-result err';
          openSettings();
        }
        break;
      }
      case 'ai-byok-clear': {
        window.BYOK.clear();
        openSettings();
        renderHeader();
        toast('本地密钥已删除');
        break;
      }
      case 'ai-save-quota': {
        if (!backendUp) throw new Error('本地后端未运行，无法保存');
        const sharedEnabled = $('aiSharedEnabled') ? $('aiSharedEnabled').checked : false;
        const daily = $('aiDailyLimit') ? parseInt($('aiDailyLimit').value, 10) || 0 : 0;
        const monthly = $('aiMonthlyLimit') ? parseInt($('aiMonthlyLimit').value, 10) || 0 : 0;
        await withTimeout(callApi('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sharedEnabled: sharedEnabled, sharedDailyLimit: daily, sharedMonthlyLimit: monthly, adminToken: getAdminToken() })
        }), 10000, '保存超时');
        await loadConfig();
        openSettings();
        renderHeader();
        toast(sharedEnabled ? ('公共额度已开启：' + daily + ' 次/天，' + monthly + ' 次/月') : '公共额度已关闭');
        break;
      }
      case 'ai-save-config': {
        const key = $('aiKey') ? $('aiKey').value.trim() : '';
        const endpoint = $('aiEndpoint') ? $('aiEndpoint').value.trim() : '';
        const model = $('aiModel') ? $('aiModel').value.trim() : '';
        const baseUrl = $('aiBaseUrl') ? $('aiBaseUrl').value.trim() : '';
        const auto = $('aiAutoMemory') ? $('aiAutoMemory').checked : true;
        const payload = { provider: api.provider, model: model, autoMemory: auto, customBaseUrl: baseUrl, adminToken: getAdminToken() };
        if (api.provider === 'doubao') payload.doubaoKey = key, payload.doubaoEndpoint = endpoint;
        else payload.deepseekKey = key;
        if (!backendUp) {
          const r = $('aiTestResult');
          r.textContent = '本地后端未运行，配置无法保存。请先双击「启动随安风铃.bat」启动服务（那个窗口要一直开着），再回来点保存。';
          r.className = 'ai-test-result err';
          break;
        }
        await withTimeout(callApi('/api/config', { method: 'POST', body: JSON.stringify(payload) }), 10000, '保存超时');
        await loadConfig();
        // 保存明文以便下次编辑
        if (api.provider === 'doubao') api._doubaoKey = key; else api._deepseekKey = key;
        // 记住模型偏好，后端不可用时也不丢
        const pf = loadPref();
        pf.provider = api.provider;
        pf.model = model;
        pf.autoMemory = auto;
        savePref(pf);
        $('aiModalRoot').hidden = true;
        renderHeader();
        toast('配置已保存');
        break;
      }
      case 'ai-test': {
        const r = $('aiTestResult');
        r.textContent = '测试中…（最多等待 45 秒）';
        r.className = 'ai-test-result';
        const key = $('aiKey') ? $('aiKey').value.trim() : '';
        const endpoint = $('aiEndpoint') ? $('aiEndpoint').value.trim() : '';
        const model = $('aiModel') ? $('aiModel').value.trim() : '';
        const baseUrl = $('aiBaseUrl') ? $('aiBaseUrl').value.trim() : '';
        const probe = { provider: api.provider, model: model, customBaseUrl: baseUrl };
        if (api.provider === 'doubao') { probe.doubaoKey = key; probe.doubaoEndpoint = endpoint; }
        else probe.deepseekKey = key;

        if (!backendUp) {
          r.textContent = '本地后端未运行，测试无法发出。请先双击「启动随安风铃.bat」启动服务，再回来点测试连接。';
          r.className = 'ai-test-result err';
          break;
        }

        // 带超时的请求，避免任何情况下永久卡住
        const out = await withTimeout(callApi('/api/test', { method: 'POST', body: JSON.stringify(probe) }), 45000,
          '请求超时，可能是网络不通或上游响应慢');
        if (out.ok) {
          r.textContent = '连接成功 · 模型 ' + (out.model || '') + ' · 回复「' + (out.reply || 'ok') + '」';
          r.className = 'ai-test-result ok';
        } else {
          r.textContent = '连接失败：' + out.error;
          r.className = 'ai-test-result err';
        }
        break;
      }
      case 'ai-open-facts':
        openFacts();
        break;
      case 'ai-del-fact': {
        await callApi('/api/facts/' + id, { method: 'DELETE' });
        await loadFacts();
        $('aiModalBody').innerHTML = factsHTML();
        toast('已删除');
        break;
      }
      case 'ai-add-fact': {
        const inp = $('aiFactInput');
        const content = inp ? inp.value.trim() : '';
        if (!content) return;
        await callApi('/api/facts', { method: 'POST', body: JSON.stringify({ content: content, kind: 'fact', importance: 3, source: 'manual' }) });
        await loadFacts();
        $('aiModalBody').innerHTML = factsHTML();
        toast('已记住');
        break;
      }
      default:
        break;
    }
  }

  /* ---------- AI 出题：按知识点现场生成选择题 ---------- */
  const QUIZ_SYS = '你是江西省普通高校专升本考试的命题老师，出题严格贴合考纲与真题难度。只输出 JSON，不要任何多余文字。';

  function quizPrompt(subjectName, chapterName, point) {
    return [
      '请出一道【' + subjectName + '】的单项选择题，所属章节：' + chapterName,
      point ? ('本章考点：' + point) : '',
      '要求：题干准确、无歧义，四个选项长度接近且只有一个正确答案。',
      '严格输出如下 JSON（answer 为正确选项下标，从 0 开始）：',
      '{"stem":"题干","options":["选项A","选项B","选项C","选项D"],"answer":0,"explain":"解析，说明为什么选它、为什么不选其他"}'
    ].filter(Boolean).join('\n');
  }

  function parseQuizJSON(text) {
    const m = String(text || '').match(/\{[\s\S]*\}/);
    if (!m) return null;
    let obj;
    try { obj = JSON.parse(m[0]); } catch (e) { return null; }
    const options = Array.isArray(obj.options) ? obj.options.map(function (o) { return String(o); }) : [];
    if (!obj.stem || options.length < 2) return null;
    let ans = parseInt(obj.answer, 10);
    if (isNaN(ans) || ans < 0 || ans >= options.length) ans = 0;
    return { stem: String(obj.stem), options: options, answer: ans, explain: String(obj.explain || '') };
  }

  async function generateQuestion(subjectId, chapterId) {
    const subj = D.SUBJECTS.find(function (s) { return s.id === subjectId; });
    const chap = (D.CHAPTERS[subjectId] || []).find(function (c) { return c.id === chapterId; });
    const subjectName = subj ? subj.name : '';
    const chapterName = chap ? chap.name : (chapterId || '');
    const point = chap ? (chap.point || '') : '';
    const prompt = quizPrompt(subjectName, chapterName, point);

    let text = '';
    if (byokActive()) {
      const cfg = window.BYOK.get();
      text = await window.BYOK.chat(cfg, QUIZ_SYS, prompt, null);
    } else {
      const resp = await fetch(API_BASE + '/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId() },
        body: JSON.stringify({
          subject: subjectId, chapter: chapterId,
          subjectName: subjectName, chapterName: chapterName, point: point,
          clientId: clientId()
        })
      });
      const data = await resp.json().catch(function () { return {}; });
      if (!resp.ok) throw new Error(data.error || ('HTTP ' + resp.status));
      const q = data.question || {};
      return {
        id: q.id || ('ai-' + Date.now()),
        subject: subjectId, chapter: chapterId,
        stem: q.stem, options: q.options, answer: q.answer, explain: q.explain, ai: true
      };
    }
    const parsed = parseQuizJSON(text);
    if (!parsed) throw new Error('模型没有返回可解析的题目');
    return {
      id: 'ai-' + Date.now(),
      subject: subjectId, chapter: chapterId,
      stem: parsed.stem, options: parsed.options, answer: parsed.answer, explain: parsed.explain, ai: true
    };
  }

  function toast(msg) {
    if (window.Views && window.Views.toast) window.Views.toast(msg);
  }

  /* ==================== 悬浮窗拖动 ==================== */
  // v3：位置记录键（换版作废旧坐标，所有人先回到默认位再自行拖动）
  const POS_KEY = 'sx_ai_panel_pos_v3';
  const FAB_KEY = 'sx_ai_fab_pos_v3';

  function loadPos(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function savePos(key, pos) {
    try {
      if (pos) localStorage.setItem(key, JSON.stringify(pos));
      else localStorage.removeItem(key);
    } catch (e) { /* 隐私模式忽略 */ }
  }
  function applyPos(el, pos) {
    el.style.left = pos.left + 'px';
    el.style.top = pos.top + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
  }
  function clampPos(el, left, top) {
    const w = el.offsetWidth || 120, h = el.offsetHeight || 44;
    const vw = window.innerWidth, vh = window.innerHeight;
    const minX = Math.min(90, w), minY = Math.min(60, h);
    left = Math.max(minX - w, Math.min(left, vw - minX));
    top = Math.max(0, Math.min(top, vh - 44));
    return { left: Math.round(left), top: Math.round(top) };
  }

  /* el：目标窗口；handle：拖动把手；key：位置存储键 */
  function makeDraggable(el, handle, key, opts) {
    opts = opts || {};
    if (!el || !handle) return;
    const saved = loadPos(key);
    if (saved && typeof saved.left === 'number') applyPos(el, saved);

    let dragging = false, moved = false;
    let sx = 0, sy = 0, sl = 0, st = 0;

    handle.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (opts.ignore && e.target.closest(opts.ignore)) return;
      const r = el.getBoundingClientRect();
      dragging = true; moved = false;
      sx = e.clientX; sy = e.clientY; sl = r.left; st = r.top;
      el.classList.add('dragging');
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      e.preventDefault();
    });

    handle.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      moved = true;
      applyPos(el, clampPos(el, sl + dx, st + dy));
    });

    function end(e) {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('dragging');
      try { handle.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
      if (moved) {
        const r = el.getBoundingClientRect();
        savePos(key, { left: Math.round(r.left), top: Math.round(r.top) });
        if (opts.onMoved) opts.onMoved();
      }
    }
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);

    // 双击复位到默认位置
    handle.addEventListener('dblclick', function (e) {
      if (opts.ignore && e.target.closest(opts.ignore)) return;
      el.style.left = ''; el.style.top = ''; el.style.right = ''; el.style.bottom = '';
      savePos(key, null);
      e.preventDefault();
    });

    // 窗口尺寸变化时把窗口收回可视范围
    window.addEventListener('resize', function () {
      if (!el.style.left) return;
      const r = el.getBoundingClientRect();
      const p = clampPos(el, r.left, r.top);
      applyPos(el, p);
      savePos(key, p);
    });
  }

  function init() {
    loadConfig().then(function () {
      loadFacts().then(render);
      renderHeader();
      // 后端稍后才起来时，定期重试连接（最多 6 次，每次 3 秒）
      if (!backendUp) retryConnect(6);
    });

    const fab = $('aiFab');
    if (fab) {
      fab.addEventListener('click', function () {
        if (fab._dragMoved) { fab._dragMoved = false; return; } // 刚拖过不算点击
        open();
      });
      makeDraggable(fab, fab, FAB_KEY, {
        onMoved: function () { fab._dragMoved = true; }
      });
    }

    // AI 面板：按住标题栏拖动，挪开挡住的内容；双击标题栏复位
    const panel = $('aiPanel');
    const head = $('aiPanelHead');
    if (panel && head) {
      makeDraggable(panel, head, POS_KEY, { ignore: '.ai-head-actions' });
    }

    const input = $('aiInput');
    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          send(input.value);
        }
      });
    }
  }

  /* 后端未启动时自动重试连接，连上后立刻可用 */
  function retryConnect(times) {
    if (times <= 0 || backendUp) return;
    setTimeout(function () {
      loadConfig().then(function () {
        if (backendUp) {
          loadFacts().then(render);
          renderHeader();
          toast('已连上本地服务，随安风铃可以用了');
          return;
        }
        retryConnect(times - 1);
      });
    }, 3000);
  }

  return {
    init: init,
    open: open,
    close: close,
    send: send,
    onAction: onAction,
    generateQuestion: generateQuestion,
    refreshFacts: loadFacts,
    buildSystemPrompt: buildSystemPrompt
  };
})();
