// Drifting glass blocks behind a group of sections. Place it as the first
// child of a `relative` wrapper; it stays pinned to the screen while that
// wrapper scrolls past, and sits behind the content.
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

  return (
    <div ref={holderRef} className="pointer-events-none sticky top-0 z-0 -mb-[100vh] h-screen w-full" aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
