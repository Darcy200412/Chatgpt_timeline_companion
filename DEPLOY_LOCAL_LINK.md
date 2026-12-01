# 本地链接导入版部署步骤

1. 先在当前旧版 Timeline Companion 页面点击「备份」，保存本地 JSON 备份。
2. 解压本升级包。
3. 将 `chatgpt-timeline-companion` 目录中的全部前端文件上传到原 GitHub 仓库根目录，覆盖同名文件。包括 `index.html`、`styles.css`、`app.js`、`sw.js`、`README.md`，其他文件也可以一并覆盖为同版。
4. 不需要部署 `cloudflare-worker`，本版本没有代理目录，也不需要 Node.js、Cloudflare、API Token。
5. 等 GitHub Pages 发布完成后，在 iPad Safari 打开原网站并刷新。若主屏幕 PWA 仍显示旧版本，先从 Safari 打开网址刷新，再关闭并重开主屏幕应用。
6. 使用「添加分享链接」：在 ChatGPT 打开分享链接并复制对话正文，再粘贴到本地导入框。
7. 旧版 IndexedDB 数据保存在同一网站 origin 下，正常情况下更新网页不会删除它；仍建议先备份。
