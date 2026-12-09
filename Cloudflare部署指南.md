# Cloudflare 部署指南（免备案、免服务器）

**实测记录（2026-12-09）**：本地 Node 服务 + Cloudflare Tunnel，公网访问 HTTP 200，SSE 流式逐字输出正常，管理员鉴权生效，IP 维度配额取到真实公网 IP。全部通过。

---

## 一、方案对比：为什么选 Cloudflare Tunnel

| | 传统云服务器 + Nginx | **Cloudflare Tunnel** |
|---|---|---|
| 服务器 | 要买，¥50-80/月 | **不要，你的电脑就是服务器** |
| ICP 备案 | **必须，7-20 个工作日** | **不需要** |
| HTTPS 证书 | 申请 + 续期 | **自动** |
| 域名 | 任何注册商都行 | **在 Cloudflare 买，成本价无加价** |
| 抗攻击 | 自己扛 | **Cloudflare 挡在前面** |
| 断电风险 | 云厂商保障 | **你电脑关了就断** ⚠️ |

**适合你现在的阶段**（还没买服务器、想快点上线给人用）。等用户量上来了、你想 7×24 稳定运行，再把同一套代码搬到云服务器上跑，cloudflared 换成指向服务器 IP 即可。

---

## 二、两条路

### 路线 A · 快速隧道（5 分钟，现在就能用）

**不需要账号、不需要域名**，打开就有公网网址。

双击 **`启动隧道.bat`**，等浏览器自动打开。

**局限（必须知道）**：

- 网址随机，**每次重启都变**（形如 `xxx-yyy-zzz.trycloudflare.com`）
- **有严格限流**。Cloudflare 对无账号隧道按 IP 限流，实测连续申请会返回 `429`
  - 启动器已内置自动重试（最多 6 次，每次间隔 20 秒）
  - 限流严重时会失败，此时**必须走路线 B**
- 无可用性保证，Cloudflare 官方明确说这是「试用性质」

**用途**：临时演示、给几个同学试一下、验证部署是否正常。

### 路线 B · 命名隧道（正式方案，固定域名）

**需要 Cloudflare 账号 + 一个托管在 Cloudflare 的域名。**

**买域名的建议**：直接在 **Cloudflare Registrar** 买（<https://domains.cloudflare.com/>），**成本价、不加价**，比阿里云/腾讯云便宜，而且自带免费 DNS/CDN/WAF。`.com` 大约 ¥70-85/年。

---

## 三、路线 B 完整步骤

### 1. 注册 Cloudflare 账号并买域名

1. <https://dash.cloudflare.com/> 注册（免费）
2. <https://domains.cloudflare.com/> 搜你的域名，.com 约 ¥70-85/年
3. 买完后，在 Cloudflare 控制台的 **Websites → Add a site** 添加该域名
   - 免费计划选 **Free**
   - DNS 扫描让它慢慢扫，或选 **Skip**（不影响，后面手动指 CNAME 也行）

### 2. 一次性配置隧道

```bash
cd D:\App\benben\zsb-study
node cloudflare-setup.js 你的域名.com
```

脚本会依次做四件事：

1. **登录 Cloudflare** —— 弹出浏览器，复制授权码粘贴回去
2. **创建隧道** `zsb-study`
3. **把域名指向隧道** —— 自动加一条 CNAME 记录
4. **写好 `~/.cloudflared/config.yml`**

**登录这一步需要你自己操作**（浏览器授权），脚本会等在那里。

### 3. 启动

双击 **`启动隧道-正式域名.bat`**，或命令行：

```bash
node tunnel.js --named
```

公网地址就是 `https://你的域名.com`。

### 4. 收紧跨域 + 开公共额度

打开网站 → 右下角「随安风铃」→ ⚙：

1. **粘贴管理员令牌**（在 `data/config.json` 的 `adminToken` 字段，或 `node tunnel.js` 的启动日志里）
2. 点「验证」解锁
3. 模型 ID 填 `deepseek-v4-1-flash-261017`（性价比最优，详见 `公网部署指南.md`）
4. 打开「开启公共额度」，设每人每天次数
5. **自定义端点留空**

> `corsOrigin` 改成你的域名可以收紧跨域。通过隧道访问时是同源请求，不收紧也能正常工作；建议还是改。

---

## 四、上线前必检

```bash
node check-public-ready.js https://你的域名.com
```

八项检查全过再上线。本机实测 **7 通过 / 4 注意 / 0 风险**。

| 注意项 | 说明 |
|---|---|
| HTTPS | 通过隧道访问公网地址就是 HTTPS，已自动配好 |
| CORS 为 `*` | 建议改成你的域名 |
| config.json 存着 Key | 本机记得 `chmod 600`（Windows 无此概念，注意别把 `data/` 分享出去） |

---

## 五、隧道下的安全要点

### 管理员令牌只能在服务器本机取

```
公网：http://你的域名/api/admin/token        →  403「只能在服务器本机查看管理员令牌」
本机：http://127.0.0.1:8899/api/admin/token  →  返回令牌
```

这是设计如此：隧道进来的请求带的是**你的公网 IP**，不是 127.0.0.1，所以判定为"外部请求"。

### IP 维度配额正常工作

Cloudflare 会传 `CF-Connecting-IP` 头，服务端优先取它。所以配额按**访客真实公网 IP** 计数，改 `clientId` 绕不过去。

### CORS 白名单

已放行 `Content-Type, X-Client-Id, X-Admin-Token` 三个头。少一个浏览器预检就会失败。

---

## 六、常见问题

**Q: 快速隧道一直报 429**
Cloudflare 对无账号隧道按 IP 限流，等几分钟再试，或直接走路线 B。启动器已自动重试 6 次。

**Q: AI 回复要等很久才出现**
Cloudflare 不缓冲 SSE，实测逐字输出正常（2.8 秒完整返回）。如果慢，是模型响应慢或你本地网络的问题。

**Q: 会不会有 100 秒超时**
Cloudflare 对单个请求有 100 秒读超时，但 SSE 是持续输出的，每来一块数据就重置计时器。只要模型 100 秒内吐出第一个字就没问题。

**Q: 我的电脑关了网站就下线**
对，隧道依赖你的电脑 7×24 运行。要稳定就搬到云服务器。

**Q: 大陆访问慢吗**
Cloudflare 免费线路在大陆会绕到香港/日本/美国，延迟约 **150-300ms**。能用，但比国内服务器慢。对这个站点（文字为主、API 转发）影响不大。

**Q: 会被攻击吗**
Cloudflare 挡在前面，常见的扫描和 CC 攻击会被自动缓解。但**应用层逻辑仍要靠你自己的配额** —— 这就是双维度配额存在的原因。

---

## 七、什么时候该搬到云服务器

| 信号 | 该搬了 |
|---|---|
| 同学反馈打不开 | 你的电脑睡了就断 |
| 访问量明显上来 | 隧道虽不限流，但带宽走你本机上行 |
| 需要固定 HTTPS 域名 + 备案 | 国内服务器 + ICP 备案 |

搬迁很简单：**代码不变**，服务器上装 cloudflared 指向 `http://127.0.0.1:8899` 即可，或者直接用 Nginx + Let'\''s Encrypt（见 `公网部署指南.md`）。

---

## 八、命令速查

```bash
# 快速隧道（随机网址）
node tunnel.js

# 命名隧道（固定域名）
node tunnel.js --named

# 一次性配置命名隧道
node cloudflare-setup.js 你的域名.com

# 上线自检
node check-public-ready.js https://你的域名.com

# 查看隧道状态
cloudflared tunnel list
cloudflared tunnel info zsb-study
```
