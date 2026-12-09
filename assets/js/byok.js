/* 自带密钥（BYOK）直连模式
 * 前提：火山方舟 API 支持任意来源 CORS（已实测回显 Origin）
 * 效果：用户的 Key 只存在他自己浏览器里，直连方舟，不经过本站服务器
 *       → 站长零成本、零存储、零泄露风险
 */
window.BYOK = (function () {
  const LS_KEY = 'gz_ai_byok_v1';

  const ARK = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  const DEEPSEEK = 'https://api.deepseek.com/chat/completions';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- 本地存取 ---------- */

  function get() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }

  function save(cfg) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(cfg));
      return true;
    } catch (e) { return false; }
  }

  function clear() {
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
  }

  /* 是否已配置好可直接使用的自带密钥 */
  function has() {
    const o = get();
    return !!(o && o.enabled && o.key && o.key.trim());
  }

  /* ---------- 目标地址 ---------- */

  function endpointOf(cfg) {
    // 自定义端点优先（可用于代理网关、本地模型、方舟 responses）
    const custom = (cfg.baseUrl || '').trim();
    if (custom) {
      let u = custom.replace(/\/+$/, '');
      if (!/^https?:\/\//.test(u)) u = 'http://' + u;
      if (/\/(responses|chat\/completions)$/.test(u)) return u;
      if (/\/v\d+$/.test(u)) return u + '/chat/completions';
      return u + '/v1/chat/completions';
    }
    if (cfg.provider === 'doubao') {
      const ep = (cfg.doubaoEndpoint || '').trim();
      if (/^https?:\/\//.test(ep)) return ep;
      return ARK;
    }
    return DEEPSEEK;
  }

  /* 方舟支持两种协议，按 URL 自动切换 */
  function isResponses(u) {
    return /\/responses\/?$/.test(String(u || '').trim());
  }

  function buildBody(cfg, system, userText, stream, maxTokens) {
    const model = modelOf(cfg);
    const url = endpointOf(cfg);
    if (isResponses(url)) {
      const input = [];
      if (system) input.push({ role: 'system', content: system });
      input.push({ role: 'user', content: userText });
      const b = { model: model, input: input, stream: !!stream };
      if (maxTokens) b.max_output_tokens = maxTokens;
      return b;
    }
    const msgs = system
      ? [{ role: 'system', content: system }, { role: 'user', content: userText }]
      : [{ role: 'user', content: userText }];
    const b = { model: model, messages: msgs, stream: !!stream };
    if (maxTokens) b.max_tokens = maxTokens;
    return b;
  }

  /* 从两种协议的 SSE 数据行里提取增量文本 */
  function extractDelta(obj) {
    if (!obj || typeof obj !== 'object') return '';
    if (typeof obj.delta === 'string' && obj.delta) return obj.delta;
    if (obj.type === 'response.output_text.delta' && typeof obj.delta === 'string') return obj.delta;
    const c = obj.choices && obj.choices[0];
    if (c) {
      if (c.delta && typeof c.delta.content === 'string') return c.delta.content;
      if (typeof c.text === 'string') return c.text;
    }
    return '';
  }

  function modelOf(cfg) {
    if (cfg.provider === 'doubao') {
      const ep = (cfg.doubaoEndpoint || '').trim();
      if (ep && !/^https?:\/\//.test(ep)) return ep;
      return (cfg.model || '').trim() || 'doubao-seed-1-6-250615';
    }
    return (cfg.model || '').trim() || 'deepseek-chat';
  }

  /* ---------- 连通性测试 ---------- */

  async function test(cfg) {
    const url = endpointOf(cfg);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
        body: JSON.stringify(buildBody(cfg, null, '回复"ok"两个字即可', false, 16)),
        signal: controller.signal
      });
      if (!resp.ok) {
        let d = '';
        try { d = (await resp.json()).error?.message || ''; } catch (e) { /* ignore */ }
        return { ok: false, error: 'HTTP ' + resp.status + ' ' + d };
      }
      const data = await resp.json();
      const txt = (data.choices?.[0]?.message?.content) || (data.output_text || '') ||
        (Array.isArray(data.output) && data.output.length
          ? (data.output[0].content || []).map(function (c) { return c.text || ''; }).join('')
          : '') || '';
      return { ok: true, model: data.model || modelOf(cfg), reply: String(txt).trim() };
    } catch (e) {
      return { ok: false, error: e.name === 'AbortError' ? '连接超时' : e.message };
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- 流式对话 ---------- */

  async function chat(cfg, system, userText, onDelta) {
    const url = endpointOf(cfg);
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
      body: JSON.stringify(buildBody(cfg, system, userText, true, 2048))
    });
    if (!resp.ok) {
      let d = '';
      try { d = (await resp.json()).error?.message || ''; } catch (e) { /* ignore */ }
      throw new Error('上游返回 ' + resp.status + '：' + String(d).slice(0, 300));
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buf = '', full = '';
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
          const o = JSON.parse(payload);
          const d = extractDelta(o);
          if (d) { full += d; if (onDelta) onDelta(d, full); }
        } catch (e) { /* 跳过坏行 */ }
      }
    }
    return full;
  }

  /* ---------- 记忆抽取（浏览器侧直接调） ---------- */

  const FACT_PROMPT = '从下面这段对话中，抽取关于「学习者本人」的、值得长期记住的事实。只输出 JSON 数组，不要其他文字。' +
    '只抽取：学习进度、薄弱点、目标、偏好、约束、自我认知。不要抽取通用知识、定义公式、一次性问题、AI 自己的建议。' +
    '格式：[{"content":"一句话事实","kind":"progress|weakness|goal|preference|constraint|fact","importance":1-5}]\n\n对话：\n';

  async function extract(cfg, transcript) {
    try {
      const url = endpointOf(cfg);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
        body: JSON.stringify(buildBody(cfg, '你是信息抽取器，只输出 JSON 数组。', FACT_PROMPT + String(transcript).slice(0, 4000), false, 800)),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!resp.ok) return [];
      const data = await resp.json();
      const text = (data.choices?.[0]?.message?.content) || (data.output_text || '') ||
        (Array.isArray(data.output) && data.output.length
          ? (data.output[0].content || []).map(function (c) { return c.text || ''; }).join('')
          : '') || '';
      const m = String(text).match(/\[[\s\S]*\]/);
      if (!m) return [];
      const arr = JSON.parse(m[0]);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  return { get, save, clear, has, test, chat, extract, endpointOf, modelOf, ARK };
})();
