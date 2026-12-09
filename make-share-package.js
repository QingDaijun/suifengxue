/* 生成可分享的干净副本
 * 排除：你的 API Key、个人学习记忆与对话、测试文件、node_modules、截图
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = __dirname;
const OUT = path.join(ROOT, '..', '随风学-分享版');

const EXCLUDE_DIRS = ['node_modules', 'shots', '.git', 'data', 'data-dbg', 'data-test', 'data-e2e', 'data-file', 'data-proto', 'data-quota', 'data-iso'];
const EXCLUDE_FILES = [
  'test-ai-ui.js', 'test-server.js', 'test-quota-byok.js', 'test-file-protocol.js',
  'test-protocols.js', 'test-isolation.js', 'selftest.js', 'e2e.js', 'verify-videos.js',
  'package-lock.json', 'make-share-package.js'
];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  let n = 0;
  for (const item of fs.readdirSync(src, { withFileTypes: true })) {
    if (item.isDirectory()) {
      if (EXCLUDE_DIRS.includes(item.name)) continue;
      n += copyDir(path.join(src, item.name), path.join(dst, item.name));
    } else {
      if (EXCLUDE_FILES.includes(item.name)) continue;
      if (/\.log$/.test(item.name)) continue;
      if (/\.log\.err$/.test(item.name)) continue;
      if (/^tunnel-out/.test(item.name)) continue;
      fs.copyFileSync(path.join(src, item.name), path.join(dst, item.name));
      n++;
    }
  }
  return n;
}

if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
const count = copyDir(ROOT, OUT);

// 干净的初始数据目录（只有空配置，没有 Key）
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'data', 'config.json'), JSON.stringify({
  provider: 'doubao',
  deepseekKey: '',
  doubaoKey: '',
  doubaoEndpoint: '',
  customBaseUrl: '',
  model: '',
  temperature: 0.7,
  maxTokens: 2048,
  autoMemory: true,
  sharedEnabled: false,
  sharedDailyLimit: 20,
  sharedMonthlyLimit: 200
}, null, 2), 'utf8');

fs.writeFileSync(path.join(OUT, 'data', 'memory.json'), JSON.stringify({
  sessions: [], facts: [], updatedAt: null
}, null, 2), 'utf8');

// 给使用者的说明
fs.writeFileSync(path.join(OUT, '【先看这个】怎么用.txt'), [
  '随风学 · 江西专升本学习助手（分享版）',
  '================================================',
  '',
  '一、怎么打开',
  '',
  '  1. 双击「启动随安风铃.bat」',
  '     浏览器会自动打开 http://127.0.0.1:8899/',
  '     那个黑窗口要一直开着，关掉服务就停了',
  '',
  '  2. 也可以直接双击 index.html',
  '     学习功能（分数线、刷题、错题、计划、资料库、视频课）都能用',
  '     只有 AI 功能需要上面的服务在跑',
  '',
  '  3. 想开机自动运行：双击「安装开机自启.bat」',
  '     随时可用「卸载开机自启.bat」取消',
  '',
  '二、AI 功能（随安风铃）怎么开',
  '',
  '  可选 A：用站点公共额度（由分享者提供，有次数限制）',
  '    打开后直接聊天即可',
  '',
  '  可选 B：用自己的密钥（推荐，免费且不受限）',
  '    1) 火山引擎注册并实名认证',
  '       https://www.volcengine.com/product/ark',
  '    2) 方舟控制台 → 开通管理 → 先打开「安心体验模式」',
  '       再开通一个豆包模型（每个模型赠 50 万 token，用完自动暂停不扣费）',
  '    3) API Key 管理 → 创建 Key（ark- 开头）',
  '    4) 模型广场 → 复制 Model ID',
  '    5) 回到网站右下角「随安风铃」→ ⚙ → 选「自带密钥」→ 粘贴',
  '',
  '    密钥只存在你自己的浏览器里，站长看不到，也不会上传。',
  '',
  '三、你的数据在哪',
  '',
  '  学习进度、错题、收藏 → 你自己的浏览器（localStorage），换电脑会丢',
  '  AI 对话与长期记忆   → data/memory.json，按浏览器隔离，互不可见',
  '  API Key            → data/config.json（自带密钥模式下不存这里）',
  '',
  '四、重要提醒',
  '',
  '  * 本站所有政策、分数线与院校数据均以江西省教育考试院',
  '    及各院校官网当年公告为准。AI 生成内容仅供参考。',
  '  * 需要 Node.js 18 或更高版本（官网 nodejs.org 下载）。',
  '',
  '祝上岸。',
  ''
].join('\n'), 'utf8');

console.log('分享版已生成：' + OUT);
console.log('复制文件数：' + count);
console.log('已排除：' + EXCLUDE_DIRS.join(', ') + ' / ' + EXCLUDE_FILES.join(', '));
console.log('data/ 已重置为无 Key 的干净状态');
