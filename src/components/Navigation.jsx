// Full-screen menu (phones and tablets): icy glass with drifting blocks,
// big numbered links and contact details.
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import GlassField from "./glass/GlassField";

export const Navigation = ({ isOpen, setIsOpen, items }) => {
  const location = useLocation();
  const firstLink = useRef(null);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, setIsOpen]);

  useEffect(() => {
    if (isOpen) firstLink.current?.focus({ preventScroll: true });
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ clipPath: "circle(0% at calc(100% - 3rem) 3rem)" }}
          animate={{ clipPath: "circle(150% at calc(100% - 3rem) 3rem)" }}
          exit={{ clipPath: "circle(0% at calc(100% - 3rem) 3rem)" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-40 isolate overflow-hidden bg-ice"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <GlassField count={14} seed={21} />
          <div className="relative flex h-full flex-col justify-between overflow-y-auto px-6 pb-8 pt-28 md:px-12">
            <nav className="flex flex-col" aria-label="Menu">
              {items.map((link, i) => {
                const active = link.path === "/" ? location.pathname === "/" : location.pathname.startsWith(link.path);
                return (
                  <motion.div
                    key={link.path}
                    initial={{ y: 60, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Link
                      ref={i === 0 ? firstLink : undefined}
                      to={link.path}
                      className="group flex items-baseline gap-4 border-b border-black/5 py-2 md:gap-6"
                    >
                      <span className="w-8 font-mono text-xs text-black/35">{String(i + 1).padStart(2, "0")}</span>
                      <span
                        className={`text-5xl font-black uppercase tracking-tight transition-all duration-300 group-hover:translate-x-2 sm:text-6xl md:text-7xl ${
                          active ? "text-black" : "text-ice-stroke group-hover:text-black"
                        }`}
                      >
                        {link.label}
                      </span>
                      <ArrowUpRight className="ml-auto h-6 w-6 self-center opacity-0 transition-all duration-300 group-hover:opacity-100" />
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="glass-card mt-8 flex flex-col gap-3 p-5 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <a href="mailto:buildcrew.co@gmail.com" className="flex items-center gap-2 break-all text-black/70 hover:text-black">
                <Mail className="h-4 w-4 shrink-0" /> buildcrew.co@gmail.com
              </a>
              <a href="tel:+919328606257" className="flex items-center gap-2 text-black/70 hover:text-black">
                <Phone className="h-4 w-4 shrink-0" /> +91 93286 06257
              </a>
              <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-full bg-black px-5 py-3 text-xs font-medium uppercase tracking-wider text-white">
                Start a project <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
