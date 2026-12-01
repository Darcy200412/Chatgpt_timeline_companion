# 自动分享链接导入版部署说明

本版本需要先部署 `../cloudflare-worker` 中的 Worker，再更新 GitHub Pages 前端。

1. 先备份 Timeline 页面中的数据（点击“备份”）。
2. 在电脑安装 Node.js 20+。
3. 解压 ZIP，进入 `cloudflare-worker` 目录，运行 `npm install`。
4. 运行 `npx wrangler login` 登录 Cloudflare。
5. 运行 `npx wrangler secret put API_TOKEN`，设置随机长令牌。
6. 运行 `npx wrangler deploy`，复制部署得到的 `workers.dev` 地址。
7. 将 `chatgpt-timeline-companion` 文件夹内的前端文件上传到 GitHub 仓库根目录，覆盖同名文件；不要上传 `cloudflare-worker` 到 Pages 根目录。
8. 在 iPad Safari 打开 Timeline，进入“添加分享链接”，填写分享 URL、Worker 地址和 API_TOKEN，点击“自动获取并导入”。

支持 `/share/<id>` 和 `/s/t_<id>`。其中 `/s/t_...` 可能只含一条消息或部分上下文，会在导入时标记为分享片段。若页面结构或分享权限导致 Worker 无法提取，会显示错误信息。

Worker 地址和令牌只保存在当前浏览器 localStorage。请勿在公共设备保存令牌。Worker 会在请求期间处理分享页内容；导入数据随后保存在当前设备 IndexedDB。
