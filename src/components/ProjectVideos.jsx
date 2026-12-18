// Demo videos on a project page: one player in a glass frame, with a tab for
// each video when there is more than one.
import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { normalizeVideos, parseVideo } from "../lib/video";
import TiltCard from "./glass/TiltCard";

export default function ProjectVideos({ videos, title }) {
  const list = normalizeVideos(videos);
  const [active, setActive] = useState(0);
  const videoRef = useRef(null);
  const switched = useRef(false);

  // When the visitor picks another tab, start it playing (they asked for it).
  useEffect(() => {
    if (!switched.current) return;
    videoRef.current?.play().catch(() => {});
  }, [active]);

  if (!list.length) return null;
  const current = list[Math.min(active, list.length - 1)];
  const info = parseVideo(current.url);

  return (
    <section className="relative px-6 md:px-12 mb-20 md:mb-32" aria-label="Demo videos">
      <div className="container mx-auto">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="label-editorial text-black/50">See it in action</span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              {list.length > 1 ? "Demo videos" : "Demo video"}
            </h2>
          </div>
          {list.length > 1 && (
            <div className="glass-card flex flex-wrap gap-1 !rounded-full p-1" role="tablist" aria-label="Choose a video">
              {list.map((v, i) => (
                <button
                  key={v.url + i}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  onClick={() => {
                    switched.current = true;
                    setActive(i);
                  }}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    i === active ? "bg-black text-white" : "text-black/60 hover:text-black"
                  }`}
                >
                  <Play className="h-3.5 w-3.5" /> {v.title}
                </button>
              ))}
            </div>
          )}
        </div>

        <TiltCard max={2} className="glass-card p-3">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
            {info.kind === "file" ? (
              <video
                key={info.src}
                ref={videoRef}
                src={info.src}
                controls
                playsInline
                preload="metadata"
                className="absolute inset-0 h-full w-full"
                aria-label={`${title} – ${current.title}`}
              />
            ) : (
              <iframe
                key={info.embedUrl}
                src={info.embedUrl}
                title={`${title} – ${current.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                loading="lazy"
                className="absolute inset-0 h-full w-full border-0"
              />
            )}
          </div>
        </TiltCard>
      </div>
    </section>
  );
}
