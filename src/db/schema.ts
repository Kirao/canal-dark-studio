import {
  pgTable, serial, text, integer, real, timestamp, jsonb, bigint,
} from "drizzle-orm/pg-core";

/** Cada busca feita no Buscador (tema/nicho digitado). */
export const searches = pgTable("searches", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  format: text("format").notNull().default("short"), // short | long | any
  region: text("region").notNull().default("BR"),
  resultCount: integer("result_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Vídeos de referência encontrados (YouTube), com a nota "x o normal". */
export const references = pgTable("references", {
  id: serial("id").primaryKey(),
  searchId: integer("search_id").references(() => searches.id, { onDelete: "set null" }),
  platform: text("platform").notNull().default("youtube"),
  externalId: text("external_id").notNull(),
  url: text("url").notNull(),
  title: text("title").notNull(),
  channelTitle: text("channel_title").notNull(),
  channelId: text("channel_id").notNull(),
  thumbnail: text("thumbnail"),
  views: bigint("views", { mode: "number" }).notNull().default(0),
  likes: bigint("likes", { mode: "number" }).notNull().default(0),
  comments: bigint("comments", { mode: "number" }).notNull().default(0),
  channelAvgViews: bigint("channel_avg_views", { mode: "number" }).notNull().default(0),
  outlierScore: real("outlier_score").notNull().default(0), // views / média do canal
  durationSec: integer("duration_sec").notNull().default(0),
  publishedAt: timestamp("published_at"),
  status: text("status").notNull().default("found"), // found | chosen | dismissed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Desmontagem: transcrição + cenas (gancho, passos, prova, chamada). */
export const breakdowns = pgTable("breakdowns", {
  id: serial("id").primaryKey(),
  referenceId: integer("reference_id").references(() => references.id, { onDelete: "cascade" }),
  sourceLabel: text("source_label").notNull(),
  transcript: text("transcript").notNull(),
  analysis: jsonb("analysis").notNull(), // BreakdownAnalysis
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Roteiros gerados pelo roteiro-máquina. */
export const scripts = pgTable("scripts", {
  id: serial("id").primaryKey(),
  breakdownId: integer("breakdown_id").references(() => breakdowns.id, { onDelete: "set null" }),
  topic: text("topic").notNull(),
  format: text("format").notNull().default("short"), // short | long
  language: text("language").notNull().default("pt-BR"),
  content: jsonb("content").notNull(), // GeneratedScript
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Produções: narração + cenas + legendas, prontas para revisar/aprovar/renderizar. */
export const productions = pgTable("productions", {
  id: serial("id").primaryKey(),
  scriptId: integer("script_id").references(() => scripts.id, { onDelete: "cascade" }).notNull(),
  hookIndex: integer("hook_index").notNull().default(0),
  voiceId: text("voice_id").notNull(),
  aspect: text("aspect").notNull().default("9:16"), // 9:16 | 16:9
  audioUrl: text("audio_url"),
  words: jsonb("words"), // { text, start, end }[]
  scenes: jsonb("scenes"), // { start, end, caption, mediaUrl, mediaType }[]
  status: text("status").notNull().default("draft"),
  // draft | voiced | approved | rendering | rendered | failed | scheduled | published
  videoUrl: text("video_url"),
  error: text("error"),
  scheduledFor: timestamp("scheduled_for"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
