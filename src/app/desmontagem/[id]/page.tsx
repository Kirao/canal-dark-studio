import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, breakdowns } from "@/db";
import type { BreakdownAnalysis } from "@/lib/claude";
import { runScript } from "@/app/actions";
import { Submit } from "@/components/Submit";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function BreakdownPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [b] = await db.select().from(breakdowns).where(eq(breakdowns.id, Number(id)));
  if (!b) notFound();
  const a = b.analysis as BreakdownAnalysis;

  return (
    <div>
      <h1>{b.sourceLabel}</h1>
      <p className="sub">Nicho: {a.niche}</p>
      <div className="grid grid-cols-[1fr_380px] gap-6">
        <div className="space-y-4">
          <div className="card">
            <span className="tag">GANCHO · {a.hook.type}</span>
            <p className="mt-2 text-lg">“{a.hook.text}”</p>
            <p className="mt-1 text-sm text-muted">{a.hook.whyItWorks}</p>
          </div>
          <div className="card">
            <div className="label">Estrutura</div>
            <ol className="space-y-2 text-sm">
              {a.structure.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="tag w-20 text-center">{s.role}</span>
                  <span className="flex-1">{s.summary}</span>
                  <span className="text-muted">~{s.approxSeconds}s</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="label">Gatilhos emocionais</div>
              <ul className="list-disc pl-4">{a.emotionalTriggers.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <div>
              <div className="label">Truques de retenção</div>
              <ul className="list-disc pl-4">{a.retentionTricks.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <div>
              <div className="label">Chamada</div>
              {a.cta}
            </div>
            <div>
              <div className="label">Estilo visual</div>
              {a.visualStyle}
            </div>
          </div>
          <div className="card">
            <div className="label">Fórmula replicável</div>
            <p>{a.replicableFormula}</p>
          </div>
          <details className="card text-sm">
            <summary className="cursor-pointer text-muted">Transcrição</summary>
            <p className="mt-2 whitespace-pre-wrap">{b.transcript}</p>
          </details>
        </div>

        <form action={runScript} className="card h-fit space-y-4">
          <input type="hidden" name="breakdownId" value={b.id} />
          <h2 className="font-semibold">Gerar roteiro com essa fórmula</h2>
          <div>
            <label className="label">Tema</label>
            <input name="topic" list="angles" className="input" defaultValue={a.newAngles[0]} required />
            <datalist id="angles">
              {a.newAngles.map((t) => <option key={t} value={t} />)}
            </datalist>
            <p className="mt-1 text-xs text-muted">Sugestões da IA na lista, ou digite o seu.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Formato</label>
              <select name="format" className="input">
                <option value="short">Short / Reel</option>
                <option value="long">Vídeo longo</option>
              </select>
            </div>
            <div>
              <label className="label">Idioma</label>
              <select name="language" className="input">
                <option value="pt-BR">Português</option>
                <option value="en-US">Inglês</option>
                <option value="es">Espanhol</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Observações (opcional)</label>
            <textarea name="notes" rows={3} className="input" />
          </div>
          <Submit pending="Escrevendo roteiro...">Gerar roteiro</Submit>
        </form>
      </div>
    </div>
  );
}
