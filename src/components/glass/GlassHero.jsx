// Home page hero: the 3D glass-blocks scene with scroll-driven text on top.
// Falls back to a plain hero when WebGL is missing or the visitor prefers
// reduced motion.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useServices } from "../../lib/content";

const INTRO_KEY = "bc_intro_seen";
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function canUse3D() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function pickQuality() {
  const small = window.innerWidth < 768;
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return small || weak ? "low" : "high";
}

function firstVisit() {
  try {
    if (sessionStorage.getItem(INTRO_KEY)) return false;
    sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    // storage blocked: treat as first visit
  }
  return true;
}

function Headline() {
  return (
    <>
      <h1 className="headline-lg">
        <span className="block">Need a Website</span>
        <span className="block text-stroke">That Grows</span>
        <span className="block">Your Business?</span>
      </h1>
      <p className="mt-6 max-w-xl text-base text-black/60 sm:text-lg md:text-xl leading-relaxed">
        BuildCrew helps businesses attract more customers online through professional website development, eCommerce solutions, SEO
        services, and digital growth strategies.
      </p>
      <div className="mt-8 flex flex-col gap-4 sm:flex-row">
        <Link
          to="/work"
          className="group inline-flex items-center justify-center gap-2 border-2 border-black bg-white px-8 py-4 text-sm uppercase tracking-wider text-black transition-colors hover:bg-black hover:text-white md:text-base"
        >
          View our work <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
        <Link
          to="/contact"
          className="group inline-flex items-center justify-center gap-2 border-2 border-black bg-black px-8 py-4 text-sm uppercase tracking-wider text-white transition-colors hover:bg-white hover:text-black md:text-base"
        >
          Start a project <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </>
  );
}

function StaticHero() {
  return (
    <section className="relative flex min-h-screen items-center overflow-hidden pt-28 pb-20">
      <div className="container mx-auto px-6 md:px-12">
        <Headline />
      </div>
    </section>
  );
}

export default function GlassHero() {
  const [use3D] = useState(canUse3D);
  const { items: services } = useServices();
  const sectionRef = useRef(null);
  const stickyRef = useRef(null);
  const canvasRef = useRef(null);
  const introRef = useRef(null);
  const serviceRefs = useRef([]);
  const finalRef = useRef(null);
  const skipRef = useRef(null);
  const sceneRef = useRef(null);
  const assembleRef = useRef({ start: 0, duration: 2.8, done: false });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const shown = services.slice(0, 4);

  // Load three.js and build the scene.
  useEffect(() => {
    if (!use3D) return;
    let disposed = false;
    const fast = !firstVisit();
    assembleRef.current = { start: 0, duration: fast ? 0.9 : 2.8, done: false };

    import("./glassScene")
      .then(({ createGlassScene }) => {
        if (disposed || !canvasRef.current) return;
        const el = stickyRef.current;
        const scene = createGlassScene(canvasRef.current, {
          quality: pickQuality(),
          aspect: el.clientWidth / el.clientHeight,
        });
        scene.resize(el.clientWidth, el.clientHeight);
        sceneRef.current = scene;
        setReady(true);
      })
      .catch((err) => {
        console.warn("3D hero unavailable, showing the static hero.", err);
        setFailed(true);
      });

    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [use3D]);

  // Per-frame: assembly intro, scroll progress, text overlays.
  useEffect(() => {
    if (!ready) return;
    const scene = sceneRef.current;
    const section = sectionRef.current;
    let raf;
    // Timed by the clock, not by frames, so slow devices finish on time too.
    assembleRef.current.start = performance.now();

    const tick = (now) => {
      if (!sectionRef.current) return;
      const as = assembleRef.current;
      const value = as.done ? 1 : clamp01((now - as.start) / 1000 / as.duration);
      if (value >= 1) as.done = true;
      scene.assemble = value;

      const rect = section.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = span > 0 ? clamp01(-rect.top / span) : 0;
      scene.progress = p;

      if (introRef.current) {
        const o = smooth(0.55, 0.95, value) * (1 - smooth(0.03, 0.1, p));
        introRef.current.style.opacity = o;
      }
      if (skipRef.current) {
        skipRef.current.style.opacity = value < 0.85 ? 1 : 0;
        skipRef.current.style.pointerEvents = value < 0.85 ? "auto" : "none";
      }
      serviceRefs.current.forEach((el, k) => {
        if (!el) return;
        const c = 0.3 + k * 0.09;
        const o = smooth(c - 0.06, c - 0.025, p) * (1 - smooth(c + 0.025, c + 0.06, p));
        el.style.opacity = o;
        el.style.transform = `translate3d(0, ${(c - p) * 300}px, 0)`;
        el.style.visibility = o > 0.001 ? "visible" : "hidden";
      });
      if (finalRef.current) {
        const o = smooth(0.8, 0.92, p);
        finalRef.current.style.opacity = o;
        finalRef.current.style.transform = `translate3d(0, ${(1 - o) * 40}px, 0)`;
        finalRef.current.style.pointerEvents = o > 0.5 ? "auto" : "none";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onPointer = (e) => scene.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    window.addEventListener("pointermove", onPointer, { passive: true });

    const ro = new ResizeObserver(() => {
      if (!stickyRef.current) return;
      const el = stickyRef.current;
      if (el) scene.resize(el.clientWidth, el.clientHeight);
    });
    ro.observe(stickyRef.current);

    // Stop rendering while the hero is off screen.
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? scene.resume() : scene.pause()));
    io.observe(section);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      io.disconnect();
    };
  }, [ready]);

  if (!use3D || failed) return <StaticHero />;

  return (
    <section ref={sectionRef} className="relative" style={{ height: "420vh" }} aria-label="BuildCrew introduction">
      <div ref={stickyRef} className="sticky top-0 h-screen w-full overflow-hidden bg-[#eef1f5]">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        {!ready && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="h-px w-32 overflow-hidden bg-black/10">
              <div className="h-full w-1/2 animate-pulse bg-black/60" />
            </div>
          </div>
        )}

        {/* Chapter 1: under the wordmark */}
        <div ref={introRef} className="pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center gap-3 text-center" style={{ opacity: 0 }}>
          <span className="text-xs uppercase tracking-[0.4em] text-black/60">Building websites that build businesses</span>
          <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-black/40">
            Scroll to explore <ArrowDown className="h-3 w-3 animate-bounce" />
          </span>
        </div>

        {/* Chapter 2: services, one at a time inside the tunnel */}
        {shown.map((s, k) => (
          <div
            key={s.slug || s.id || k}
            ref={(el) => (serviceRefs.current[k] = el)}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <span className="mb-4 text-xs uppercase tracking-[0.4em] text-black/50">{s.number || String(k + 1).padStart(2, "0")} — What we do</span>
            <h2 className="text-4xl font-black uppercase tracking-tight text-black sm:text-6xl md:text-7xl lg:text-8xl">{s.title}</h2>
            {s.description && <p className="mt-6 max-w-xl text-sm text-black/60 sm:text-base md:text-lg">{s.description}</p>}
          </div>
        ))}

        {/* Chapter 3: the headline and calls to action */}
        <div ref={finalRef} className="absolute inset-0 flex items-center" style={{ opacity: 0, pointerEvents: "none" }}>
          <div className="container mx-auto px-6 pt-16 md:px-12">
            <div className="max-w-4xl rounded-3xl bg-white/40 p-6 backdrop-blur-[2px] md:bg-transparent md:p-0 md:backdrop-blur-0">
              <Headline />
            </div>
          </div>
        </div>

        <button
          ref={skipRef}
          type="button"
          onClick={() => {
            assembleRef.current.done = true;
          }}
          className="absolute bottom-8 left-6 z-10 rounded-full border border-black/20 px-4 py-2 text-[10px] uppercase tracking-[0.3em] text-black/60 transition-opacity hover:border-black hover:text-black"
          style={{ opacity: 0 }}
        >
          Skip intro
        </button>
      </div>
    </section>
  );
}
