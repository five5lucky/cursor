import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description:
    "Scheduled briefing path fetches headlines then sends a Feishu card.",
  async test(t) {
    await t.send(
      [
        "请制作一份极简测试简报并发送到飞书。",
        "先调用 fetch_headlines（可只取 tech_ai，hours=24）。",
        "再调用 send_feishu_brief，title 用「每日新闻简报 · 测试」，",
        "markdownBody 写一两段占位中文即可。",
      ].join(" "),
    );
    t.succeeded();
    t.calledTool("fetch_headlines");
    t.calledTool("send_feishu_brief");
  },
});
