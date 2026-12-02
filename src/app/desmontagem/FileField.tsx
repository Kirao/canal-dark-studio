"use client";
import { useState } from "react";
import { upload } from "@vercel/blob/client";

export function FileField() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  return (
    <div>
      <label className="label">Arquivo do vídeo ou áudio (mp4, mov, mp3, até 200 MB)</label>
      <input
        type="file"
        accept="video/*,audio/*"
        className="input"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setStatus("Enviando...");
          try {
            const blob = await upload(`referencias/${f.name}`, f, { access: "public", handleUploadUrl: "/api/upload" });
            setUrl(blob.url);
            setStatus("Arquivo enviado ✓");
          } catch (err) {
            setStatus(`Erro no envio: ${(err as Error).message}`);
          }
        }}
      />
      <input type="hidden" name="fileUrl" value={url} />
      {status && <p className="mt-1 text-xs text-muted">{status}</p>}
    </div>
  );
}
