/**
 * Buscador + Escolhidos usando a YouTube Data API v3 (oficial e gratuita, 10.000 unidades/dia).
 * Nota "x o normal" = views do vídeo / média de views por vídeo do canal.
 */
const API = "https://www.googleapis.com/youtube/v3";

export type FoundVideo = {
  externalId: string;
  url: string;
  title: string;
  channelTitle: string;
  channelId: string;
  thumbnail: string | null;
  views: number;
  likes: number;
  comments: number;
  channelAvgViews: number;
  outlierScore: number;
  durationSec: number;
  publishedAt: Date | null;
};

function key() {
  const k = process.env.YOUTUBE_API_KEY;
  if (!k) throw new Error("YOUTUBE_API_KEY não configurada. Veja o README.");
  return k;
}

async function yt<T>(path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams({ ...params, key: key() });
  const res = await fetch(`${API}/${path}?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`YouTube API ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export function parseIsoDuration(iso: string): number {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  const [, d, h, mi, s] = m.map((x) => Number(x ?? 0));
  return d * 86400 + h * 3600 + mi * 60 + s;
}

export async function searchViral(opts: {
  query: string;
  format: "short" | "long" | "any";
  region?: string;
  days?: number;
  max?: number;
}): Promise<FoundVideo[]> {
  const region = opts.region ?? "BR";
  const days = opts.days ?? 30;
  const publishedAfter = new Date(Date.now() - days * 86400_000).toISOString();

  const search = await yt<{ items: { id: { videoId: string } }[] }>("search", {
    part: "id",
    q: opts.query,
    type: "video",
    order: "viewCount",
    maxResults: String(opts.max ?? 50),
    regionCode: region,
    relevanceLanguage: region === "BR" ? "pt" : "en",
    publishedAfter,
    ...(opts.format === "short" ? { videoDuration: "short" } : {}),
    ...(opts.format === "long" ? { videoDuration: "medium" } : {}),
  });
  const ids = search.items.map((i) => i.id.videoId).filter(Boolean);
  if (!ids.length) return [];

  type V = {
    id: string;
    snippet: { title: string; channelTitle: string; channelId: string; publishedAt: string;
      thumbnails: Record<string, { url: string }> };
    statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
    contentDetails: { duration: string };
  };
  const vids = await yt<{ items: V[] }>("videos", {
    part: "snippet,statistics,contentDetails",
    id: ids.join(","),
  });

  const channelIds = [...new Set(vids.items.map((v) => v.snippet.channelId))];
  const avg = new Map<string, number>();
  for (let i = 0; i < channelIds.length; i += 50) {
    const ch = await yt<{ items: { id: string; statistics: { viewCount?: string; videoCount?: string } }[] }>(
      "channels",
      { part: "statistics", id: channelIds.slice(i, i + 50).join(",") },
    );
    for (const c of ch.items) {
      const views = Number(c.statistics.viewCount ?? 0);
      const count = Math.max(1, Number(c.statistics.videoCount ?? 1));
      avg.set(c.id, Math.round(views / count));
    }
  }

  return vids.items
    .map((v) => {
      const views = Number(v.statistics.viewCount ?? 0);
      const channelAvgViews = avg.get(v.snippet.channelId) ?? 0;
      const t = v.snippet.thumbnails;
      return {
        externalId: v.id,
        url: `https://www.youtube.com/watch?v=${v.id}`,
        title: v.snippet.title,
        channelTitle: v.snippet.channelTitle,
        channelId: v.snippet.channelId,
        thumbnail: (t.high ?? t.medium ?? t.default)?.url ?? null,
        views,
        likes: Number(v.statistics.likeCount ?? 0),
        comments: Number(v.statistics.commentCount ?? 0),
        channelAvgViews,
        outlierScore: channelAvgViews > 0 ? views / channelAvgViews : 0,
        durationSec: parseIsoDuration(v.contentDetails.duration),
        publishedAt: v.snippet.publishedAt ? new Date(v.snippet.publishedAt) : null,
      };
    })
    .sort((a, b) => b.outlierScore - a.outlierScore);
}

/** Tendências gerais do país (aba "Em alta"), útil quando não há tema digitado. */
export async function trendingTitles(region = "BR", max = 25): Promise<string[]> {
  const r = await yt<{ items: { snippet: { title: string } }[] }>("videos", {
    part: "snippet",
    chart: "mostPopular",
    regionCode: region,
    maxResults: String(max),
  });
  return r.items.map((i) => i.snippet.title);
}
