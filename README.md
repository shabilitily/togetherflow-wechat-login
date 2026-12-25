# 一起推进微信登录后端

这是一个不依赖第三方框架的 Node.js 18 后端。它不会把 AppSecret 放进 Flutter，而是在服务器端用环境变量换取微信用户信息。

## 本地运行

1. 复制 `.env.example` 为 `.env`，填写 AppID、新生成的 AppSecret 和随机 `TOKEN_SECRET`。
2. 在命令行设置环境变量后运行 `npm start`（不要把 `.env` 提交到 Git）。
3. 健康检查：`GET http://localhost:8787/health`。
4. 登录接口：`POST /api/auth/wechat/login`，请求体 `{ "code": "微信SDK返回的code" }`。

部署到 Render、Railway 或 Cloudflare Worker 后，把公开 HTTPS 地址配置到 Flutter 的 API_BASE_URL，再重新打包 APK。
