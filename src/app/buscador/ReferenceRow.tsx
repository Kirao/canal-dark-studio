"use client";
import { useTransition } from "react";
import { setReferenceStatus } from "@/app/actions";
import { fmt, dur } from "@/lib/format";
import type { references } from "@/db/schema";

type R = typeof references.$inferSelect;

export function ReferenceRow({ r }: { r: R }) {
  const [pending, start] = useTransition();
  const viral = r.outlierScore >= 5;
  return (
    <tr className="border-t border-line">
      <td className="py-2 pr-3">
        <a href={r.url} target="_blank" className="flex items-center gap-3 hover:text-accent">
          {r.thumbnail && <img src={r.thumbnail} alt="" className="h-12 w-20 rounded object-cover" />}
          <span className="line-clamp-2">{r.title}</span>
        </a>
        <span className="text-xs text-muted">{dur(r.durationSec)}</span>
      </td>
      <td className="text-muted">{r.channelTitle}</td>
      <td className="text-right font-mono">{fmt(r.views)}</td>
      <td className="text-right font-mono text-muted">{fmt(r.channelAvgViews)}</td>
      <td className="text-right font-mono">
        <span className={viral ? "tag" : ""}>{r.outlierScore.toFixed(1)}x</span>
      </td>
      <td className="pl-3 text-right">
        {r.status === "chosen" ? (
          <span className="text-xs text-accent">✓ escolhido</span>
        ) : (
          <button className="btn-ghost" disabled={pending} onClick={() => start(() => setReferenceStatus(r.id, "chosen"))}>
            Escolher
          </button>
        )}
      </td>
    </tr>
  );
}
