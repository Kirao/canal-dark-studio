import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, productions } from "@/db";
import { STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Montagem() {
  const list = await db.select().from(productions).orderBy(desc(productions.createdAt)).limit(60);
  return (
    <div>
      <h1>Montagem</h1>
      <p className="sub">Vídeos narrados com legenda palavra por palavra. Abra um para revisar e aprovar.</p>
      <ul className="space-y-2 text-sm">
        {list.map((p) => (
          <li key={p.id} className="card flex items-center justify-between py-3">
            <Link href={`/montagem/${p.id}`} className="font-semibold hover:text-accent">
              Vídeo #{p.id} · roteiro {p.scriptId} · gancho {String.fromCharCode(65 + p.hookIndex)} · {p.aspect}
            </Link>
            <span className="text-muted">{STATUS_LABEL[p.status] ?? p.status}</span>
          </li>
        ))}
        {!list.length && <li className="text-muted">Nenhum vídeo montado ainda. Gere a partir de um roteiro.</li>}
      </ul>
    </div>
  );
}
