export type NewsTopic =
  | "international"
  | "china"
  | "tech_ai"
  | "finance"
  | "society";

export type FeedSource = {
  topic: NewsTopic;
  name: string;
  url: string;
};

/** Curated public RSS/Atom feeds. Prefer wire services and major outlets. */
export const FEED_SOURCES: FeedSource[] = [
  {
    topic: "international",
    name: "BBC World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
  },
  {
    topic: "international",
    name: "NPR World",
    url: "https://feeds.npr.org/1004/rss.xml",
  },
  {
    topic: "china",
    name: "BBC Chinese",
    url: "https://feeds.bbci.co.uk/zhongwen/simp/rss.xml",
  },
  {
    topic: "china",
    name: "RFI 华语",
    url: "https://www.rfi.fr/cn/rss",
  },
  {
    topic: "tech_ai",
    name: "The Verge AI",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
  {
    topic: "tech_ai",
    name: "TechCrunch",
    url: "https://techcrunch.com/feed/",
  },
  {
    topic: "tech_ai",
    name: "Solidot",
    url: "https://www.solidot.org/index.rss",
  },
  {
    topic: "finance",
    name: "BBC Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
  },
  {
    topic: "finance",
    name: "CNBC Top News",
    url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",
  },
  {
    topic: "society",
    name: "BBC News",
    url: "https://feeds.bbci.co.uk/news/rss.xml",
  },
];

export const TOPIC_LABELS: Record<NewsTopic, string> = {
  international: "国际新闻与全球局势",
  china: "中国大陆新闻",
  tech_ai: "科技与人工智能",
  finance: "财经、股市与宏观经济",
  society: "社会热点与重大事件",
};

export const EGRESS_HOSTS = [
  "open.feishu.cn",
  "feeds.bbci.co.uk",
  "feeds.npr.org",
  "www.theverge.com",
  "techcrunch.com",
  "www.solidot.org",
  "www.cnbc.com",
  "www.rfi.fr",
] as const;
