import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, breakdowns, references } from "@/db";
import { runBreakdown } from "@/app/actions";
import { Submit } from "@/components/Submit";
import { FileField } from "./FileField";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function Desmontagem({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const refId = Number(ref) || null;
  const r = refId ? (await db.select().from(references).where(eq(references.id, refId)))[0] : null;
  const list = await db.select().from(breakdowns).orderBy(desc(breakdowns.createdAt)).limit(30);

  return (
    <div>
      <h1>Desmontagem</h1>
      <p className="sub">
        Transcreve o vídeo de referência e corta em cenas (gancho, passos, prova, chamada) para descobrir a fórmula.
      </p>
      <form action={runBreakdown} className="card mb-8 space-y-4">
        <input type="hidden" name="referenceId" value={refId ?? ""} />
        {r ? (
          <div className="text-sm">
            Referência: <a href={r.url} target="_blank" className="text-accent">{r.title}</a>
            <p className="mt-1 text-muted">
              Baixe o vídeo (ou só o áudio) e envie abaixo, ou cole a transcrição (no YouTube: “…mais” → “Mostrar transcrição”).
            </p>
          </div>
        ) : (
          <div>
            <label className="label">Título / descrição da referência</label>
            <input name="title" className="input" placeholder="ex.: Reel do Instagram sobre automação" />
          </div>
        )}
        <FileField />
        <div>
          <label className="label">…ou cole a transcrição</label>
          <textarea name="transcript" rows={6} className="input" placeholder="Texto falado no vídeo" />
        </div>
        <Submit pending="Transcrevendo e analisando (até 1 min)...">Desmontar</Submit>
      </form>

      <h2 className="mb-3 font-semibold">Desmontagens anteriores</h2>
      <ul className="space-y-2 text-sm">
        {list.map((b) => (
          <li key={b.id}>
            <Link href={`/desmontagem/${b.id}`} className="hover:text-accent">{b.sourceLabel}</Link>
            <span className="ml-2 text-muted">{b.createdAt.toLocaleDateString("pt-BR")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
