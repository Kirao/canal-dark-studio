import { desc, eq } from "drizzle-orm";
import { db, searches, references } from "@/db";
import { runSearch } from "@/app/actions";
import { Submit } from "@/components/Submit";
import { ReferenceRow } from "./ReferenceRow";
import { Ideas } from "./Ideas";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export default async function Buscador({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const searchId = Number(s) || null;
  const search = searchId ? (await db.select().from(searches).where(eq(searches.id, searchId)))[0] : null;
  const rows = searchId
    ? await db.select().from(references).where(eq(references.searchId, searchId)).orderBy(desc(references.outlierScore))
    : [];

  return (
    <div>
      <h1>Buscador</h1>
      <p className="sub">
        Digite um tema ou nicho. Ordenamos pelo <b>x o normal</b>: quantas vezes o vídeo passou a média do próprio canal.
        Acima de 5x é viral de verdade.
      </p>
      <form action={runSearch} className="card mb-6 grid grid-cols-[1fr_140px_140px_auto] items-end gap-3">
        <div>
          <label className="label">Tema / nicho</label>
          <input name="query" className="input" placeholder="ex.: curiosidades sobre o oceano, true crime brasil" defaultValue={search?.query} required />
        </div>
        <div>
          <label className="label">Formato</label>
          <select name="format" className="input" defaultValue={search?.format ?? "short"}>
            <option value="short">Shorts / Reels</option>
            <option value="long">Vídeo longo</option>
            <option value="any">Todos</option>
          </select>
        </div>
        <div>
          <label className="label">Período</label>
          <select name="days" className="input" defaultValue="30">
            <option value="7">7 dias</option>
            <option value="30">30 dias</option>
            <option value="90">90 dias</option>
          </select>
        </div>
        <Submit pending="Buscando...">Buscar virais</Submit>
      </form>

      <Ideas />

      {search && (
        <div className="card">
          <div className="mb-3 text-sm text-muted">
            {rows.length} vídeos para “{search.query}” · {search.createdAt.toLocaleString("pt-BR")}
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr>
                <th className="pb-2">Vídeo</th>
                <th>Canal</th>
                <th className="text-right">Views</th>
                <th className="text-right">Normal do canal</th>
                <th className="text-right">x o normal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <ReferenceRow key={r.id} r={r} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
