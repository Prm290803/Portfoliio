// Page-to-page transition: frosted glass panels rise to cover the current
// page, the new page is swapped in (and scrolled to the top) while it is
// hidden, then the panels carry on upward to reveal it, so the new page's own
// entrance animations play in view.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { useLenis } from "../Lenis";

const PANELS = 5;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Pages used to wrap themselves in the transition too; that is now handled
// once around the routes, so the per-page wrapper just renders its content.
const PageTransition = ({ children }) => children;
export default PageTransition;

/**
 * Wraps the routes. `children` is a function of the location to render:
 *   <RouteTransition>{(loc) => <Routes location={loc} key={loc.pathname}>…</Routes>}</RouteTransition>
 */
export function RouteTransition({ children }) {
  const location = useLocation();
  const lenis = useLenis();
  const [shown, setShown] = useState(location);
  const panelsRef = useRef([]);
  const markRef = useRef(null);
  const tlRef = useRef(null);
  const pendingReveal = useRef(false);

  const toTop = () => {
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    // Same page (e.g. only the query or hash changed): no curtain.
    if (location.pathname === shown.pathname) {
      if (location.key !== shown.key) setShown(location);
      return;
    }
    tlRef.current?.kill();

    if (prefersReducedMotion()) {
      setShown(location);
      toTop();
      return;
    }

    const panels = panelsRef.current.filter(Boolean);
    const tl = gsap.timeline();
    tlRef.current = tl;
    // Cover: panels rise from below, slightly staggered from the left.
    tl.set(panels, { yPercent: 100, visibility: "visible" })
      .set(markRef.current, { autoAlpha: 0, y: 12 })
      .to(panels, { yPercent: 0, duration: 0.45, ease: "power3.inOut", stagger: 0.04 })
      .to(markRef.current, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out" }, "-=0.2")
      .add(() => {
        // Swap while covered; reveal once the new page has rendered.
        pendingReveal.current = true;
        setShown(location);
        toTop();
      });
    return () => tl.kill();
  }, [location]); // eslint-disable-line react-hooks/exhaustive-deps

  // Runs after the new page is in the DOM: lift the panels away.
  useLayoutEffect(() => {
    if (!pendingReveal.current) return;
    pendingReveal.current = false;
    const panels = panelsRef.current.filter(Boolean);
    const tl = gsap.timeline({ delay: 0.08 });
    tlRef.current = tl;
    tl.to(markRef.current, { autoAlpha: 0, y: -12, duration: 0.2, ease: "power2.in" })
      .to(panels, { yPercent: -100, duration: 0.5, ease: "power3.inOut", stagger: 0.04 }, "-=0.05")
      .set(panels, { visibility: "hidden" });
  }, [shown]);

  return (
    <>
      {children(shown)}
      <div className="pointer-events-none fixed inset-0 z-[9999] flex" aria-hidden="true">
        {Array.from({ length: PANELS }, (_, i) => (
          <div
            key={i}
            ref={(el) => (panelsRef.current[i] = el)}
            className="relative h-full flex-1"
            style={{
              // Position comes only from GSAP (yPercent); a CSS transform here
              // would add to it and push the panels a screen too far.
              visibility: "hidden",
              background: "linear-gradient(180deg, #f8f9fb 0%, #eef1f5 55%, #e1e7ee 100%)",
              boxShadow: "inset 1px 0 0 rgba(255,255,255,0.9), inset -1px 0 0 rgba(120,145,180,0.18)",
              willChange: "transform",
            }}
          />
        ))}
        <div ref={markRef} className="absolute inset-0 grid place-items-center" style={{ opacity: 0, visibility: "hidden" }}>
          <div className="flex items-center gap-3">
            <img src="/Logo.png" alt="" className="h-10 w-10 object-contain" />
            <span className="text-xl font-black uppercase tracking-tight text-black">
              Build<span className="text-black/40">Crew</span>
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
