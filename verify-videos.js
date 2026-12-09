/* 校验 videos.js 中所有 BV 号在 B 站真实可访问，并核对标题 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const vm = require('vm');

const sandbox = { console, Date, Math, JSON };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('assets/js/videos.js', 'utf8'), sandbox);
const V = sandbox.window.VIDEOS;

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  const all = V.ENGLISH.concat(V.MATH);
  let bad = 0;

  for (const v of all) {
    const url = 'https://www.bilibili.com/video/' + v.bv;
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(2200);
      const info = await page.evaluate(() => {
        const t = document.querySelector('h1.video-title') ||
          document.querySelector('h1[title]') ||
          document.querySelector('title');
        const body = document.body.innerText;
        // 精确判断：真正的 404 页会出现"视频不存在/稿件不可见/哎呀出错了"
        const is404 = /视频不存在|稿件不可见|哎呀出错了|访问的页面不存在/.test(body.slice(0, 800));
        return {
          title: (t && (t.getAttribute('title') || t.textContent) || '').trim(),
          is404
        };
      });
      if (info.is404 || !info.title) {
        console.log('✗ ' + v.bv + '  无法访问 — ' + info.title);
        bad++;
      } else {
        console.log('✓ ' + v.bv + '  ' + info.title.slice(0, 60));
      }
    } catch (e) {
      console.log('✗ ' + v.bv + '  ' + e.message.split('\n')[0]);
      bad++;
    }
  }

  console.log('\n共 ' + all.length + ' 条，失效 ' + bad + ' 条');
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
