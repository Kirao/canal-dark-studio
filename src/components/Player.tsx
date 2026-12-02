"use client";
import { useEffect, useRef, useState } from "react";
import type { Scene } from "@/lib/production";
import type { Word } from "@/lib/elevenlabs";

/** Prévia ao vivo: narração + visual por cena + legenda palavra por palavra (3 palavras por vez, atual em laranja). */
export function Player({
  audioUrl, words, scenes, aspect, hookText,
}: { audioUrl: string; words: Word[]; scenes: Scene[]; aspect: string; hookText?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [t, setT] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (audio.current) setT(audio.current.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const scene = scenes.find((s) => t >= s.start && t < s.end) ?? scenes[0];
  const wi = Math.max(0, words.findIndex((w) => t < w.end));
  const groupStart = wi - (wi % 3);
  const group = words.slice(groupStart, groupStart + 3);
  const vertical = aspect === "9:16";

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative overflow-hidden rounded-xl bg-black"
        style={{ width: vertical ? 324 : 640, height: vertical ? 576 : 360 }}
      >
        {scene?.mediaUrl &&
          (scene.mediaType === "video" ? (
            <video key={scene.mediaUrl} src={scene.mediaUrl} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <img key={scene.mediaUrl} src={scene.mediaUrl} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover" />
          ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />
        {hookText && t < 2.5 && (
          <div className="absolute inset-x-4 top-10 text-center text-2xl font-black uppercase leading-tight drop-shadow-[0_2px_4px_#000]">
            {hookText}
          </div>
        )}
        <div className="absolute inset-x-3 bottom-[28%] text-center text-3xl font-black uppercase leading-tight drop-shadow-[0_3px_3px_#000]">
          {group.map((w, i) => (
            <span key={groupStart + i} className={groupStart + i === wi ? "text-accent" : "text-white"}>
              {w.text}{" "}
            </span>
          ))}
        </div>
        <div className="absolute left-3 top-3 rounded bg-black/60 px-2 py-0.5 text-[10px] uppercase text-muted">
          {scene?.role}
        </div>
      </div>
      <audio ref={audio} src={audioUrl} controls className="w-full max-w-md" />
    </div>
  );
}
