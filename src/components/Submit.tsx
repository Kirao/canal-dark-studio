"use client";
import { useFormStatus } from "react-dom";

export function Submit({ children, pending }: { children: React.ReactNode; pending?: string }) {
  const { pending: isPending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={isPending}>
      {isPending ? pending ?? "Processando..." : children}
    </button>
  );
}
