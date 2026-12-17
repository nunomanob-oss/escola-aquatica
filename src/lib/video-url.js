// Vídeo de um exercício: só YouTube/Vimeo em iframe, ou um ficheiro de vídeo https/da própria app.
// Qualquer outro endereço é ignorado (não se mete um site qualquer num iframe). Usado no
// browser (ExerciseDetailDialog) e no servidor (validação de video_url).
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);
const VIDEO_FILE = /\.(mp4|webm|ogv|mov|m4v)$/i;
const YOUTUBE_ID = /^[\w-]{6,20}$/;

function youtubeId(url) {
  if (url.hostname === "youtu.be") return url.pathname.slice(1);
  if (url.pathname === "/watch") return url.searchParams.get("v");
  const m = url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/);
  return m ? m[1] : null;
}

export function videoSource(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const value = raw.trim();
  // Caminho da própria app (não "//outro-site").
  if (value.startsWith("/") && !value.startsWith("//")) {
    return VIDEO_FILE.test(value.split("?")[0]) ? { kind: "video", src: value } : null;
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (YOUTUBE_HOSTS.has(url.hostname)) {
    const id = youtubeId(url);
    return id && YOUTUBE_ID.test(id) ? { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (VIMEO_HOSTS.has(url.hostname)) {
    const m = url.pathname.match(/^\/(?:video\/)?(\d+)$/);
    return m ? { kind: "iframe", src: `https://player.vimeo.com/video/${m[1]}` } : null;
  }
  return VIDEO_FILE.test(url.pathname) ? { kind: "video", src: url.href } : null;
}
