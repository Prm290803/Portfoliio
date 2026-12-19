// Big page headings (.headline-xl) are set very large. With the brand font a
// long word ("Experiences", "Projects") can be wider than its column, which
// used to make it break mid-word or get clipped. Elements with .bc-fit (the
// footer wordmark) are fitted the same way as one line. This shrinks each heading
// just enough for its widest line to fit, and re-checks on resize and once
// the web fonts have loaded.
import { useEffect } from "react";

function fit(h) {
  h.style.fontSize = "";
  const avail = h.clientWidth;
  if (!avail) return;
  const lines = h.children.length ? [...h.children] : [h];
  const widest = Math.max(...lines.map((l) => l.scrollWidth));
  if (widest > avail) {
    const base = parseFloat(getComputedStyle(h).fontSize);
    h.style.fontSize = `${Math.floor(base * (avail / widest) * 0.98)}px`;
  }
}

export function useFitHeadlines(key) {
  useEffect(() => {
    const run = () => document.querySelectorAll(".headline-xl, .bc-fit").forEach(fit);
    let raf = requestAnimationFrame(run);
    const again = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(run);
    };
    window.addEventListener("resize", again);
    document.fonts?.ready.then(again);
    const late = setTimeout(again, 600); // after the page transition swaps content in
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      window.removeEventListener("resize", again);
    };
  }, [key]);
}
