# daily-news-brief

每天 **08:00（Asia/Shanghai）** 生成简明中文新闻简报，并通过飞书自定义机器人推送给你。

## 飞书推送设置

1. 打开飞书，创建一个**仅自己可见**的会话（或私人群），添加「自定义机器人」。
2. 复制 Webhook 地址（形如 `https://open.feishu.cn/open-apis/bot/v2/hook/...`）。
3. 部署 agent 后设置密钥（不要把 URL 写进代码或提交到 git）：

```bash
npx @grok/agent-sdk@0.7.5 secret set daily-news-brief FEISHU_WEBHOOK_URL
# 按提示粘贴 Webhook URL
```

本地开发可在环境变量中设置同名变量。

## 本地检查

```bash
npx @grok/agent-sdk@0.7.5 validate --dir .
npx @grok/agent-sdk@0.7.5 info --dir . --json
npx @grok/agent-sdk@0.7.5 tool call fetch_headlines --dir . --input '{"topics":["tech_ai"],"hours":24,"perTopicLimit":5}'
npm run check
```

开发模式下定时任务不会自动触发，可手动：

```bash
curl -X POST http://127.0.0.1:3000/daily-news-brief/v1/dev/schedules/daily-brief
```

## 主题

国际 · 中国大陆 · 科技与 AI · 财经宏观 · 社会热点
