import Link from "next/link";
import { asc, inArray } from "drizzle-orm";
import { db, productions } from "@/db";
import { STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

const COLUMNS = [
  ["Aguardando aprovação", ["voiced"]],
  ["Na fila / renderizando", ["approved", "rendering"]],
  ["Prontos para postar", ["rendered", "scheduled"]],
  ["Publicados", ["published"]],
] as const;

export default async function Agenda() {
  const all = await db
    .select()
    .from(productions)
    .where(inArray(productions.status, COLUMNS.flatMap(([, s]) => [...s])))
    .orderBy(asc(productions.scheduledFor), asc(productions.createdAt));

  return (
    <div>
      <h1>Aprovação e agenda</h1>
      <p className="sub">Acompanhe cada vídeo do rascunho até publicado.</p>
      <div className="grid grid-cols-4 gap-4">
        {COLUMNS.map(([title, sts]) => (
          <div key={title}>
            <div className="label mb-2">{title}</div>
            <div className="space-y-2">
              {all
                .filter((p) => (sts as readonly string[]).includes(p.status))
                .map((p) => (
                  <Link key={p.id} href={`/montagem/${p.id}`} className="card block p-3 text-sm hover:border-accent">
                    <div className="font-semibold">Vídeo #{p.id} · {p.aspect}</div>
                    <div className="text-xs text-muted">{STATUS_LABEL[p.status]}</div>
                    {p.scheduledFor && (
                      <div className="mt-1 text-xs text-accent">
                        {p.scheduledFor.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                      </div>
                    )}
                  </Link>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
