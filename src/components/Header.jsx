import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Navigation } from "./Navigation";
import { useLenis } from "../Lenis";
import "./glass/glass.css";

const NAV_ITEMS = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about" },
  { label: "Services", path: "/services" },
  { label: "Work", path: "/work" },
  { label: "Process", path: "/process" },
  { label: "Contact", path: "/contact" },
];

export const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const location = useLocation();
  const lenis = useLenis();
  const scrollPos = useRef(0);
  const lastY = useRef(0);

  // Glass gets stronger once the page scrolls; the bar slides away while
  // scrolling down and comes back as soon as the visitor scrolls up.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      if (Math.abs(y - lastY.current) > 6) {
        setHidden(y > lastY.current && y > 240);
        lastY.current = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock page scroll (Lenis + body) while the menu is open.
  useEffect(() => {
    const body = document.body.style;
    if (isOpen) {
      scrollPos.current = window.scrollY;
      lenis?.stop();
      Object.assign(body, { position: "fixed", top: `-${scrollPos.current}px`, left: "0", right: "0", width: "100%" });
    } else if (body.position === "fixed") {
      Object.assign(body, { position: "", top: "", left: "", right: "", width: "" });
      window.scrollTo(0, scrollPos.current);
      lenis?.start();
    }
    return () => Object.assign(body, { position: "", top: "", left: "", right: "", width: "" });
  }, [isOpen, lenis]);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && setIsOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  return (
    <>
      <motion.header
        initial={{ y: -120 }}
        animate={{ y: hidden && !isOpen ? -120 : 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-4"
      >
        <div
          className={`mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 rounded-full pl-3 pr-2 transition-all duration-500 md:h-[4.5rem] md:pl-5 ${
            scrolled || isOpen ? "glass-card !rounded-full" : "border border-transparent"
          }`}
        >
          <Link to="/" onClick={() => setIsOpen(false)} className="relative z-50 flex items-center gap-3" aria-label="BuildCrew home">
            <motion.img
              whileHover={{ scale: 1.06, rotate: -4 }}
              whileTap={{ scale: 0.95 }}
              src="/Logo.png"
              alt="BuildCrew"
              className="h-9 w-9 object-contain md:h-10 md:w-10"
            />
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-lg font-black uppercase tracking-tight text-black">BuildCrew</span>
              <span className="text-[10px] tracking-[0.3em] text-black/50">DIGITAL EXCELLENCE</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `relative isolate rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    isActive ? "text-black" : "text-black/55 hover:text-black"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 -z-10 rounded-full border border-white/90 bg-white/80 shadow-sm"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      />
                    )}
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="relative z-50 flex items-center gap-2">
            <Link
              to="/contact"
              className="group hidden items-center gap-2 rounded-full bg-black px-5 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-black/80 md:inline-flex"
            >
              Start a project
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="grid h-12 w-12 place-items-center rounded-full transition-colors hover:bg-white/60 lg:hidden"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
            >
              <span className="flex flex-col gap-1.5">
                <span className={`block h-0.5 w-6 bg-black transition-all duration-300 ${isOpen ? "translate-y-2 rotate-45" : ""}`} />
                <span className={`block h-0.5 w-6 bg-black transition-all duration-300 ${isOpen ? "opacity-0" : ""}`} />
                <span className={`block h-0.5 w-6 bg-black transition-all duration-300 ${isOpen ? "-translate-y-2 -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <Navigation isOpen={isOpen} setIsOpen={setIsOpen} items={NAV_ITEMS} />
    </>
  );
};
