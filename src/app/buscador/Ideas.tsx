"use client";
import { useState, useTransition } from "react";
import { ideasFromTrends } from "@/app/actions";

type Idea = { topic: string; niche: string; why: string };

export function Ideas() {
  const [niche, setNiche] = useState("");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="card mb-6">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label className="label">Sem ideia? Temas a partir do que está em alta no YouTube Brasil hoje</label>
          <input className="input" placeholder="nicho opcional (ex.: mistérios)" value={niche} onChange={(e) => setNiche(e.target.value)} />
        </div>
        <button
          className="btn-ghost"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setErr("");
              try {
                setIdeas((await ideasFromTrends(niche)).ideas);
              } catch (e) {
                setErr((e as Error).message);
              }
            })
          }
        >
          {pending ? "Pensando..." : "Sugerir temas"}
        </button>
      </div>
      {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
      {!!ideas.length && (
        <ul className="mt-4 grid grid-cols-2 gap-3 text-sm">
          {ideas.map((i) => (
            <li key={i.topic} className="rounded-lg border border-line p-3">
              <span className="tag mb-1">{i.niche}</span>
              <div className="font-semibold">{i.topic}</div>
              <div className="text-muted">{i.why}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
