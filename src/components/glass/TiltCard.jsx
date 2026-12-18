// A card that tilts toward the pointer with a moving glass highlight.
// Does nothing on touch screens or for people who prefer reduced motion.
import { useRef } from "react";

const canTilt = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function TiltCard({ as = "div", max = 6, className = "", children, ...props }) {
  const Tag = as;
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el || !canTilt()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tilt-x", `${(0.5 - y) * max}deg`);
    el.style.setProperty("--tilt-y", `${(x - 0.5) * max}deg`);
    el.style.setProperty("--shine-x", `${x * 100}%`);
    el.style.setProperty("--shine-y", `${y * 100}%`);
    el.style.setProperty("--shine-o", "1");
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", "0deg");
    el.style.setProperty("--tilt-y", "0deg");
    el.style.setProperty("--shine-o", "0");
  };

  return (
    <Tag ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={`tilt ${className}`} {...props}>
      {children}
      <span className="glass-shine" aria-hidden="true" />
    </Tag>
  );
}
