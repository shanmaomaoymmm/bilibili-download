# CDP 探测报告：B 站登录凭据有效期与自动续期策略

探测时间：2026-11-27　环境：Chrome 158（headless）+ Chrome DevTools Protocol（原生 WebSocket 客户端）。
原始抓包：`data/auth-cdp-probe.json`（运行时数据，不提交）；探测脚本：`scripts/probe-auth-cdp.mjs`。

> ⚠️ 探测时本机 `data/cookies.json` 已被清除，故 CDP 以**游客态**运行，能实证「未登录」路径与各端点存在性；登录态续期流程结合官方前端行为文档（bilibili-API-collect `docs/login/cookie_refresh.md`）给出，不冒险在真实账号上跑风控敏感接口。

## 1. 探测方法

1. `scripts/probe-auth-cdp.mjs` 用 headless Chrome 开启 `remote-debugging-port`，Node 22 原生 `WebSocket` 直连 CDP，无需 puppeteer/playwright 依赖。
2. `Network.enable` 后监听 `Network.responseReceivedExtraInfo`，从原始响应头取 `Set-Cookie`（含 `expires` / `Max-Age` / `HttpOnly` / `Secure` / `SameSite`）。
3. 页面上下文 `fetch(..., { credentials:'include' })` 探测 `nav`、`cookie/info`、`cookie/refresh`、`confirm/refresh` 等端点，并记录 `localStorage` 键名。

## 2. CDP 实测结果（游客态）

| 项 | 结果 |
|---|---|
| `x/web-interface/nav` | `code:-101`（账号未登录），`isLogin:false`，无 `Set-Cookie` 续期 |
| 首页 `Set-Cookie` | `buvid3=...; path=/; expires=Sat, 27 Nov 2027 ...; domain=.bilibili.com` —— 设备 Cookie **有效期 1 年**，非登录凭据 |
| `cookie/info` | HTTP 200，`{"code":-101,"message":"账号未登录","ttl":1}` —— **端点存在**，是刷新判定入口 |
| `cookie/refresh` | GET → 405 Method Not Allowed —— **端点存在但必须 POST** |
| `confirm/refresh` | GET → 405 —— **端点存在但必须 POST** |
| `localStorage` 键 | 游客态只有 `wbi_*` / `bmg_*` / 上报相关键，**无 `ac_time_value`**（即无 refresh_token） |

结论：B 站的续期端点确实存在且需要登录态 + POST；游客态拿不到任何可续期凭据。

## 3. 有效期策略

**登录 Cookie**（`SESSDATA` / `bili_jct` / `DedeUserID` / `DedeUserID__ckMd5` / `sid`）：

- 服务端签发时约 **6 个月有效期**（bilibili-API-collect）；部分资料按「30 天」描述，指的是网页端自动续期窗口而非绝对上限。**结论：绝对有效期以服务端 `Expires`/`Max-Age` 为准，通常数月；到期后接口返回 `-101`（未登录）或 `412`（风控）。**
- **服务端二次校验**：即使 Cookie 未到过期时间，异地登录、同账号多设备互踢、安全风控都可能让会话立即失效。因此**不能只看本地过期时间判断有效性必须调 `nav` 实测**。
- 设备 Cookie `buvid3` / `buvid4` 与登录无关，有效期约 1 年（CDP 实测），缺失只影响风控，不影响登录态。

## 4. 可否自动更新登录凭据

**可以，网页端就是这么做的，但本项目当前不具备条件。**

网页端把长效令牌 `refresh_token` 存在 `localStorage.ac_time_value`，用动态 iframe 静默续期。完整流程（5 步）：

1. `GET https://passport.bilibili.com/x/passport-login/web/cookie/info?csrf=<bili_jct>` → `data.refresh` 判定是否需要刷新；
2. 需要刷新时，取当前毫秒时间戳 `t`，拼 `refresh_{t}` 用 B 站 RSA 公钥做 **RSA-OAEP** 加密 → 转小写 hex = `CorrespondPath`；
3. `GET https://www.bilibili.com/correspond/<CorrespondPath>` → HTML 里 `#1-name` 节点取 `refresh_csrf`；
4. `POST https://passport.bilibili.com/x/passport-login/web/cookie/refresh`，参数 `csrf=<当前bili_jct> & refresh_csrf=<上步> & source=main_web & refresh_token=<ac_time_value>` → 下发**新 Cookie**（浏览器自动写入）并返回一个**新 refresh_token**；
5. `POST https://passport.bilibili.com/x/passport-login/web/confirm/refresh`，参数 `csrf=<新bili_jct> & refresh_token=<旧refresh_token>` → 确认并使旧令牌失效。

**为什么本项目不直接实现自动续期：**

- 本项目扫码登录走 `passport .../qrcode/poll`，响应 `Set-Cookie` 里只有 `SESSDATA/bili_jct/DedeUserID/...`，**不含 `ac_time_value`（refresh_token）**——网页端是在密码登录等流程里另存该值；二维码登录来源拿不到续期令牌。
- 续期依赖 RSA 公钥、加密 CorrespondPath、解析 HTML 取 refresh_csrf、iframe 触发等一连串 Web 前端机制，且属风控敏感接口（`cookie/refresh` 必须带完整登录态 POST），在 CLI 里复刻成本高、易触发 412。
- 因此**本项目的策略是：启动时实测登录态，失效则明确提醒重新扫码**，而不是静默续期。

## 5. 落地决策

1. `LoginState` 增加 `hasCredentials` 字段：本地是否存有 Cookie 文件。`isLogin=false && hasCredentials=true` 即「凭据失效」。
2. `getLoginState()` 用 `nav` 实测登录态，并结合 Cookie 文件存在性填充该字段。
3. GUI 启动时：`refreshLoginState()` 检测到失效 → 弹出提醒并打开扫码登录弹窗；用户主动退出登录（Cookie 已删）则 `hasCredentials=false`，不打扰。
4. 判断有效性**一律以 `nav` 实测为准**，不依赖本地 Cookie 的过期时间（服务端可提前使会话失效）。
