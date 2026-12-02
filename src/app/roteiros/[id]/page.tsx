import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, scripts } from "@/db";
import type { GeneratedScript } from "@/lib/claude";
import { listVoices } from "@/lib/elevenlabs";
import { runProduction } from "@/app/actions";
import { Submit } from "@/components/Submit";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function ScriptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [s] = await db.select().from(scripts).where(eq(scripts.id, Number(id)));
  if (!s) notFound();
  const c = s.content as GeneratedScript;
  const voices = await listVoices().catch(() => []);
  const defaultVoice = process.env.ELEVENLABS_DEFAULT_VOICE_ID;

  return (
    <div>
      <h1>{c.title}</h1>
      <p className="sub">
        {s.topic} · {s.format === "short" ? "Short / Reel" : "Vídeo longo"} · ~{Math.round(c.estimatedSeconds)}s
      </p>
      <div className="grid grid-cols-[1fr_360px] gap-6">
        <div className="space-y-4">
          <div className="card">
            <div className="label">3 ganchos para teste</div>
            <ol className="space-y-3">
              {c.hooks.map((h, i) => (
                <li key={i} className="rounded-lg border border-line p-3">
                  <span className="tag">GANCHO {String.fromCharCode(65 + i)}</span>
                  <p className="mt-1 text-lg">“{h.text}”</p>
                  <p className="text-sm text-muted">Na tela: {h.onScreenText}</p>
                  <p className="mt-1 text-xs text-muted">Regras: {h.rulesApplied.join(" · ")}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="card">
            <div className="label">Cenas</div>
            <ol className="space-y-3 text-sm">
              {c.scenes.map((sc, i) => (
                <li key={i} className="grid grid-cols-[90px_1fr] gap-3 border-t border-line pt-3 first:border-0 first:pt-0">
                  <span className="tag h-fit text-center">{sc.role}</span>
                  <div>
                    <p>{sc.narration}</p>
                    <p className="mt-1 text-xs text-muted">🎬 {sc.visualPrompt}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="card text-sm">
            <div className="label">Legenda do post</div>
            <p className="whitespace-pre-wrap">{c.description}</p>
          </div>
        </div>

        <form action={runProduction} className="card h-fit space-y-4">
          <input type="hidden" name="scriptId" value={s.id} />
          <h2 className="font-semibold">Montar vídeo</h2>
          <div>
            <label className="label">Gancho</label>
            <select name="hookIndex" className="input">
              {c.hooks.map((_, i) => <option key={i} value={i}>Gancho {String.fromCharCode(65 + i)}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Voz (ElevenLabs)</label>
            {voices.length ? (
              <select name="voiceId" className="input" defaultValue={defaultVoice}>
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} {v.category === "cloned" ? "(clonada)" : ""}
                  </option>
                ))}
              </select>
            ) : (
              <input name="voiceId" className="input" placeholder="voice_id" defaultValue={defaultVoice} />
            )}
          </div>
          <div>
            <label className="label">Proporção</label>
            <select name="aspect" className="input" defaultValue={s.format === "long" ? "16:9" : "9:16"}>
              <option value="9:16">9:16 (Shorts / Reels / TikTok)</option>
              <option value="16:9">16:9 (YouTube)</option>
            </select>
          </div>
          <Submit pending="Narrando e montando (até 2 min)...">Gerar narração e montagem</Submit>
          <p className="text-xs text-muted">Para testar ganchos, monte o mesmo roteiro com o gancho A, B e C.</p>
        </form>
      </div>
    </div>
  );
}
