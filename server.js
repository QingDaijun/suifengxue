/* 随安风铃 AI · 本地转接服务
 * 职责：静态文件托管 + 上游模型代理（DeepSeek / 豆包，OpenAI 兼容协议）+ 长期记忆存储
 * 零外部依赖，仅用 Node 内置模块
 */
const http = require('http');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const url = require('url');
const { spawn } = require('child_process');

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const MEMORY_FILE = path.join(DATA_DIR, 'memory.json');
const PORT = Number(process.env.PORT || 8899);
const HOST = process.env.HOST || '127.0.0.1';
// LAN=1 时监听所有网卡，手机同 Wi-Fi 可访问
const LAN = process.env.LAN === '1';
const BIND_HOST = LAN ? '0.0.0.0' : HOST;

/* ==================== 存储 ==================== */

const DEFAULT_CONFIG = {
  provider: 'deepseek',
  deepseekKey: '',
  doubaoKey: '',
  doubaoEndpoint: '',
  model: '',
  customBaseUrl: '',
  temperature: 0.7,
  maxTokens: 2048,
  autoMemory: true,
  /* 共享额度（站长出 Key 给访客用）时的配额控制 */
  sharedEnabled: false,
  sharedDailyLimit: 20,
  sharedMonthlyLimit: 200,
  /* IP 维度上限（防绕过 clientId），0 表示按每日限额的 8 倍自动推算 */
  sharedIpDailyLimit: 0,
  sharedIpMonthlyLimit: 0,
  /* 管理员令牌：首次启动自动生成，修改配置必需 */
  adminToken: '',
  /* 允许的跨域来源；公网部署请设为自己的域名，如 https://your.com */
  corsOrigin: '*'
};

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error('[warn] 读取 ' + file + ' 失败：' + e.message);
    return fallback;
  }
}

function writeJSON(file, data) {
  ensureDir();
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

let config = Object.assign({}, DEFAULT_CONFIG, readJSON(CONFIG_FILE, {}));

let memory = readJSON(MEMORY_FILE, { sessions: [], facts: [], updatedAt: null });
if (!memory.sessions) memory.sessions = [];
if (!memory.facts) memory.facts = [];
// 迁移：早期版本没有 owner 字段的记忆统一归到 host，避免被所有访客同时看到
let migrated = false;
memory.facts.forEach(function (f) { if (!f.owner) { f.owner = 'host'; migrated = true; } });
memory.sessions.forEach(function (s) { if (!s.owner) { s.owner = 'host'; migrated = true; } });
if (migrated) {
  try { writeJSON(MEMORY_FILE, memory); } catch (e) { /* ignore */ }
  console.log('[info] 已迁移无归属的历史记忆到 host');
}

/* ==================== 模型清单与成本估算 ==================== */
/* 数据来源：火山方舟官方「模型价格」页（2026-12-08 核对）
 * 单次问答成本按：输入 1800 token（系统提示词+资料+历史）、输出 400 token 估算
 * 缓存命中价按系统提示词（约 1200 token）可命中计算
 * 单位：分（0.01 元）
 */
const MODEL_CATALOG = [
  {
    id: 'deepseek-v4-1-flash',
    name: 'DeepSeek-V4.1-Flash',
    family: 'DeepSeek',
    tier: '均衡首选',
    note: '缓存命中仅 0.02 元/百万，是输入价的 1/50。多轮对话越久越便宜。空闲时段比高峰时段便宜一半。',
    inPrice: 1.00, cachePrice: 0.02, outPrice: 4.00,
    peakIn: 2.00, peakCache: 0.04, peakOut: 8.00,
    perCall: 0.42, perCallPeak: 0.68
  },
  {
    id: 'doubao-seed-2-1-pro',
    name: 'Doubao-Seed-2.1-Pro',
    family: '豆包',
    tier: '最强推理',
    note: '推理与复杂任务表现最好，长上下文 256K。适合难题讲解，但单次成本是 Flash 的 2.6 倍。',
    inPrice: 6.00, cachePrice: 1.20, outPrice: 30.00,
    peakIn: 6.00, peakCache: 1.20, peakOut: 30.00,
    perCall: 2.55, perCallPeak: 2.55
  },
  {
    id: 'doubao-seed-2-1-turbo',
    name: 'Doubao-Seed-2.1-Turbo',
    family: '豆包',
    tier: '通用高性价比',
    note: '规模化版本，比 Pro 便宜一半，中文与日常辅导够用。',
    inPrice: 3.00, cachePrice: 0.60, outPrice: 15.00,
    peakIn: 3.00, peakCache: 0.60, peakOut: 15.00,
    perCall: 1.14, perCallPeak: 1.14
  },
  {
    id: 'doubao-seed-2-1-lite',
    name: 'Doubao-Seed-2.1-Lite',
    family: '豆包',
    tier: '便宜',
    note: '比 turbo 再便宜三成，够用于简单问答与记忆抽取。',
    inPrice: 0.80, cachePrice: 0.16, outPrice: 2.70,
    peakIn: 0.80, peakCache: 0.16, peakOut: 2.70,
    perCall: 0.29, perCallPeak: 0.29
  },
  {
    id: 'doubao-seed-2-0-mini',
    name: 'Doubao-Seed-2.0-Mini',
    family: '豆包',
    tier: '最便宜',
    note: '单次成本约 0.07 分。适合只做记忆抽取或简单的题目录入，不建议做主力。',
    inPrice: 0.20, cachePrice: 0.04, outPrice: 0.60,
    peakIn: 0.20, peakCache: 0.04, peakOut: 0.60,
    perCall: 0.07, perCallPeak: 0.07
  }
];

/* 单次问答成本估算（分）
 * 单价单位是 元/百万token，所以 token 数要除以 1e6，再乘 100 换成分
 * IN=1800（系统提示词+资料+历史）  OUT=400  CACHEABLE=1200（系统提示词可命中缓存）
 */
function estimatePerCall(m) {
  const IN = 1800, OUT = 400, CACHEABLE = 1200;
  const freshIn = IN - CACHEABLE;
  // 首轮（缓存未建立）
  const first = (IN * m.inPrice + OUT * m.outPrice) / 1e6 * 100;
  // 续轮（系统提示词命中缓存）
  const next = (freshIn * m.inPrice + CACHEABLE * m.cachePrice + OUT * m.outPrice) / 1e6 * 100;
  return { first: Math.round(first * 100) / 100, next: Math.round(next * 100) / 100 };
}

function modelCatalog() {
  return MODEL_CATALOG.map(function (m) {
    const c = estimatePerCall(m);
    const peak = estimatePerCall({
      inPrice: m.peakIn, cachePrice: m.peakCache, outPrice: m.peakOut
    });
    return {
      id: m.id, name: m.name, family: m.family, tier: m.tier, note: m.note,
      inPrice: m.inPrice, cachePrice: m.cachePrice, outPrice: m.outPrice,
      perCall: c.first,
      perCallNext: c.next,
      perCallPeak: peak.first,
      hasPeak: m.peakIn !== m.inPrice
    };
  });
}

function saveMemory() {
  memory.updatedAt = new Date().toISOString();
  writeJSON(MEMORY_FILE, memory);
}

/* ==================== 管理员鉴权 ==================== */
/* 公网部署时，/api/config 写入必须鉴权：
 * 否则任意访客都能改掉服务器的 API Key、把每日限额改成 999999，
 * 等于把你的服务器直接交出去。
 */

function genToken() {
  return require('crypto').randomBytes(16).toString('hex');
}

/* 取真实客户端 IP
 * 优先 CF-Connecting-IP（Cloudflare Tunnel 标准头，最可信）
 * 其次 X-Forwarded-For 第一段（Nginx）、X-Real-IP，最后 socket 地址
 */
function clientIp(req) {
  const cf = req.headers['cf-connecting-ip'];
  if (cf) return String(cf).trim().slice(0, 64);
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    const first = String(xff).split(',')[0].trim();
    if (first) return first.slice(0, 64);
  }
  const ra = req.headers['x-real-ip'];
  if (ra) return String(ra).slice(0, 64);
  return String((req.socket && req.socket.remoteAddress) || 'unknown').slice(0, 64);
}

/* 判断请求是否来自本机 */
function isLocalRequest(req) {
  const ip = clientIp(req);
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' ||
    ip === 'localhost' || ip.startsWith('192.168.') || ip.startsWith('10.') ||
    ip.startsWith('172.16.') || ip.startsWith('172.17.') || ip.startsWith('172.18.') ||
    ip.startsWith('172.19.') || ip.startsWith('172.2') || ip.startsWith('172.30.') ||
    ip.startsWith('172.31.') || ip.startsWith('169.254.');
}

function adminToken() {
  if (!config.adminToken) {
    config.adminToken = genToken();
    try { writeJSON(CONFIG_FILE, config); } catch (e) { /* ignore */ }
  }
  return config.adminToken;
}

function isAdmin(req, body) {
  const t = config.adminToken;
  if (!t) return false;
  // header 或 body 任一命中即可
  const candidates = [req.headers['x-admin-token'], body && body.adminToken];
  for (const c of candidates) {
    const v = String(c || '').trim();
    if (!v || v.length !== t.length) continue;
    // 定长比较，避免时序侧信道
    let diff = 0;
    for (let i = 0; i < t.length; i++) diff |= v.charCodeAt(i) ^ t.charCodeAt(i);
    if (diff === 0) return true;
  }
  return false;
}

/* ==================== 访客配额 ==================== */
/* 用途：站长出一个公共 Key 给所有人用时，防止额度被刷爆。
 * 访客用匿名 clientId（浏览器本地生成）标识，不需注册。 */

const USAGE_FILE = path.join(DATA_DIR, 'usage.json');
let usage = readJSON(USAGE_FILE, { clients: {} });
if (!usage.clients) usage.clients = {};

function saveUsage() {
  try { writeJSON(USAGE_FILE, usage); } catch (e) { /* ignore */ }
}

function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function monthKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/* 检查并占用一次额度；返回 { ok, used, limit, reason } */
function consumeQuota(clientId, ip) {
  if (!config.sharedEnabled) return { ok: true, used: 0, limit: 0 };

  const day = todayKey();
  const mon = monthKey();
  const daily = Number(config.sharedDailyLimit) || 0;
  const monthly = Number(config.sharedMonthlyLimit) || 0;
  // IP 维度上限放宽，避免宿舍/办公室共用出口时误伤同宿舍的人
  const ipDaily = Number(config.sharedIpDailyLimit) || (daily > 0 ? daily * 8 : 0);
  const ipMonthly = Number(config.sharedIpMonthlyLimit) || (monthly > 0 ? monthly * 4 : 0);

  const id = String(clientId || '').slice(0, 64) || 'anonymous';
  const ipKey = 'ip:' + String(ip || 'unknown').slice(0, 64);

  const dims = [id, ipKey].map(function (key) {
    let c = usage.clients[key];
    if (!c) { c = { day: '', mon: '', dayCount: 0, monCount: 0, total: 0 }; usage.clients[key] = c; }
    if (c.day !== day) { c.day = day; c.dayCount = 0; }
    if (c.mon !== mon) { c.mon = mon; c.monCount = 0; }
    return c;
  });

  const c1 = dims[0], c2 = dims[1];

  // 任一维度超限即拒绝
  if (daily > 0 && c1.dayCount >= daily) {
    return { ok: false, used: c1.dayCount, limit: daily, scope: 'day', reason: '今日免费额度已用完（' + daily + ' 次/天），明天再来，或填写自己的密钥继续使用。' };
  }
  if (monthly > 0 && c1.monCount >= monthly) {
    return { ok: false, used: c1.monCount, limit: monthly, scope: 'month', reason: '本月免费额度已用完（' + monthly + ' 次/月），下月再来，或填写自己的密钥继续使用。' };
  }
  if (ipDaily > 0 && c2.dayCount >= ipDaily) {
    return { ok: false, used: c2.dayCount, limit: ipDaily, scope: 'ip-day', reason: '当前网络的今日使用次数已达上限（' + ipDaily + ' 次/天）。若你和同学共用网络，请填写自己的密钥继续使用。' };
  }
  if (ipMonthly > 0 && c2.monCount >= ipMonthly) {
    return { ok: false, used: c2.monCount, limit: ipMonthly, scope: 'ip-month', reason: '当前网络的本月使用次数已达上限（' + ipMonthly + ' 次/月）。若你和同学共用网络，请填写自己的密钥继续使用。' };
  }

  // 通过则同时占用两个维度
  dims.forEach(function (c) {
    c.dayCount++;
    c.monCount++;
    c.total = (c.total || 0) + 1;
    c.last = new Date().toISOString();
  });
  saveUsage();
  return { ok: true, used: c1.dayCount, limit: daily };
}

/* 只查询不占用 */
function queryQuota(clientId) {
  const id = String(clientId || '').slice(0, 64) || 'anonymous';
  const c = usage.clients[id];
  const day = todayKey();
  const mon = monthKey();
  const dayCount = (c && c.day === day) ? c.dayCount : 0;
  const monCount = (c && c.mon === mon) ? c.monCount : 0;
  return {
    dayCount, monCount,
    dailyLimit: Number(config.sharedDailyLimit) || 0,
    monthlyLimit: Number(config.sharedMonthlyLimit) || 0,
    enabled: !!config.sharedEnabled
  };
}

/* ==================== 模型适配 ==================== */
/* DeepSeek 与豆包（火山方舟）均兼容 OpenAI chat/completions 协议 */

function upstreamFor(cfg) {
  // 自定义 OpenAI 兼容端点（本地模型如 Ollama、代理网关、方舟 responses 等）
  const custom = (cfg.customBaseUrl || '').trim();
  if (custom) {
    let u = custom.replace(/\/+$/, '');
    if (!/^https?:\/\//.test(u)) u = 'http://' + u;
    if (/\/(responses|chat\/completions)$/.test(u)) {
      // 已经是完整端点（方舟 responses / chat/completions），原样使用
    } else if (/\/v\d+$/.test(u)) {
      u = u + '/chat/completions';
    } else {
      u = u + '/v1/chat/completions';
    }
    return {
      url: u,
      key: cfg.deepseekKey || cfg.doubaoKey || 'local',
      model: (cfg.model || '').trim() || 'local-model',
      label: '自定义端点'
    };
  }

  if (cfg.provider === 'doubao') {
    if (!cfg.doubaoKey) return { error: 'Doubao API Key is missing' };
    const ep = (cfg.doubaoEndpoint || '').trim();
    const isUrl = /^https?:\/\//.test(ep);
    // 模型标识：优先用推理接入点 Endpoint ID（ep-xxx），否则用预置模型 ID，最后兜底默认值
    const model = (isUrl ? '' : ep) || (cfg.model || '').trim() || 'doubao-seed-1-6-250615';
    const url = isUrl ? ep : 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
    return {
      url,
      key: cfg.doubaoKey,
      model,
      label: '豆包'
    };
  }
  if (!cfg.deepseekKey) return { error: 'DeepSeek API Key is missing' };
  return {
    url: 'https://api.deepseek.com/chat/completions',
    key: cfg.deepseekKey,
    model: (cfg.model || '').trim() || 'deepseek-chat',
    label: 'DeepSeek'
  };
}

/* 方舟支持两种协议：
 *   Chat Completions —— https://ark.cn-beijing.volces.com/api/v3/chat/completions
 *                      请求 {model, messages:[{role,content}]}，响应 choices[].delta.content
 *   Responses       —— https://ark.cn-beijing.volces.com/api/v3/responses
 *                      请求 {model, input:[{role,content}]}，响应 response.output_text.delta 事件
 * 控制台「Rest API 调用示例」默认给的是 responses，这里两者都支持，按 URL 自动切换。
 */
function isResponsesApi(u) {
  return /\/responses\/?$/.test(String(u || '').trim());
}

function buildUpstreamBody(cfg, messages, opts) {
  const o = opts || {};
  const model = o.model;
  const temperature = typeof o.temperature === 'number' ? o.temperature
    : (typeof cfg.temperature === 'number' ? cfg.temperature : 0.7);
  const stream = o.stream !== false;
  const maxTokens = o.maxTokens || cfg.maxTokens || 2048;

  if (isResponsesApi(o.url)) {
    const input = messages.map(function (m) {
      return { role: m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'system' : 'user'), content: m.content };
    });
    const body = { model: model, input: input, stream: stream };
    if (typeof temperature === 'number') body.temperature = temperature;
    if (!stream) body.max_output_tokens = maxTokens;
    return body;
  }

  return {
    model: model,
    messages: messages,
    temperature: temperature,
    max_tokens: maxTokens,
    stream: stream
  };
}

/* 从两种协议的 SSE 数据行里提取增量文本 */
function extractDelta(obj) {
  if (!obj || typeof obj !== 'object') return '';
  // Responses API: {type:'response.output_text.delta', delta:'...'}
  if (typeof obj.delta === 'string' && obj.delta) return obj.delta;
  if (obj.type === 'response.output_text.delta' && typeof obj.delta === 'string') return obj.delta;
  // Chat Completions: {choices:[{delta:{content:'...'}}]}
  const c = obj.choices && obj.choices[0];
  if (c) {
    if (c.delta && typeof c.delta.content === 'string') return c.delta.content;
    if (typeof c.text === 'string') return c.text;
  }
  return '';
}

async function callUpstream(cfg, messages, opts) {
  const up = upstreamFor(cfg);
  if (up.error) throw new Error(up.error);
  const body = buildUpstreamBody(cfg, messages, Object.assign({ model: up.model, url: up.url }, opts));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  let resp;
  try {
    resp = await fetch(up.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + up.key
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }

  if (!resp.ok) {
    let detail = '';
    let code = '';
    try {
      detail = await resp.text();
      try {
        const j = JSON.parse(detail);
        detail = j.error?.message || detail;
        code = j.error?.code || '';
      } catch (e) { /* 保持原文 */ }
    } catch (e) { /* ignore */ }
    let hint = '';
    if (resp.status === 401) {
      hint = '（Key 无效或未正确填写。豆包需用火山引擎方舟的 API Key，不是火山引擎账号密码）';
    } else if (resp.status === 429 || code === 'SetLimitExceeded') {
      hint = '（额度已用尽。在方舟控制台「开通管理」检查免费额度；建议开启「安心体验模式」避免超额扣费）';
    } else if (resp.status === 404) {
      hint = '（模型 ID 不存在。在「模型广场」复制准确的 Model ID，或改用你创建的 ep- 开头接入点 ID）';
    } else if (resp.status === 400) {
      hint = '（请求参数不被接受，多半是模型 ID 填错了）';
    }
    throw new Error('上游返回 ' + resp.status + '：' + String(detail).slice(0, 300) + hint);
  }
  return resp;
}

/* ==================== 记忆抽取 ==================== */

const FACT_PROMPT = `从下面这段对话中，抽取关于「学习者本人」的、值得长期记住的事实。只输出 JSON 数组，不要任何其他文字。

需要抽取的例子：
- 学习进度："英语单词背到第 12 天"
- 薄弱点："极限的换元积分总出错"
- 目标："目标江西科技师范大学计算机科学与技术，希望 350 分"
- 偏好："晚上学效率高，白天困"
- 约束："每天只有 2 小时，课很多"
- 自我认知："数学基础几乎为零"

不要抽取：
- 通用知识、定义、公式
- 对话里的一次性问题
- AI 自己的建议

格式：[{"content":"一句话事实","kind":"progress|weakness|goal|preference|constraint|fact","importance":1-5}]

对话：
`;

async function extractFacts(cfg, transcript) {
  const up = upstreamFor(cfg);
  if (up.error) throw new Error(up.error);
  const userText = FACT_PROMPT + transcript;
  const useResponses = isResponsesApi(up.url);

  const body = useResponses
    ? {
        model: up.model,
        input: [
          { role: 'system', content: '你是信息抽取器，只输出 JSON 数组。' },
          { role: 'user', content: userText }
        ],
        temperature: 0.2,
        max_output_tokens: 800,
        stream: false
      }
    : {
        model: up.model,
        messages: [
          { role: 'system', content: '你是信息抽取器，只输出 JSON 数组。' },
          { role: 'user', content: userText }
        ],
        temperature: 0.2,
        max_tokens: 800,
        stream: false
      };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  let resp;
  try {
    resp = await fetch(up.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + up.key },
      body: JSON.stringify(body),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
  if (!resp.ok) throw new Error('记忆抽取失败：' + resp.status);
  const data = await resp.json();
  // 两种协议的文本位置不同
  const text = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) ||
    (data.output_text || '') ||
    (Array.isArray(data.output) && data.output.length
      ? (data.output[0].content || []).map(function (c) { return c.text || ''; }).join('')
      : '') ||
    '';
  const m = String(text).match(/\[[\s\S]*\]/);
  if (!m) return [];
  try {
    const arr = JSON.parse(m[0]);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

/* ==================== HTTP 工具 ==================== */

function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

/* 允许 file:// 直接打开 index.html 时也能调用 API
 * （仅本机 127.0.0.1 服务，且不携带 Cookie，风险可控） */
function applyCORS(res) {
  // 公网部署时把 corsOrigin 设为自己的域名即可收紧跨域
  res.setHeader('Access-Control-Allow-Origin', (config.corsOrigin || '*').trim() || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Client-Id, X-Admin-Token');
  res.setHeader('Access-Control-Max-Age', '600');
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', function (c) {
      data += c;
      if (data.length > 4 * 1024 * 1024) { reject(new Error('请求体过大')); req.destroy(); }
    });
    req.on('end', function () {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (e) { reject(new Error('JSON 解析失败')); }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8'
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  // 防目录穿越
  const full = path.normalize(path.join(ROOT, rel));
  if (!full.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }

  fs.stat(full, function (err, stat) {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found: ' + rel);
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(full).pipe(res);
  });
}

/* ==================== 路由 ==================== */

async function handleAPI(req, res, pathname) {
  const method = req.method;

  // ---- 配置 ----
  if (pathname === '/api/config' && method === 'GET') {
    sendJSON(res, 200, {
      provider: config.provider,
      hasDeepseekKey: !!(config.deepseekKey && config.deepseekKey.trim()),
      hasDoubaoKey: !!(config.doubaoKey && config.doubaoKey.trim()),
      doubaoEndpoint: config.doubaoEndpoint || '',
      customBaseUrl: config.customBaseUrl || '',
      model: config.model || '',
      // 是否已具备可用的调用条件（自定义端点无需 Key）
      configured: !!(config.customBaseUrl || '').trim() ||
        (config.provider === 'doubao' ? !!(config.doubaoKey || '').trim() : !!(config.deepseekKey || '').trim()),
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      autoMemory: config.autoMemory !== false,
      sharedEnabled: !!config.sharedEnabled,
      sharedDailyLimit: Number(config.sharedDailyLimit) || 0,
      sharedMonthlyLimit: Number(config.sharedMonthlyLimit) || 0,
      sharedIpDailyLimit: Number(config.sharedIpDailyLimit) || 0,
      sharedIpMonthlyLimit: Number(config.sharedIpMonthlyLimit) || 0,
      hasAdminToken: !!config.adminToken,
      isPublic: !isLocalRequest(req)
    });
    return;
  }
  if (pathname === '/api/config' && method === 'POST') {
    const body = await readBody(req);
    // 公网部署时，配置写入必须带管理员令牌
    if (!isAdmin(req, body)) {
      sendJSON(res, 403, { error: '需要管理员令牌才能修改站点配置。站长可在服务启动日志或 data/config.json 中查看 adminToken。' });
      return;
    }
    const prev = config;
    config = Object.assign({}, config, {
      provider: body.provider === 'doubao' ? 'doubao' : 'deepseek',
      deepseekKey: typeof body.deepseekKey === 'string' ? body.deepseekKey.trim() : prev.deepseekKey,
      doubaoKey: typeof body.doubaoKey === 'string' ? body.doubaoKey.trim() : prev.doubaoKey,
      doubaoEndpoint: typeof body.doubaoEndpoint === 'string' ? body.doubaoEndpoint.trim() : prev.doubaoEndpoint,
      customBaseUrl: typeof body.customBaseUrl === 'string' ? body.customBaseUrl.trim() : prev.customBaseUrl,
      model: typeof body.model === 'string' ? body.model.trim() : prev.model,
      temperature: typeof body.temperature === 'number' ? body.temperature : prev.temperature,
      maxTokens: typeof body.maxTokens === 'number' ? body.maxTokens : prev.maxTokens,
      autoMemory: body.autoMemory !== false,
      sharedEnabled: typeof body.sharedEnabled === 'boolean' ? body.sharedEnabled : prev.sharedEnabled,
      sharedDailyLimit: typeof body.sharedDailyLimit === 'number' ? body.sharedDailyLimit : prev.sharedDailyLimit,
      sharedMonthlyLimit: typeof body.sharedMonthlyLimit === 'number' ? body.sharedMonthlyLimit : prev.sharedMonthlyLimit,
      sharedIpDailyLimit: typeof body.sharedIpDailyLimit === 'number' ? body.sharedIpDailyLimit : prev.sharedIpDailyLimit,
      sharedIpMonthlyLimit: typeof body.sharedIpMonthlyLimit === 'number' ? body.sharedIpMonthlyLimit : prev.sharedIpMonthlyLimit,
      corsOrigin: typeof body.corsOrigin === 'string' ? body.corsOrigin.slice(0, 120) : prev.corsOrigin
    });
    writeJSON(CONFIG_FILE, config);
    sendJSON(res, 200, { ok: true, provider: config.provider });
    return;
  }

  // ---- 连通性测试 ----
  if (pathname === '/api/test' && method === 'POST') {
    const body = await readBody(req);
    const probe = Object.assign({}, config, body || {});
    const up = upstreamFor(probe);
    if (up.error) { sendJSON(res, 200, { ok: false, error: up.error }); return; }
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 30000);
      const resp = await fetch(up.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + up.key },
        body: JSON.stringify({
          model: up.model,
          messages: [{ role: 'user', content: '回复"ok"两个字即可' }],
          max_tokens: 16,
          stream: false
        }),
        signal: ctrl.signal
      }).finally(() => clearTimeout(t));
      if (!resp.ok) {
        let d = '';
        try { d = (await resp.json()).error?.message || ''; } catch (e) { /* ignore */ }
        sendJSON(res, 200, { ok: false, error: 'HTTP ' + resp.status + ' ' + d });
        return;
      }
      const data = await resp.json();
      const txt = data.choices?.[0]?.message?.content || '';
      sendJSON(res, 200, { ok: true, model: data.model || up.model, reply: txt.trim() });
    } catch (e) {
      sendJSON(res, 200, { ok: false, error: e.name === 'AbortError' ? '连接超时' : e.message });
    }
    return;
  }

  // ---- 会话（按访客隔离） ----
  const sessionOwner = function (req) {
    const id = String(req.headers['x-client-id'] || '').trim();
    return id.slice(0, 64) || 'host';
  };

  if (pathname === '/api/sessions' && method === 'GET') {
    const owner = sessionOwner(req);
    const list = memory.sessions.filter(function (s) {
      return (s.owner || 'host') === owner;
    }).map(function (s) {
      return {
        id: s.id, title: s.title, createdAt: s.createdAt, updatedAt: s.updatedAt,
        count: s.messages.length,
        preview: s.messages.length ? s.messages[s.messages.length - 1].content.slice(0, 60) : ''
      };
    }).sort(function (a, b) { return b.updatedAt > a.updatedAt ? 1 : -1; });
    sendJSON(res, 200, { sessions: list });
    return;
  }

  if (pathname === '/api/sessions' && method === 'POST') {
    const body = await readBody(req);
    const s = {
      id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: (body.title || '新对话').slice(0, 40),
      owner: sessionOwner(req),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    memory.sessions.unshift(s);
    saveMemory();
    sendJSON(res, 200, { session: s });
    return;
  }

  const sessMatch = pathname.match(/^\/api\/sessions\/([A-Za-z0-9_-]+)(\/messages)?$/);
  if (sessMatch) {
    const sid = sessMatch[1];
    const s = memory.sessions.find(function (x) { return x.id === sid; });
    if (!s) { sendJSON(res, 404, { error: '会话不存在' }); return; }
    // 只能访问自己的会话
    if ((s.owner || 'host') !== sessionOwner(req)) {
      sendJSON(res, 403, { error: '无权访问该会话' });
      return;
    }
    if (sessMatch[2] === '/messages' && method === 'POST') {
      const body = await readBody(req);
      const msg = { role: body.role === 'assistant' ? 'assistant' : 'user', content: String(body.content || ''), ts: Date.now() };
      s.messages.push(msg);
      s.updatedAt = new Date().toISOString();
      if (s.messages.length === 1) s.title = msg.content.slice(0, 30);
      saveMemory();
      sendJSON(res, 200, { message: msg, total: s.messages.length });
      return;
    }
    if (method === 'GET') { sendJSON(res, 200, { session: s }); return; }
    if (method === 'DELETE') {
      memory.sessions = memory.sessions.filter(function (x) { return x.id !== sid; });
      saveMemory();
      sendJSON(res, 200, { ok: true });
      return;
    }
  }

  // ---- 长期记忆事实 ----
  // 多访客共用同一服务器时，记忆必须按访客隔离，否则互相串学习档案
  const factOwner = function (req) {
    const id = String(req.headers['x-client-id'] || '').trim();
    return id.slice(0, 64) || 'host';
  };

  if (pathname === '/api/facts' && method === 'GET') {
    const owner = factOwner(req);
    const facts = memory.facts.filter(function (f) {
      return (f.owner || 'host') === owner;
    }).sort(function (a, b) {
      return (b.importance || 0) - (a.importance || 0) || (b.createdAt > a.createdAt ? 1 : -1);
    });
    sendJSON(res, 200, { facts });
    return;
  }
  if (pathname === '/api/facts' && method === 'POST') {
    const body = await readBody(req);
    const owner = factOwner(req);
    const f = {
      id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      content: String(body.content || '').slice(0, 300),
      kind: body.kind || 'fact',
      importance: Number(body.importance) || 3,
      source: body.source || 'manual',
      owner: owner,
      createdAt: new Date().toISOString()
    };
    memory.facts.push(f);
    saveMemory();
    sendJSON(res, 200, { fact: f });
    return;
  }
  const factMatch = pathname.match(/^\/api\/facts\/([A-Za-z0-9_-]+)$/);
  if (factMatch && method === 'DELETE') {
    const owner = factOwner(req);
    const before = memory.facts.length;
    memory.facts = memory.facts.filter(function (x) {
      if (x.id !== factMatch[1]) return true;
      // 只能删自己的记忆
      return (x.owner || 'host') !== owner;
    });
    saveMemory();
    sendJSON(res, 200, { ok: memory.facts.length < before });
    return;
  }

  // ---- 记忆抽取（手动触发） ----
  if (pathname === '/api/facts/extract' && method === 'POST') {
    const body = await readBody(req);
    const owner = factOwner(req);
    const cq = consumeQuota(req.headers['x-client-id'] || body.clientId || '', clientIp(req));
    if (!cq.ok) { sendJSON(res, 429, { error: cq.reason, quota: cq }); return; }
    try {
      const items = await extractFacts(config, String(body.transcript || '').slice(0, 8000));
      const added = [];
      items.forEach(function (it) {
        const content = String(it.content || '').trim();
        if (!content || content.length < 4) return;
        // 去重（同一人范围内）
        if (memory.facts.some(function (f) {
          return f.content === content && (f.owner || 'host') === owner;
        })) return;
        const f = {
          id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          content: content.slice(0, 300),
          kind: it.kind || 'fact',
          importance: Number(it.importance) || 3,
          source: 'auto',
          owner: owner,
          createdAt: new Date().toISOString()
        };
        memory.facts.push(f);
        added.push(f);
      });
      saveMemory();
      sendJSON(res, 200, { added });
    } catch (e) {
      sendJSON(res, 200, { added: [], error: e.message });
    }
    return;
  }

  // ---- 取当前管理员令牌（仅限本机访问） ----
  if (pathname === '/api/admin/token' && method === 'GET') {
    if (!isLocalRequest(req)) {
      sendJSON(res, 403, { error: '只能在服务器本机查看管理员令牌' });
      return;
    }
    sendJSON(res, 200, { token: adminToken() });
    return;
  }

  // ---- 管理员令牌校验 ----
  if (pathname === '/api/admin/check' && method === 'POST') {
    const body = await readBody(req);
    const ok = isAdmin(req, body);
    sendJSON(res, 200, { ok: ok, isPublic: !isLocalRequest(req) });
    return;
  }

  // ---- 模型清单（含成本估算） ----
  if (pathname === '/api/models' && method === 'GET') {
    sendJSON(res, 200, { models: modelCatalog() });
    return;
  }

  // ---- 配额查询 ----
  if (pathname === '/api/quota' && method === 'GET') {
    const q = url.parse(req.url).query || '';
    const m = q.match(/clientId=([^&]+)/);
    const clientId = decodeURIComponent(m ? m[1] : (req.headers['x-client-id'] || ''));
    sendJSON(res, 200, queryQuota(clientId));
    return;
  }

  // ---- AI 出题（按知识点现场生成选择题） ----
  if (pathname === '/api/quiz' && method === 'POST') {
    const body = await readBody(req);
    const clientId = req.headers['x-client-id'] || body.clientId || '';
    const q = consumeQuota(clientId, clientIp(req));
    if (!q.ok) { sendJSON(res, 429, { error: q.reason, quota: q }); return; }

    const subjectName = String(body.subjectName || '').slice(0, 40);
    const chapterName = String(body.chapterName || '').slice(0, 40);
    const point = String(body.point || '').slice(0, 200);
    const level = String(body.level || '').slice(0, 20);
    if (!subjectName || !chapterName) { sendJSON(res, 400, { error: '缺少科目或章节' }); return; }

    const sys = '你是江西省普通高校专升本考试的命题老师，出题严格贴合考纲与真题难度。只输出 JSON，不要任何多余文字。';
    const user = [
      '请出一道【' + subjectName + '】的单项选择题，所属章节：' + chapterName,
      point ? ('本章考点：' + point) : '',
      level ? ('难度要求：' + level) : '',
      '要求：题干准确、无歧义，四个选项长度接近且只有一个正确答案。',
      '严格输出如下 JSON（answer 为正确选项下标，从 0 开始）：',
      '{"stem":"题干","options":["选项A","选项B","选项C","选项D"],"answer":0,"explain":"解析，说明为什么选它、为什么不选其他"}'
    ].filter(Boolean).join('\n');

    try {
      let question = null;
      let lastErr = '';
      // 最多尝试 2 次：推理模型偶尔不按 JSON 输出，重试一次更稳
      for (let attempt = 0; attempt < 2 && !question; attempt++) {
        const resp = await callUpstream(config, [
          { role: 'system', content: sys },
          { role: 'user', content: attempt === 0 ? user : (user + '\n\n注意：只输出一个 JSON 对象，不要输出思考过程或任何其他文字。') }
        ], { stream: false, temperature: 0.4, maxTokens: 800 });
        const data = await resp.json();
        const text = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) ||
          (data.output_text || '') ||
          (Array.isArray(data.output) && data.output.length
            ? (data.output[0].content || []).map(function (c) { return c.text || ''; }).join('')
            : '') || '';
        const m = String(text).match(/\{[\s\S]*\}/);
        if (!m) { lastErr = '模型没有返回可解析的题目'; continue; }
        let obj;
        try { obj = JSON.parse(m[0]); } catch (e) { lastErr = '题目 JSON 解析失败'; continue; }
        const opts = Array.isArray(obj.options) ? obj.options.map(function (o) { return String(o); }) : [];
        if (!obj.stem || opts.length < 2) { lastErr = '题目内容不完整'; continue; }
        let ans = parseInt(obj.answer, 10);
        if (isNaN(ans) || ans < 0 || ans >= opts.length) ans = 0;
        question = {
          id: 'ai-' + Date.now(),
          subject: String(body.subject || ''),
          chapter: String(body.chapter || ''),
          stem: String(obj.stem).slice(0, 500),
          options: opts.slice(0, 6),
          answer: ans,
          explain: String(obj.explain || '').slice(0, 600),
          ai: true
        };
      }
      if (!question) { sendJSON(res, 502, { error: lastErr || '出题失败' }); return; }
      sendJSON(res, 200, { question: question });
    } catch (e) {
      sendJSON(res, 502, { error: String(e && e.message ? e.message : e).slice(0, 300) });
    }
    return;
  }

  // ---- 聊天（SSE 流式） ----
  if (pathname === '/api/chat' && method === 'POST') {
    const body = await readBody(req);
    const clientId = req.headers['x-client-id'] || body.clientId || '';

    // 配额检查（仅对"共享 Key"模式生效）
    const q = consumeQuota(clientId, clientIp(req));
    if (!q.ok) {
      sendJSON(res, 429, { error: q.reason, quota: q });
      return;
    }

    const messages = Array.isArray(body.messages) ? body.messages : [];
    const sys = String(body.system || '');
    const full = sys ? [{ role: 'system', content: sys }].concat(messages) : messages;
    if (!full.length) { sendJSON(res, 400, { error: '消息为空' }); return; }

    const up = upstreamFor(config);
    if (up.error) { sendJSON(res, 400, { error: up.error }); return; }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': '*'
    });

    let closed = false;
    res.on('close', function () { closed = true; });

    try {
      const resp = await callUpstream(config, full);
      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      let fullText = '';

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
            const delta = extractDelta(obj);
            if (delta) {
              fullText += delta;
              if (!closed) res.write('data: ' + JSON.stringify({ delta }) + '\n\n');
            }
          } catch (e) { /* 跳过无法解析的行 */ }
        }
      }

      if (!closed) {
        res.write('data: ' + JSON.stringify({ done: true, full: fullText }) + '\n\n');
        res.end();
      }

      // 落库
      if (body.sessionId && body.persist !== false) {
        const s = memory.sessions.find(function (x) { return x.id === body.sessionId; });
        if (s) {
          s.messages.push({ role: 'user', content: String(body.persistUser || ''), ts: Date.now() });
          s.messages.push({ role: 'assistant', content: fullText, ts: Date.now() });
          s.updatedAt = new Date().toISOString();
          if (s.messages.length === 2) s.title = String(body.persistUser || '').slice(0, 30);
          saveMemory();
        }
      }

      // 自动抽取记忆（按访客隔离）
      if (config.autoMemory !== false && body.persistUser) {
        try {
          const owner = factOwner(req);
          const items = await extractFacts(config, String(body.persistUser).slice(0, 4000));
          items.forEach(function (it) {
            const content = String(it.content || '').trim();
            if (!content || content.length < 4) return;
            if (memory.facts.some(function (f) {
              return f.content === content && (f.owner || 'host') === owner;
            })) return;
            memory.facts.push({
              id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              content: content.slice(0, 300),
              kind: it.kind || 'fact',
              importance: Number(it.importance) || 3,
              source: 'auto',
              owner: owner,
              createdAt: new Date().toISOString()
            });
          });
          saveMemory();
        } catch (e) { /* 抽取失败不影响主流程 */ }
      }
    } catch (e) {
      if (!closed) {
        res.write('data: ' + JSON.stringify({ error: e.message }) + '\n\n');
        res.end();
      }
    }
    return;
  }

  sendJSON(res, 404, { error: '未知接口' });
}

/* ==================== 服务启动 ==================== */

const server = http.createServer(function (req, res) {
  const parsed = url.parse(req.url);
  const pathname = parsed.pathname;

  // 预检请求直接放行
  if (req.method === 'OPTIONS') {
    applyCORS(res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname.startsWith('/api/')) {
    applyCORS(res);
    handleAPI(req, res, pathname).catch(function (e) {
      console.error('[api error]', e);
      if (!res.headersSent) sendJSON(res, 500, { error: e.message });
      else res.end();
    });
    return;
  }
  serveStatic(req, res, pathname);
});

server.on('error', function (err) {
  if (err.code === 'EADDRINUSE') {
    console.error('');
    console.error('  端口 ' + PORT + ' 已被占用。');
    console.error('  通常说明随安风铃服务已经在运行了 —— 直接访问 http://127.0.0.1:' + PORT + '/ 即可。');
    console.error('  如果要换端口：set PORT=8899 && node server.js');
    console.error('');
    process.exit(1);
  }
  console.error('[server error]', err);
  process.exit(1);
});

/* 启动后打开浏览器（仅 OPEN_BROWSER=1 时；开机自启场景不弹） */
function openBrowser(target) {
  try {
    if (process.env.OPEN_BROWSER !== '1') return;
    const cmd = process.platform === 'win32' ? 'cmd' : (process.platform === 'darwin' ? 'open' : 'xdg-open');
    const args = process.platform === 'win32' ? ['/c', 'start', '', target] : [target];
    spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
  } catch (e) {
    console.warn('[warn] 无法自动打开浏览器：' + e.message);
  }
}

function startServer() {
  server.listen(PORT, BIND_HOST, function () {
  ensureDir();
  const up = upstreamFor(config);
  console.log('');
  console.log('  Sui An Feng Ling AI - local server started');
  console.log('  URL       http://' + (LAN ? '127.0.0.1' : HOST) + ':' + PORT + '/');
  if (LAN) {
    const nets = require('os').networkInterfaces();
    const ips = [];
    Object.keys(nets).forEach(function (k) {
      (nets[k] || []).forEach(function (n) {
        if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
      });
    });
    if (ips.length) {
      console.log('  LAN       phone on same Wi-Fi: http://' + ips[0] + ':' + PORT + '/');
    }
  }
  console.log('  Root      ' + ROOT);
  console.log('  Data dir  ' + DATA_DIR);
  console.log('  Model     ' + (up.error ? 'not configured (' + up.error + ')' : up.label + ' / ' + up.model));
  console.log('  Memory    ' + memory.facts.length + ' facts, ' + memory.sessions.length + ' sessions');
  console.log('');
  console.log('  Admin token (needed to change site config):');
  console.log('    ' + adminToken());
  console.log('    also stored in data/config.json as "adminToken"');
  console.log('');
  openBrowser('http://' + (LAN ? '127.0.0.1' : HOST) + ':' + PORT + '/');
  });
}

if (require.main === module) startServer();

/* 供单元测试导入（直接 node server.js 时行为不变） */
module.exports = { upstreamFor, buildUpstreamBody, DEFAULT_CONFIG };
