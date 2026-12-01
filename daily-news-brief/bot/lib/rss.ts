export type Headline = {
  title: string;
  link: string;
  publishedAt: string | null;
  summary: string | null;
  sourceName: string;
  topic: string;
};

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).trim();
}

function tagContent(block: string, names: string[]): string | null {
  for (const name of names) {
    const re = new RegExp(
      `<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,
      "i",
    );
    const match = block.match(re);
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return null;
}

function linkFromBlock(block: string): string | null {
  const enclosed = tagContent(block, ["link", "id"]);
  if (enclosed && /^https?:\/\//i.test(enclosed)) return enclosed;

  const atom = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
  if (atom?.[1] && /^https?:\/\//i.test(atom[1])) return atom[1];

  const bare = block.match(/<link>([^<]+)<\/link>/i);
  if (bare?.[1] && /^https?:\/\//i.test(bare[1].trim())) return bare[1].trim();

  return null;
}

function parseBlocks(xml: string): string[] {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi);
  if (items?.length) return items;
  return xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
}

export function parseFeedXml(
  xml: string,
  meta: { sourceName: string; topic: string },
): Headline[] {
  const out: Headline[] = [];
  for (const block of parseBlocks(xml)) {
    const title = tagContent(block, ["title"]);
    const link = linkFromBlock(block);
    if (!title || !link) continue;

    const publishedRaw = tagContent(block, [
      "pubDate",
      "published",
      "updated",
      "dc:date",
    ]);
    const summaryRaw = tagContent(block, [
      "description",
      "summary",
      "content:encoded",
      "content",
    ]);

    out.push({
      title: stripTags(title).slice(0, 300),
      link,
      publishedAt: publishedRaw ? stripTags(publishedRaw).slice(0, 80) : null,
      summary: summaryRaw ? stripTags(summaryRaw).slice(0, 500) : null,
      sourceName: meta.sourceName,
      topic: meta.topic,
    });
  }
  return out;
}

export function withinLastHours(
  publishedAt: string | null,
  hours: number,
  nowMs = Date.now(),
): boolean {
  if (!publishedAt) return true;
  const ms = Date.parse(publishedAt);
  if (Number.isNaN(ms)) return true;
  return nowMs - ms <= hours * 60 * 60 * 1000;
}
