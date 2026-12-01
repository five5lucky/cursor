import { defineAgent } from "@grok/agent-sdk";
import { EGRESS_HOSTS } from "./lib/feeds.js";

export default defineAgent({
  name: "daily-news-brief",
  description:
    "每天制作简明中文新闻简报，并通过飞书自定义机器人推送给操作者。",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    egressDomains: [...EGRESS_HOSTS],
    secretNames: ["FEISHU_WEBHOOK_URL"],
  },
});
