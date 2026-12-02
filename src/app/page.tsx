import Link from "next/link";
import { count, desc } from "drizzle-orm";
import { db, searches, references, scripts, productions } from "@/db";
import { STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [[s], [r], [sc], [p]] = await Promise.all([
    db.select({ n: count() }).from(searches),
    db.select({ n: count() }).from(references),
    db.select({ n: count() }).from(scripts),
    db.select({ n: count() }).from(productions),
  ]);
  const recentSearches = await db.select().from(searches).orderBy(desc(searches.createdAt)).limit(8);
  const recentProd = await db.select().from(productions).orderBy(desc(productions.createdAt)).limit(8);

  const stats = [
    ["Buscas", s.n],
    ["Vídeos analisados", r.n],
    ["Roteiros", sc.n],
    ["Vídeos montados", p.n],
  ] as const;

  return (
    <div>
      <h1>Painel</h1>
      <p className="sub">Fluxo: buscar → escolher os que viralizaram → desmontar → roteiro → montar → aprovar.</p>
      <div className="mb-8 grid grid-cols-4 gap-4">
        {stats.map(([l, n]) => (
          <div key={l} className="card">
            <div className="label">{l}</div>
            <div className="text-3xl font-bold">{n}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Últimas buscas</h2>
            <Link href="/buscador" className="btn-ghost">Nova busca</Link>
          </div>
          <ul className="space-y-2 text-sm">
            {recentSearches.map((x) => (
              <li key={x.id} className="flex justify-between">
                <Link href={`/buscador?s=${x.id}`} className="hover:text-accent">{x.query}</Link>
                <span className="text-muted">{x.resultCount} vídeos · {x.createdAt.toLocaleDateString("pt-BR")}</span>
              </li>
            ))}
            {!recentSearches.length && <li className="text-muted">Nenhuma busca ainda.</li>}
          </ul>
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">Últimos vídeos</h2>
          <ul className="space-y-2 text-sm">
            {recentProd.map((x) => (
              <li key={x.id} className="flex justify-between">
                <Link href={`/montagem/${x.id}`} className="hover:text-accent">Vídeo #{x.id} ({x.aspect})</Link>
                <span className="text-muted">{STATUS_LABEL[x.status] ?? x.status}</span>
              </li>
            ))}
            {!recentProd.length && <li className="text-muted">Nenhum vídeo ainda.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
