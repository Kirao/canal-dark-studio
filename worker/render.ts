/**
 * Robô de render: pega vídeos APROVADOS no banco, monta o MP4 final com FFmpeg
 * (visual por cena + narração + legenda palavra por palavra queimada) e sobe para o Vercel Blob.
 *
 * Roda no GitHub Actions a cada 15 min (ver .github/workflows/render.yml) ou localmente:
 *   npm run render            # processa a fila
 *   npm run render -- 12      # renderiza só o vídeo #12
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { put } from "@vercel/blob";
import { db, productions, scripts } from "../src/db";
import type { Scene } from "../src/lib/production";
import type { Word } from "../src/lib/elevenlabs";
import type { GeneratedScript } from "../src/lib/claude";

const ff = (args: string[]) => execFileSync("ffmpeg", ["-y", "-v", "error", ...args], { stdio: "inherit" });

async function download(url: string, path: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download ${url}: ${r.status}`);
  writeFileSync(path, Buffer.from(await r.arrayBuffer()));
}

const assTime = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${sec.toFixed(2).padStart(5, "0")}`;
};
const esc = (t: string) => t.replace(/[{}\\]/g, "").toUpperCase();

export function buildAss(words: Word[], W: number, H: number, hookText?: string) {
  const fontSize = Math.round(W * 0.085);
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,${fontSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,${Math.round(fontSize / 9)},3,2,40,40,${Math.round(H * 0.26)},1
Style: Hook,DejaVu Sans,${Math.round(fontSize * 0.8)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,${Math.round(fontSize / 10)},3,8,50,50,${Math.round(H * 0.08)},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines: string[] = [];
  if (hookText) lines.push(`Dialogue: 1,${assTime(0)},${assTime(2.5)},Hook,,0,0,0,,${esc(hookText)}`);
  words.forEach((w, i) => {
    const g = i - (i % 3);
    const group = words.slice(g, g + 3);
    const end = words[i + 1] ? words[i + 1].start : w.end + 0.3;
    const text = group
      .map((x, j) => (g + j === i ? `{\\c&H1A6AFF&}${esc(x.text)}{\\c&HFFFFFF&}` : esc(x.text)))
      .join(" ");
    lines.push(`Dialogue: 0,${assTime(w.start)},${assTime(Math.max(end, w.start + 0.05))},Cap,,0,0,0,,${text}`);
  });
  return header + lines.join("\n") + "\n";
}

async function render(id: number) {
  const [p] = await db.select().from(productions).where(eq(productions.id, id));
  if (!p?.audioUrl) throw new Error(`Vídeo #${id} sem narração`);
  const [s] = await db.select().from(scripts).where(eq(scripts.id, p.scriptId));
  const hook = (s?.content as GeneratedScript | undefined)?.hooks[p.hookIndex];
  const scenes = (p.scenes ?? []) as Scene[];
  const words = (p.words ?? []) as Word[];
  const [W, H] = p.aspect === "9:16" ? [1080, 1920] : [1920, 1080];

  await db.update(productions).set({ status: "rendering", error: null, updatedAt: new Date() }).where(eq(productions.id, id));
  const dir = mkdtempSync(join(tmpdir(), `render-${id}-`));
  try {
    const audio = join(dir, "voz.mp3");
    await download(p.audioUrl, audio);

    const fit = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=30,format=yuv420p`;
    const parts: string[] = [];
    for (const [i, sc] of scenes.entries()) {
      const d = Math.max(0.3, sc.end - sc.start).toFixed(3);
      const out = join(dir, `cena${i}.mp4`);
      if (sc.mediaUrl) {
        const src = join(dir, `src${i}${sc.mediaType === "video" ? ".mp4" : ".jpg"}`);
        await download(sc.mediaUrl, src);
        if (sc.mediaType === "video") {
          ff(["-stream_loop", "-1", "-i", src, "-t", d, "-an", "-vf", fit, "-c:v", "libx264", "-preset", "veryfast", out]);
        } else {
          // zoom lento (efeito Ken Burns)
          const frames = Math.ceil(Number(d) * 30);
          ff(["-loop", "1", "-i", src, "-t", d, "-vf",
            `scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},zoompan=z='min(zoom+0.0008,1.15)':d=${frames}:s=${W}x${H}:fps=30,format=yuv420p`,
            "-c:v", "libx264", "-preset", "veryfast", out]);
        }
      } else {
        ff(["-f", "lavfi", "-i", `color=c=0x0b0a09:s=${W}x${H}:r=30`, "-t", d, "-c:v", "libx264", "-pix_fmt", "yuv420p", out]);
      }
      parts.push(out);
    }

    const list = join(dir, "lista.txt");
    writeFileSync(list, parts.map((x) => `file '${x}'`).join("\n"));
    const ass = join(dir, "legenda.ass");
    writeFileSync(ass, buildAss(words, W, H, hook?.onScreenText));
    const final = join(dir, "final.mp4");
    ff(["-f", "concat", "-safe", "0", "-i", list, "-i", audio,
      "-vf", `ass=${ass}`, "-map", "0:v", "-map", "1:a",
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "192k",
      "-shortest", "-movflags", "+faststart", final]);

    const blob = await put(`producoes/${id}/video-${p.aspect.replace(":", "x")}.mp4`, readFileSync(final), {
      access: "public",
      contentType: "video/mp4",
      addRandomSuffix: true,
    });
    await db
      .update(productions)
      .set({ status: p.scheduledFor ? "scheduled" : "rendered", videoUrl: blob.url, updatedAt: new Date() })
      .where(eq(productions.id, id));
    console.log(`✓ Vídeo #${id}: ${blob.url}`);
  } catch (e) {
    await db
      .update(productions)
      .set({ status: "failed", error: `Render: ${(e as Error).message}`, updatedAt: new Date() })
      .where(eq(productions.id, id));
    console.error(`✗ Vídeo #${id}:`, e);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  const only = Number(process.argv[2]);
  const ids = only
    ? [only]
    : (await db.select({ id: productions.id }).from(productions).where(eq(productions.status, "approved"))).map((r) => r.id);
  if (!ids.length) console.log("Fila vazia.");
  for (const id of ids) await render(id);
  process.exit(0);
}

if (process.argv[1]?.endsWith("render.ts")) main();
