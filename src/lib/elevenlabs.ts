/** Narração (voz clonada ou da biblioteca) e transcrição via ElevenLabs. */
const API = "https://api.elevenlabs.io/v1";

function key() {
  const k = process.env.ELEVENLABS_API_KEY;
  if (!k) throw new Error("ELEVENLABS_API_KEY não configurada. Veja o README.");
  return k;
}

export type Word = { text: string; start: number; end: number };

export async function listVoices(): Promise<{ id: string; name: string; category: string }[]> {
  const res = await fetch(`${API}/voices`, { headers: { "xi-api-key": key() }, cache: "no-store" });
  if (!res.ok) throw new Error(`ElevenLabs voices: ${res.status}`);
  const j = (await res.json()) as { voices: { voice_id: string; name: string; category: string }[] };
  return j.voices.map((v) => ({ id: v.voice_id, name: v.name, category: v.category }));
}

/** Gera a narração e devolve o áudio (mp3) + o tempo de cada palavra (para legenda palavra por palavra). */
export async function narrate(text: string, voiceId: string): Promise<{ audio: Buffer; words: Word[] }> {
  const res = await fetch(`${API}/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key(), "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_MODEL_ID ?? "eleven_multilingual_v2",
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3 },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs TTS: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as {
    audio_base64: string;
    alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
  };
  return { audio: Buffer.from(j.audio_base64, "base64"), words: charsToWords(j.alignment) };
}

export function charsToWords(a: {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}): Word[] {
  const words: Word[] = [];
  let cur: Word | null = null;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (cur) words.push(cur);
      cur = null;
      return;
    }
    if (!cur) cur = { text: ch, start: a.character_start_times_seconds[i], end: a.character_end_times_seconds[i] };
    else {
      cur.text += ch;
      cur.end = a.character_end_times_seconds[i];
    }
  });
  if (cur) words.push(cur);
  return words;
}

/** Transcreve um áudio/vídeo já hospedado (URL pública) com o modelo Scribe. */
export async function transcribeUrl(url: string): Promise<string> {
  const form = new FormData();
  form.append("model_id", "scribe_v1");
  form.append("cloud_storage_url", url);
  const res = await fetch(`${API}/speech-to-text`, { method: "POST", headers: { "xi-api-key": key() }, body: form });
  if (!res.ok) throw new Error(`ElevenLabs STT: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { text: string };
  return j.text;
}
