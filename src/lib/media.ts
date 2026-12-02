/** Visual de cada cena: busca clipe/foto vertical gratuito no Pexels. */
export type SceneMedia = { url: string; type: "video" | "image"; credit: string };

export async function findMedia(keywords: string, aspect: "9:16" | "16:9"): Promise<SceneMedia | null> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  const orientation = aspect === "9:16" ? "portrait" : "landscape";
  const headers = { Authorization: key };
  const q = encodeURIComponent(keywords);

  const v = await fetch(`https://api.pexels.com/videos/search?query=${q}&orientation=${orientation}&per_page=5`, {
    headers,
  });
  if (v.ok) {
    const j = (await v.json()) as {
      videos: { user: { name: string }; video_files: { link: string; width: number; height: number; file_type: string }[] }[];
    };
    const pick = j.videos[Math.floor(Math.random() * Math.min(3, j.videos.length))];
    const file = pick?.video_files
      .filter((f) => f.file_type === "video/mp4" && Math.max(f.width, f.height) <= 1920)
      .sort((a, b) => b.height * b.width - a.height * a.width)[0];
    if (file) return { url: file.link, type: "video", credit: `Pexels / ${pick.user.name}` };
  }

  const p = await fetch(`https://api.pexels.com/v1/search?query=${q}&orientation=${orientation}&per_page=3`, {
    headers,
  });
  if (p.ok) {
    const j = (await p.json()) as { photos: { photographer: string; src: { portrait: string; landscape: string } }[] };
    const ph = j.photos[0];
    if (ph) return { url: aspect === "9:16" ? ph.src.portrait : ph.src.landscape, type: "image", credit: `Pexels / ${ph.photographer}` };
  }
  return null;
}
