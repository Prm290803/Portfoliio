// Works out how to play a video link: YouTube and Vimeo play in their own
// embedded player, anything else (an .mp4/.webm file) in a <video> tag.

export function parseVideo(url) {
  if (!url) return null;
  let u;
  try {
    u = new URL(url, window.location.origin);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");

  if (host === "youtu.be" || host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1)
        : u.searchParams.get("v") || u.pathname.match(/\/(embed|shorts|live)\/([\w-]{6,})/)?.[2];
    if (!id) return null;
    return { kind: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  }

  if (host.endsWith("vimeo.com")) {
    const id = u.pathname.match(/(\d{6,})/)?.[1];
    if (!id) return null;
    return { kind: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` };
  }

  return { kind: "file", src: u.href };
}

// Accepts either a list of { title, url } or plain URL strings.
export function normalizeVideos(videos) {
  return (videos || [])
    .map((v, i) => (typeof v === "string" ? { title: `Video ${i + 1}`, url: v } : { title: v.title || `Video ${i + 1}`, url: v.url }))
    .filter((v) => v.url && parseVideo(v.url));
}
