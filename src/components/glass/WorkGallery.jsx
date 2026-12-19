/* eslint-disable react-refresh/only-export-components */
// Scroll-through 3D gallery of projects for the Work page.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";

export function canUseGallery() {
  if (typeof window === "undefined") return false;
  if (window.innerWidth < 768) return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function WorkGallery({ projects }) {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const stickyRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Rebuild the scene whenever the list (e.g. the filter) changes.
  const key = projects.map((p) => p.id).join(",");
  useEffect(() => {
    let alive = true;
    let raf;
    let io;
    let ro;
    setReady(false);
    setActive(0);

    import("./galleryScene")
      .then(({ createGalleryScene }) => {
        if (!alive || !canvasRef.current) return;
        const quality = (navigator.hardwareConcurrency || 4) <= 4 ? "low" : "high";
        const scene = createGalleryScene(canvasRef.current, projects, { quality });
        sceneRef.current = scene;
        const fit = () => {
          const el = stickyRef.current;
          if (el) scene.resize(el.clientWidth, el.clientHeight);
        };
        fit();
        ro = new ResizeObserver(fit);
        ro.observe(stickyRef.current);
        io = new IntersectionObserver(([e]) => (e.isIntersecting ? scene.resume() : scene.pause()));
        io.observe(sectionRef.current);

        let lastActive = -1;
        let lastHover = false;
        const tick = () => {
          if (!alive || !sectionRef.current) return;
          const r = sectionRef.current.getBoundingClientRect();
          // the bottom padding is room before the footer, not part of the scroll story
          const pad = parseFloat(getComputedStyle(sectionRef.current).paddingBottom) || 0;
          const span = r.height - pad - window.innerHeight;
          const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
          scene.progress = p;
          const idx = Math.round(p * Math.max(0, projects.length - 1));
          if (idx !== lastActive) {
            lastActive = idx;
            setActive(idx);
          }
          const h = scene.hovered >= 0;
          if (h !== lastHover) {
            lastHover = h;
            setHovering(h);
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        setReady(true);
      })
      .catch((err) => {
        console.warn("3D gallery unavailable", err);
        setFailed(true);
      });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerMove = (e) => {
    if (!stickyRef.current) return;
    const r = stickyRef.current.getBoundingClientRect();
    sceneRef.current?.pointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };

  const onClick = () => {
    const i = sceneRef.current?.hovered ?? -1;
    if (i >= 0) navigate(`/work/${projects[i].id}`);
  };

  if (failed) return null;
  const current = projects[active];

  return (
    <section ref={sectionRef} className="relative bg-[#eef1f5] pb-36" style={{ height: `${projects.length * 70 + 100}vh` }} aria-label="Projects gallery">
      <div
        ref={stickyRef}
        className="sticky top-0 h-screen w-full overflow-hidden bg-[#eef1f5]"
        onPointerMove={onPointerMove}
        onPointerLeave={() => sceneRef.current?.clearPointer()}
        onClick={onClick}
        style={{ cursor: hovering ? "pointer" : undefined }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        {ready && current && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6 md:p-10">
            <div className="flex items-end justify-between gap-6">
              <div key={current.id} className="glass-card pointer-events-auto max-w-lg p-6 animate-[fadeUp_.5s_ease]">
                <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-black/50">
                  <span>{String(active + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
                  <span className="h-px w-6 bg-black/20" />
                  <span>{current.category}</span>
                  {current.year && <span>· {current.year}</span>}
                </div>
                <h2 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">{current.title}</h2>
                {current.description && <p className="mt-2 line-clamp-2 text-sm text-black/60">{current.description}</p>}
                <Link
                  to={`/work/${current.id}`}
                  className="group mt-4 inline-flex items-center gap-2 text-sm font-medium uppercase tracking-wider"
                >
                  View case study
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="hidden flex-col items-center gap-2 md:flex">
                {projects.map((p, i) => (
                  <span key={p.id} className={`h-2 w-2 rounded-full transition-all ${i === active ? "h-6 bg-black/70" : "bg-black/20"}`} />
                ))}
              </div>
            </div>
            {active === 0 && (
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.3em] text-black/40">
                Scroll to fly through · click a project to open <ArrowDown className="h-3 w-3 animate-bounce" />
              </div>
            )}
          </div>
        )}
      </div>
      <style>{`@keyframes fadeUp { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }`}</style>
    </section>
  );
}
