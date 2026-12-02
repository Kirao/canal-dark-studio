"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { put } from "@vercel/blob";
import { db, searches, references, breakdowns, scripts, productions } from "@/db";
import { searchViral, trendingTitles } from "@/lib/youtube";
import { analyzeReference, writeScript, suggestTopics, type BreakdownAnalysis, type GeneratedScript } from "@/lib/claude";
import { narrate, transcribeUrl } from "@/lib/elevenlabs";
import { findMedia } from "@/lib/media";
import { buildNarration, timeScenes, type Scene } from "@/lib/production";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/* 1. Buscador */
export async function runSearch(form: FormData) {
  const query = str(form, "query");
  if (!query) throw new Error("Digite um tema ou nicho.");
  const format = (str(form, "format") || "short") as "short" | "long" | "any";
  const days = Number(str(form, "days") || 30);
  const found = await searchViral({ query, format, days });
  const [s] = await db.insert(searches).values({ query, format, resultCount: found.length }).returning();
  if (found.length) {
    await db.insert(references).values(found.map((v) => ({ ...v, searchId: s.id })));
  }
  redirect(`/buscador?s=${s.id}`);
}

export async function ideasFromTrends(niche: string) {
  const trending = await trendingTitles("BR", 30);
  return suggestTopics(niche, trending);
}

/* 2. Escolhidos */
export async function setReferenceStatus(id: number, status: "chosen" | "dismissed" | "found") {
  await db.update(references).set({ status }).where(eq(references.id, id));
  revalidatePath("/buscador");
  revalidatePath("/escolhidos");
}

/* 3. Desmontagem */
export async function runBreakdown(form: FormData) {
  const referenceId = Number(str(form, "referenceId")) || null;
  let transcript = str(form, "transcript");
  const fileUrl = str(form, "fileUrl");
  let title = str(form, "title");

  const ref = referenceId
    ? (await db.select().from(references).where(eq(references.id, referenceId)))[0]
    : undefined;
  if (ref) title ||= ref.title;

  if (!transcript && fileUrl) transcript = await transcribeUrl(fileUrl);
  if (!transcript) throw new Error("Cole a transcrição ou envie o arquivo do vídeo.");

  const analysis = await analyzeReference({
    title: title || "Vídeo de referência",
    transcript,
    views: ref?.views,
    outlierScore: ref?.outlierScore,
  });
  const [b] = await db
    .insert(breakdowns)
    .values({ referenceId, sourceLabel: title || "Upload", transcript, analysis })
    .returning();
  redirect(`/desmontagem/${b.id}`);
}

/* 4. Roteiro-máquina */
export async function runScript(form: FormData) {
  const topic = str(form, "topic");
  if (!topic) throw new Error("Informe o tema do roteiro.");
  const format = (str(form, "format") || "short") as "short" | "long";
  const language = str(form, "language") || "pt-BR";
  const breakdownId = Number(str(form, "breakdownId")) || null;
  const extraNotes = str(form, "notes");

  const b = breakdownId ? (await db.select().from(breakdowns).where(eq(breakdowns.id, breakdownId)))[0] : undefined;
  const content = await writeScript({
    topic,
    format,
    language,
    breakdown: (b?.analysis as BreakdownAnalysis) ?? null,
    extraNotes,
  });
  const [s] = await db.insert(scripts).values({ topic, format, language, breakdownId, content }).returning();
  redirect(`/roteiros/${s.id}`);
}

/* 5. Montagem: voz + legenda palavra por palavra + visual por cena */
export async function runProduction(form: FormData) {
  const scriptId = Number(str(form, "scriptId"));
  const hookIndex = Number(str(form, "hookIndex") || 0);
  const voiceId = str(form, "voiceId") || process.env.ELEVENLABS_DEFAULT_VOICE_ID || "";
  if (!voiceId) throw new Error("Escolha uma voz.");
  const [s] = await db.select().from(scripts).where(eq(scripts.id, scriptId));
  if (!s) throw new Error("Roteiro não encontrado.");
  const aspect = (str(form, "aspect") || (s.format === "long" ? "16:9" : "9:16")) as "9:16" | "16:9";

  const [p] = await db
    .insert(productions)
    .values({ scriptId, hookIndex, voiceId, aspect, status: "draft" })
    .returning();

  try {
    const { scenes: rawScenes, text } = buildNarration(s.content as GeneratedScript, hookIndex);
    const { audio, words } = await narrate(text, voiceId);
    const blob = await put(`producoes/${p.id}/narracao.mp3`, audio, {
      access: "public",
      contentType: "audio/mpeg",
      addRandomSuffix: true,
    });
    const timed = timeScenes(rawScenes, words);
    const scenes: Scene[] = await Promise.all(
      timed.map(async (t) => {
        const m = await findMedia(t.keywords, aspect).catch(() => null);
        return { ...t, mediaUrl: m?.url ?? null, mediaType: m?.type ?? null, credit: m?.credit };
      }),
    );
    await db
      .update(productions)
      .set({ audioUrl: blob.url, words, scenes, status: "voiced", updatedAt: new Date() })
      .where(eq(productions.id, p.id));
  } catch (e) {
    await db
      .update(productions)
      .set({ status: "failed", error: (e as Error).message, updatedAt: new Date() })
      .where(eq(productions.id, p.id));
  }
  redirect(`/montagem/${p.id}`);
}

/* 6. Aprovar + Agenda */
export async function approveProduction(form: FormData) {
  const id = Number(str(form, "id"));
  const when = str(form, "scheduledFor");
  await db
    .update(productions)
    .set({ status: "approved", scheduledFor: when ? new Date(when) : null, updatedAt: new Date() })
    .where(eq(productions.id, id));
  revalidatePath(`/montagem/${id}`);
  revalidatePath("/agenda");
}

export async function setProductionStatus(id: number, status: string) {
  await db.update(productions).set({ status, updatedAt: new Date() }).where(eq(productions.id, id));
  revalidatePath(`/montagem/${id}`);
  revalidatePath("/agenda");
}
