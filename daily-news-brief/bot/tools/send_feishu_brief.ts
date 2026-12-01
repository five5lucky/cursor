import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const MAX_MARKDOWN_CHARS = 12_000;

type SendResult = {
  ok: boolean;
  status: number | null;
  truncated: boolean;
  title: string;
  detail: string;
};

function webhookUrl(): string | null {
  const value = process.env.FEISHU_WEBHOOK_URL?.trim();
  return value && value.length > 0 ? value : null;
}

function buildCard(title: string, markdown: string) {
  return {
    msg_type: "interactive",
    card: {
      config: { wide_screen_mode: true },
      header: {
        template: "blue",
        title: {
          tag: "plain_text",
          content: title.slice(0, 80),
        },
      },
      elements: [
        {
          tag: "div",
          text: {
            tag: "lark_md",
            content: markdown,
          },
        },
        {
          tag: "note",
          elements: [
            {
              tag: "plain_text",
              content: "信息可能持续更新；请以原始来源为准。",
            },
          ],
        },
      ],
    },
  };
}

export default defineTool({
  description: prompt`
    Send the finished Chinese news brief to the operator via a Feishu custom-bot webhook.
    Call this once per run after drafting the brief. Always send, even when coverage is thin.
    Pass Feishu lark_md markdown in markdownBody.
  `,
  effect: "write",
  inputSchema: z.object({
    title: z
      .string()
      .min(1)
      .max(80)
      .describe("Card title, e.g. 每日新闻简报 · 2026-12-01 (Asia/Shanghai)"),
    markdownBody: z
      .string()
      .min(1)
      .describe("Briefing body in Feishu lark_md. Group by topic with headings."),
  }),
  dryRunResult: ({ title }) => ({
    ok: true,
    status: null,
    truncated: false,
    title,
    detail: "dry-run: Feishu webhook not called",
  }),
  async execute({ title, markdownBody }): Promise<SendResult> {
    const url = webhookUrl();
    if (!url) {
      return {
        ok: false,
        status: null,
        truncated: false,
        title,
        detail:
          "FEISHU_WEBHOOK_URL is not set. Create a Feishu custom bot webhook and set the secret.",
      };
    }

    let body = markdownBody.trim();
    let truncated = false;
    if (body.length > MAX_MARKDOWN_CHARS) {
      body = `${body.slice(0, MAX_MARKDOWN_CHARS)}\n\n…（内容过长已截断）`;
      truncated = true;
    }

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(buildCard(title, body)),
        signal: AbortSignal.timeout(15_000),
      });
      const text = await res.text();
      let feishuOk = res.ok;
      let detail = text.slice(0, 500);
      try {
        const parsed = JSON.parse(text) as { code?: number; msg?: string };
        if (typeof parsed.code === "number") {
          feishuOk = parsed.code === 0;
          detail = parsed.msg ?? detail;
        }
      } catch {
        // non-JSON body; keep raw detail
      }

      return {
        ok: feishuOk,
        status: res.status,
        truncated,
        title,
        detail,
      };
    } catch (err) {
      return {
        ok: false,
        status: null,
        truncated,
        title,
        detail: err instanceof Error ? err.message : String(err),
      };
    }
  },
});
