// Drifting glass blocks behind a group of sections. Place it inside a wrapper
// with `relative isolate`; it stays pinned to the screen while that wrapper
// scrolls past, sits behind the content, and never spills outside it.
import { useEffect, useRef } from "react";

const supports3D = () => {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

export default function GlassField({ theme = "light", count, seed }) {
  const holderRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!supports3D()) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    const wrapper = holderRef.current?.parentElement;
    let scene;
    let raf;
    let io;
    let ro;
    let alive = true;

    import("./fieldScene").then(({ createFieldScene }) => {
      if (!alive || !canvasRef.current) return;
      scene = createFieldScene(canvasRef.current, {
        theme,
        count: count ?? (small ? 16 : 36),
        seed,
        animate: !reduced,
      });
      const fit = () => {
        const c = canvasRef.current;
        if (c) scene.resize(c.clientWidth, c.clientHeight);
      };
      fit();
      ro = new ResizeObserver(fit);
      ro.observe(canvasRef.current);

      const tick = () => {
        if (!alive) return;
        const r = wrapper.getBoundingClientRect();
        const span = r.height + window.innerHeight;
        scene.progress = Math.min(1, Math.max(0, (window.innerHeight - r.top) / span));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      io = new IntersectionObserver(([e]) => (e.isIntersecting ? scene.resume() : scene.pause()));
      io.observe(wrapper);
    });

    const onPointer = (e) => scene?.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene?.dispose();
    };
  }, [theme, count, seed]);

  // The outer box covers the wrapper (clipped to it); the inner one sticks to
  // the screen while the wrapper scrolls past.
  return (
    <div ref={holderRef} className="pointer-events-none absolute inset-0 -z-10 overflow-clip" aria-hidden="true">
      <div className="sticky top-0 h-screen w-full">
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>
    </div>
  );
}
