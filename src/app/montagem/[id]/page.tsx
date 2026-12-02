import { notFound } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, productions, scripts } from "@/db";
import type { GeneratedScript } from "@/lib/claude";
import type { Scene } from "@/lib/production";
import type { Word } from "@/lib/elevenlabs";
import { approveProduction } from "@/app/actions";
import { Player } from "@/components/Player";
import { Submit } from "@/components/Submit";
import { STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p] = await db.select().from(productions).where(eq(productions.id, Number(id)));
  if (!p) notFound();
  const [s] = await db.select().from(scripts).where(eq(scripts.id, p.scriptId));
  const c = s?.content as GeneratedScript | undefined;
  const hook = c?.hooks[p.hookIndex];
  const scenes = (p.scenes ?? []) as Scene[];

  return (
    <div>
      <h1>{c?.title ?? `Vídeo #${p.id}`}</h1>
      <p className="sub">
        Status: <span className="text-accent">{STATUS_LABEL[p.status] ?? p.status}</span> ·{" "}
        <Link href={`/roteiros/${p.scriptId}`} className="underline">ver roteiro</Link>
      </p>
      {p.error && <div className="card mb-4 border-red-500/50 text-sm text-red-300">Erro: {p.error}</div>}

      <div className="grid grid-cols-[auto_1fr] gap-8">
        {p.audioUrl && (
          <Player
            audioUrl={p.audioUrl}
            words={(p.words ?? []) as Word[]}
            scenes={scenes}
            aspect={p.aspect}
            hookText={hook?.onScreenText}
          />
        )}
        <div className="space-y-4">
          {p.videoUrl && (
            <div className="card">
              <div className="label">Vídeo final (MP4)</div>
              <a href={p.videoUrl} className="btn" download>Baixar vídeo</a>
            </div>
          )}
          {["voiced", "failed"].includes(p.status) && p.audioUrl && (
            <form action={approveProduction} className="card space-y-3">
              <input type="hidden" name="id" value={p.id} />
              <div className="font-semibold">Aprovar</div>
              <p className="text-sm text-muted">
                Ao aprovar, o vídeo entra na fila e o robô de render gera o MP4 final com legenda queimada (em até ~15 min).
              </p>
              <div>
                <label className="label">Agendar postagem (opcional)</label>
                <input type="datetime-local" name="scheduledFor" className="input" />
              </div>
              <Submit>APROVAR</Submit>
            </form>
          )}
          <div className="card text-sm">
            <div className="label">Cenas</div>
            <ol className="space-y-2">
              {scenes.map((sc, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-24 shrink-0 font-mono text-muted">
                    {sc.start.toFixed(1)}–{sc.end.toFixed(1)}s
                  </span>
                  <span className="tag h-fit">{sc.role}</span>
                  <span className="flex-1">{sc.narration}</span>
                  {sc.credit && <span className="text-xs text-muted">{sc.credit}</span>}
                </li>
              ))}
            </ol>
          </div>
          {c && (
            <div className="card text-sm">
              <div className="label">Legenda do post</div>
              <p className="whitespace-pre-wrap">{c.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
