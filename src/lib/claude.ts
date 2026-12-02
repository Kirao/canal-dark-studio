import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { HOOK_RULES } from "./hook-rules";

const MODEL = "claude-opus-5-5";
let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic());

/* ---------- Desmontagem ---------- */

export const BreakdownSchema = z.object({
  niche: z.string().describe("Nicho do vídeo, ex.: curiosidades, true crime, motivacional"),
  hook: z.object({
    text: z.string(),
    type: z.string().describe("Tipo de gancho: pergunta, choque, contradição, promessa, segredo, número..."),
    whyItWorks: z.string(),
  }),
  structure: z.array(
    z.object({
      role: z.enum(["gancho", "contexto", "passos", "prova", "virada", "chamada"]),
      summary: z.string(),
      approxSeconds: z.number(),
    }),
  ),
  emotionalTriggers: z.array(z.string()),
  retentionTricks: z.array(z.string()),
  cta: z.string(),
  visualStyle: z.string().describe("Como o vídeo parece: tipo de imagem, legenda, ritmo de cortes"),
  replicableFormula: z.string().describe("Fórmula em 1-2 frases para replicar SEM copiar o conteúdo"),
  newAngles: z.array(z.string()).describe("5 temas novos que caberiam nessa mesma fórmula"),
});
export type BreakdownAnalysis = z.infer<typeof BreakdownSchema>;

async function parse<T extends z.ZodType>(schema: T, system: string, user: string, maxTokens = 16000) {
  const res = await client().beta.messages.parse({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content: user }],
  });
  if (res.stop_reason === "refusal") {
    throw new Error("O modelo recusou este pedido. Tente reformular o tema.");
  }
  if (!res.parsed_output) throw new Error("Resposta da IA veio incompleta. Tente de novo.");
  return res.parsed_output as z.infer<T>;
}

export function analyzeReference(input: {
  title: string;
  transcript: string;
  views?: number;
  outlierScore?: number;
}) {
  return parse(
    BreakdownSchema,
    "Você é um estrategista de conteúdo viral para canais dark (sem rosto) de YouTube Shorts, Reels e TikTok. " +
      "Desmonte o vídeo em partes e explique por que ele performou. Responda em português do Brasil.",
    `Título: ${input.title}
${input.views ? `Views: ${input.views}` : ""}${input.outlierScore ? ` (${input.outlierScore.toFixed(1)}x a média do canal)` : ""}

Transcrição:
"""
${input.transcript}
"""`,
  );
}

/* ---------- Roteiro-máquina ---------- */

export const ScriptSchema = z.object({
  title: z.string().describe("Título curto e clicável"),
  hooks: z
    .array(
      z.object({
        text: z.string().describe("Primeira frase falada, máx. ~12 palavras"),
        onScreenText: z.string().describe("Texto grande que aparece na tela no 1º segundo"),
        rulesApplied: z.array(z.string()),
      }),
    )
    .describe("3 variações de gancho para teste A/B"),
  scenes: z.array(
    z.object({
      role: z.enum(["gancho", "contexto", "passos", "prova", "virada", "chamada"]),
      narration: z.string().describe("Texto exato que a voz vai falar nesta cena"),
      visualPrompt: z.string().describe("Descrição da imagem/clipe em inglês, estilo cinematográfico escuro, vertical"),
      stockKeywords: z.string().describe("2-4 palavras-chave em inglês para buscar banco de imagens"),
    }),
  ),
  cta: z.string(),
  description: z.string().describe("Descrição para o post com 3-5 hashtags"),
  estimatedSeconds: z.number(),
});
export type GeneratedScript = z.infer<typeof ScriptSchema>;

export function writeScript(input: {
  topic: string;
  format: "short" | "long";
  language: string;
  breakdown?: BreakdownAnalysis | null;
  extraNotes?: string;
}) {
  const length =
    input.format === "short"
      ? "Vídeo curto vertical (Shorts/Reels/TikTok) de 35 a 55 segundos, 6 a 9 cenas, frases curtas."
      : "Vídeo longo horizontal de YouTube de 8 a 12 minutos, 25 a 40 cenas, com loops de curiosidade a cada ~60s.";
  return parse(
    ScriptSchema,
    `Você é o roteiro-máquina de um canal dark. Escreve roteiros ORIGINAIS para narração com voz de IA.
Nunca copie frases do vídeo de referência: use só a fórmula. Fatos devem ser verdadeiros e verificáveis; se não tiver certeza, não afirme.
Idioma da narração: ${input.language}.

Regras para o gancho (aplique pelo menos 3 em cada variação e liste quais):
${HOOK_RULES.map((r, i) => `${i + 1}. ${r}`).join("\n")}`,
    `Tema: ${input.topic}
Formato: ${length}
${input.breakdown ? `Fórmula do vídeo de referência que viralizou:\n${JSON.stringify(input.breakdown, null, 2)}` : ""}
${input.extraNotes ? `Observações do criador: ${input.extraNotes}` : ""}`,
    input.format === "long" ? 32000 : 16000,
  );
}

/** Ideias de temas a partir do que está em alta. */
export const IdeasSchema = z.object({
  ideas: z.array(z.object({ topic: z.string(), niche: z.string(), why: z.string() })),
});
export function suggestTopics(niche: string, trending: string[]) {
  return parse(
    IdeasSchema,
    "Você sugere temas com alto potencial viral para canais dark brasileiros. Responda em português.",
    `Nicho: ${niche || "qualquer"}
Vídeos em alta agora no YouTube Brasil:
${trending.map((t) => `- ${t}`).join("\n")}

Sugira 10 temas para vídeos dark (curiosidades, mistérios, histórias, true crime, motivacional etc.) que surfem nessas tendências.`,
    8000,
  );
}
