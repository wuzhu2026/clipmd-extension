# ClipMD 0.1.0

> 100% local, zero-`<all_urls>` Manifest V3 browser extension for Chrome, Edge, and Firefox. Select just the part of a web page or AI response you want, preview the Markdown locally, and copy it — **with zero persistent host permissions, zero background scripts, zero network requests, and zero telemetry**.

- **Microsoft Edge Add-ons (Live v0.1.0):** https://microsoftedge.microsoft.com/addons/detail/aiaenjfcoaeccfhanlfbpeklhofgjnno
- **Firefox Add-ons (Live v0.1.0):** https://addons.mozilla.org/en-US/firefox/addon/clipmd/
- **Landing page & live demo:** https://wuzhu2026.github.io/clipmd/
- **GitHub Release (Chrome/Edge & Firefox ZIPs + SHA-256):** https://github.com/wuzhu2026/clipmd-extension/releases/tag/v0.1.0
- **Privacy policy:** [PRIVACY.md](PRIVACY.md)

![ClipMD preview: select only what you need on a web page and copy clean Markdown locally](store-listing/screenshot-1-hero.png)

## Why ClipMD

Copying answers from ChatGPT, Claude, Gemini, or docs often breaks code fences, flattens tables, loses ordered list numbering, or pulls in hidden UI clutter — while many "copy to Markdown" extensions request `<all_urls>` permissions or break on every UI redesign.

ClipMD works straight on your **current DOM text selection**:

- **Minimal permissions only:** `activeTab`, `scripting`, and `clipboardWrite`. Runs only when you click the icon.
- **Preview before copying:** inspect the generated Markdown in the popup before writing to the clipboard; choose **Copy Markdown** or **Copy as plain text**.
- **Works across sites without brittle CSS selectors:** parses standard semantic HTML inside the selection and nearest ancestor tags (headings, fenced code blocks, ordered/unordered lists, links, inline formatting, simple GFM tables). Filters out hidden elements when generating Markdown.
- **Zero runtime dependencies & reproducible builds:** plain ES modules with offline packaging scripts for both Chrome/Edge and Firefox MV3.
- **Auditable in plain source:** no bundler, no minification, no background service worker — the shipped zip is ~15 KB (9 files including icons) with just **201 lines of plain JS** (`selection_to_md.js`: 166, `popup.js`: 35).

## Known Boundaries

Operates on normal DOM text selections in the main document. Does not recover raw model Markdown, CSS-generated content, cross-frame selections, or restricted browser pages. Tables use the first row as the GFM header without expanding merged cells.

## Load Locally

- **Chrome / Edge:** open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select this directory.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `manifest.json`.

## Development & Tests

Requires Node.js 24 (`jsdom` and `playwright` are dev-only dependencies for testing; runtime has zero dependencies):

```sh
npm ci
npm test
npm run build
npm run test:chrome
```

---

## 中文说明

在普通网页选中一段回答，点击 ClipMD 查看 Markdown 预览，再选择 **Copy Markdown** 或 **Copy as plain text**。改变选区后重新打开弹窗刷新。仅点击复制时写入剪贴板。

## 本地加载

- Chrome 在 `chrome://extensions` 打开开发者模式，选择「加载已解压的扩展程序」，指定本目录。
- Firefox 在 `about:debugging#/runtime/this-firefox` 选择「临时载入附加组件」，打开本目录的 `manifest.json`。

运行仅需 `manifest.json`、`src/` 和 `icons/`。无构建步骤，无网络请求、持久存储、常驻脚本或站点授权。

## 范围

处理主文档的普通 DOM 文本选区。按选区边界读取文本，从最近的语义标签恢复格式。局部列表以最近一层列表为起点。表格默认把第一行作为 GFM 表头，不展开合并单元格。无法还原模型原始 Markdown、CSS 生成内容、跨框架选区或浏览器受限页面。纯文本使用浏览器的选区字符串。

## 开发

使用 Node 24，依次运行 `npm ci` 与 `npm test`。jsdom 仅用于测试。运行 `npm run build` 可离线生成 Edge/Chrome 和 Firefox 两份 ZIP，无需安装依赖。使用 `web-ext lint --source-dir dist/clipmd-firefox.zip` 检查 Firefox 包。图标已随仓库提供，可用 `node scripts/icons.mjs` 重新生成。

`selectionToMd(fragment, { baseURL, ancestors })` 接受已解析的 DOM 节点或 DocumentFragment。可选的 ancestors 为由近到远的祖先元素数组。弹窗使用同一函数处理注入脚本返回的纯数据快照。

### Chrome E2E

运行 `npm run test:chrome`，默认使用 macOS 的 Google Chrome。也可指定宿主机 Chrome for Testing，例如：

```sh
CHROME_BIN=/path/to/chrome-headless-shell CHROME_SINGLE_PROCESS=1 npm run test:chrome
```

单进程选项用于无法启动多进程 Chrome 的环境。测试使用临时配置和本地拦截的页面，会改写浏览器剪贴板。Playwright 仅作开发依赖，不下载浏览器。

测试加载实际弹窗页面和模块，用 CDP 隔离世界执行弹窗传入的选区函数。Headless Shell 无扩展服务，测试桥接了 tab 查询和 scripting 调度，未覆盖工具栏点击、activeTab 授权或原生扩展安装。每组检查 Markdown 预览及两个复制按钮的 Clipboard API 回读，另检查拒绝写入后的手动复制提示。纯文本按 Chrome 原生选区字符串比较，隐藏元素过滤只用于 Markdown。
