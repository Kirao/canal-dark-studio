import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, references } from "@/db";
import { fmt } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Escolhidos() {
  const rows = await db.select().from(references).where(eq(references.status, "chosen")).orderBy(desc(references.outlierScore));
  return (
    <div>
      <h1>Escolhidos</h1>
      <p className="sub">Os vídeos que viralizaram e que você quer usar como referência. Próximo passo: desmontar.</p>
      <div className="grid grid-cols-3 gap-4">
        {rows.map((r) => (
          <div key={r.id} className="card flex flex-col gap-2">
            {r.thumbnail && <img src={r.thumbnail} alt="" className="aspect-video w-full rounded object-cover" />}
            <a href={r.url} target="_blank" className="line-clamp-2 font-semibold hover:text-accent">{r.title}</a>
            <div className="text-xs text-muted">
              {r.channelTitle} · {fmt(r.views)} views · <span className="text-accent">{r.outlierScore.toFixed(1)}x o normal</span>
            </div>
            <Link href={`/desmontagem?ref=${r.id}`} className="btn mt-auto justify-center">Desmontar</Link>
          </div>
        ))}
        {!rows.length && <p className="text-muted">Nada escolhido ainda. Vá ao Buscador e clique em “Escolher”.</p>}
      </div>
    </div>
  );
}
