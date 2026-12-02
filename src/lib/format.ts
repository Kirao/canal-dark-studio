export const fmt = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} mi` : n >= 1e3 ? `${Math.round(n / 1e3)} mil` : String(n);
export const dur = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
export const STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  voiced: "Narrado, aguardando aprovação",
  approved: "Aprovado (na fila de render)",
  rendering: "Renderizando",
  rendered: "Pronto para postar",
  failed: "Falhou",
  scheduled: "Agendado",
  published: "Publicado",
};
