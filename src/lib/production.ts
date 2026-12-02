import type { GeneratedScript } from "./claude";
import type { Word } from "./elevenlabs";

export type Scene = {
  role: string;
  narration: string;
  start: number;
  end: number;
  mediaUrl: string | null;
  mediaType: "video" | "image" | null;
  credit?: string;
  keywords: string;
};

/** Narração final: o gancho escolhido substitui a cena de gancho. */
export function buildNarration(script: GeneratedScript, hookIndex: number) {
  const hook = script.hooks[hookIndex] ?? script.hooks[0];
  const scenes = script.scenes.map((s, i) =>
    i === 0 && s.role === "gancho" && hook ? { ...s, narration: hook.text } : s,
  );
  if (scenes[0]?.role !== "gancho" && hook) {
    scenes.unshift({ role: "gancho", narration: hook.text, visualPrompt: "", stockKeywords: scenes[0]?.stockKeywords ?? "" });
  }
  return { scenes, text: scenes.map((s) => s.narration.trim()).join(" ") };
}

const countWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** Distribui as palavras com tempo entre as cenas, pela contagem de palavras de cada cena. */
export function timeScenes(
  scenes: { role: string; narration: string; stockKeywords: string }[],
  words: Word[],
): Omit<Scene, "mediaUrl" | "mediaType">[] {
  let idx = 0;
  return scenes.map((s, i) => {
    const n = countWords(s.narration);
    const first = words[Math.min(idx, words.length - 1)];
    idx += n;
    const last = words[Math.min(idx - 1, words.length - 1)];
    const next = words[idx];
    return {
      role: s.role,
      narration: s.narration,
      keywords: s.stockKeywords,
      start: i === 0 ? 0 : first?.start ?? 0,
      end: next ? next.start : (last?.end ?? 0) + 0.4,
    };
  });
}
