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
