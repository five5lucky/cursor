import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { FEED_SOURCES, type NewsTopic } from "../lib/feeds.js";
import { parseFeedXml, withinLastHours, type Headline } from "../lib/rss.js";

const topicSchema = z.enum([
  "international",
  "china",
  "tech_ai",
  "finance",
  "society",
]);

type FetchResult = {
  fetchedAt: string;
  hours: number;
  perTopicLimit: number;
  headlines: Headline[];
  feedErrors: { sourceName: string; topic: string; error: string }[];
};

async function loadFeed(
  url: string,
): Promise<{ ok: true; xml: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        "User-Agent": "DailyNewsBrief/1.0 (+https://cursor.com; RSS reader)",
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const xml = await res.text();
    if (!/<rss[\s>]|<feed[\s>]/i.test(xml)) {
      return { ok: false, error: "response is not RSS/Atom XML" };
    }
    return { ok: true, xml };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export default defineTool({
  description: prompt`
    Fetch recent headlines from curated public RSS/Atom feeds.
    Use this before drafting the Chinese news brief.
    Prefer the past 24 hours; each item includes title, link, publishedAt, summary, source, and topic.
  `,
  effect: "read",
  inputSchema: z.object({
    topics: z
      .array(topicSchema)
      .min(1)
      .optional()
      .describe("Subset of topics. Defaults to all five briefing topics."),
    hours: z
      .number()
      .int()
      .min(6)
      .max(72)
      .optional()
      .describe("Lookback window in hours. Default 24."),
    perTopicLimit: z
      .number()
      .int()
      .min(3)
      .max(20)
      .optional()
      .describe("Max headlines kept per topic after filtering. Default 8."),
  }),
  async execute({ topics, hours, perTopicLimit }): Promise<FetchResult> {
    const selected = (topics ?? [
      "international",
      "china",
      "tech_ai",
      "finance",
      "society",
    ]) as NewsTopic[];
    const windowHours = hours ?? 24;
    const limit = perTopicLimit ?? 8;
    const sources = FEED_SOURCES.filter((s) => selected.includes(s.topic));

    const feedErrors: FetchResult["feedErrors"] = [];
    const byTopic = new Map<string, Headline[]>();

    await Promise.all(
      sources.map(async (source) => {
        const loaded = await loadFeed(source.url);
        if (!loaded.ok) {
          feedErrors.push({
            sourceName: source.name,
            topic: source.topic,
            error: loaded.error,
          });
          return;
        }
        const items = parseFeedXml(loaded.xml, {
          sourceName: source.name,
          topic: source.topic,
        }).filter((item) => withinLastHours(item.publishedAt, windowHours));

        const bucket = byTopic.get(source.topic) ?? [];
        bucket.push(...items);
        byTopic.set(source.topic, bucket);
      }),
    );

    const headlines: Headline[] = [];
    for (const topic of selected) {
      const items = byTopic.get(topic) ?? [];
      const seen = new Set<string>();
      const deduped: Headline[] = [];
      for (const item of items) {
        const key = item.link.replace(/\/$/, "").toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push(item);
      }
      deduped.sort((a, b) => {
        const am = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const bm = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        return (Number.isNaN(bm) ? 0 : bm) - (Number.isNaN(am) ? 0 : am);
      });
      headlines.push(...deduped.slice(0, limit));
    }

    return {
      fetchedAt: new Date().toISOString(),
      hours: windowHours,
      perTopicLimit: limit,
      headlines,
      feedErrors,
    };
  },
});
