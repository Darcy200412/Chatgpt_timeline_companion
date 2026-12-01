# ChatGPT Timeline Companion（iPad 本地版）

纯前端 PWA：手动导入 ChatGPT `conversations.json`，本地解析并保存到 IndexedDB。

## 功能
- 会话列表、按问题时间排序的时间轴
- 点击问题查看对应回答和本地规则摘要
- 完整问答阅读、搜索问题/回答/标题、收藏会话
- 导出本地 JSON 备份
- PWA 离线缓存

## 文件结构
`index.html`、`styles.css`、`parser.js`、`db.js`、`app.js`、`manifest.json`、`sw.js`、`icon.svg`、`sample-conversations.json`。

## iPad 安装：GitHub Pages
1. 在电脑解压 ZIP，将项目内所有文件上传到一个新的 GitHub 仓库根目录。
2. GitHub 仓库进入 Settings → Pages。
3. Build and deployment 选择 Deploy from a branch；Branch 选择 `main`，目录选择 `/ (root)`，保存。
4. 等待发布，取得 `https://用户名.github.io/仓库名/` 地址。
5. iPad 用 Safari 打开该 HTTPS 地址，点击分享 → 添加到主屏幕。
6. 从主屏幕打开 Timeline Companion。

PWA 需要 HTTPS（或 localhost）；不能依赖直接双击本地 `file://` 页面安装。GitHub Pages 只托管网页代码，不要把个人对话 JSON 上传到仓库。

## 导入 ChatGPT 数据
ChatGPT → Settings → Data Controls → Export Data，按邮件提示下载 ZIP。在 iPad 文件 App 解压，选择 `conversations.json`。回到本工具点击“导入 JSON”。

## 数据解析
解析器兼容常见 `mapping` + `current_node` 结构，并支持简单的 `messages[]` 结构。对于 mapping，沿 current_node 的 parent 链回溯当前分支并恢复顺序；若缺少链，则按 create_time 排序。提取 user 消息，并将其后、下一个 user 消息前的 assistant 文本合并为回答。

## 隐私与限制
- 不含远程 API、分析或广告；导入内容只写入当前浏览器 IndexedDB。
- 清除 Safari 网站数据可能删除本地数据，请定期使用“备份”。
- 本地摘要为规则提取前两句，不是 AI 摘要。
- 不会实时读取 ChatGPT 原生 iPad App，也不会自动同步；需重新导出并导入。
- 点击问题定位到本工具内的问答详情，不会跳转到 ChatGPT 原生 App 的消息位置。
- 不同浏览器、设备或网站域名的 IndexedDB 不共享。


## 新增：分享链接 + 本地处理
顶部新增「添加分享链接」。由于浏览器跨域安全策略，网页不能保证仅凭 ChatGPT 分享 URL 直接读取页面正文。本版本采用本地粘贴方案：
1. 在 ChatGPT 中打开公开分享链接。
2. 复制分享页面中的对话文本（尽量保留 User/ChatGPT 或 用户/助手角色标签）。
3. 在 Timeline Companion 点击「添加分享链接」，填写分享 URL、标题（可选）和复制的对话文本。
4. 点击「本地解析并导入」。文本解析、摘要和 IndexedDB 保存均在浏览器本地完成；该功能不会请求代理或外部 AI 服务。
仅支持 `https://chatgpt.com/share/...` 类型链接。普通私人 `/c/` 地址不支持。
当前文本解析器依赖角色标签识别轮次；如果复制出的文本不含角色标识，可能无法正确分段。时间戳若不在复制文本中则不会推断。

## 自动分享链接导入（Cloudflare Worker 版）

本次版本新增自动读取公开分享链接功能，支持 `chatgpt.com/share/<id>` 与 `chatgpt.com/s/t_<id>`。需要先部署 ZIP 根目录中的 `cloudflare-worker`，再在“添加分享链接”窗口填写 Worker 地址和访问令牌。详细步骤见 `DEPLOY_WORKER_IMPORT.md`。

注意：`/s/t_...` 可能只分享某个回答或部分内容，并不保证包含完整对话历史。Worker 会临时处理公开分享页面；导入数据保存到本地 IndexedDB。不要导入敏感分享。
