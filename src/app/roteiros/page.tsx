import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, scripts } from "@/db";
import type { GeneratedScript } from "@/lib/claude";
import { runScript } from "@/app/actions";
import { Submit } from "@/components/Submit";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function Roteiros() {
  const list = await db.select().from(scripts).orderBy(desc(scripts.createdAt)).limit(50);
  return (
    <div>
      <h1>Roteiro-máquina</h1>
      <p className="sub">Gere um roteiro direto por tema (sem referência) ou a partir de uma desmontagem.</p>
      <form action={runScript} className="card mb-8 grid grid-cols-[1fr_150px_150px_auto] items-end gap-3">
        <div>
          <label className="label">Tema</label>
          <input name="topic" className="input" placeholder="ex.: o navio que desapareceu no Triângulo das Bermudas" required />
        </div>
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
        <Submit pending="Escrevendo...">Gerar</Submit>
      </form>
      <ul className="space-y-2 text-sm">
        {list.map((s) => (
          <li key={s.id} className="card flex items-center justify-between py-3">
            <Link href={`/roteiros/${s.id}`} className="font-semibold hover:text-accent">
              {(s.content as GeneratedScript).title}
            </Link>
            <span className="text-muted">
              {s.format === "short" ? "Short" : "Longo"} · {s.language} · {s.createdAt.toLocaleDateString("pt-BR")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
