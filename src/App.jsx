import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { LenisProvider } from "./Lenis";
import DigitalCurtainTransition from "./components/PageTransition";
import HomePage from "./Pages/HomePage/homepage";
import './App.css'
import './index.css'
import About from "./Pages/About/about";
import Contact from "./Pages/Contact/contact";
import Services from "./Pages/Services/services";
import Work from "./Pages/Work/Work";
import Process from "./Pages/Process/Process";
import Team from "./Pages/Team/Team";
import NotFound from "./Pages/NotFound";
import Loader from "./IntroAnimation";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import ProjectPage from "./Pages/Work/ProjectPage";
import ServiceDetail from "./Pages/Services/ServiceDetails";
import { Analytics } from '@vercel/analytics/react';

// The dashboard is loaded only when someone opens /admin, so it adds nothing
// to the public site's bundle.
const AdminApp = lazy(() => import("./admin/AdminApp"));

const INTRO_KEY = "bc_intro_seen";

// The intro plays once per browser visit (tab session), only when the visitor
// lands on the home page, and never for people who prefer reduced motion.
function shouldPlayIntro(pathname) {
  if (pathname !== "/") return false;
  try {
    if (sessionStorage.getItem(INTRO_KEY)) return false;
  } catch {
    // sessionStorage can be blocked (privacy mode); just play the intro.
  }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  return true;
}

function PublicSite() {
  const location = useLocation();
  const [loading, setLoading] = useState(() => shouldPlayIntro(location.pathname));

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  // Safety net: never keep visitors on the intro longer than this.
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(finishIntro, 6000);
    return () => clearTimeout(t);
  }, [loading, finishIntro]);

  return (
    <LenisProvider>
      <DigitalCurtainTransition>
        <AnimatePresence mode="wait">
          {loading ? (
            <Loader key="loader" onComplete={finishIntro} onSkip={finishIntro} />
          ) : (
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/work" element={<Work />} />
              <Route path="/work/:id" element={<ProjectPage />} />
              <Route path="/process" element={<Process />} />
              <Route path="/team" element={<Team />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          )}
        </AnimatePresence>
      </DigitalCurtainTransition>
    </LenisProvider>
  );
}

export default function App() {
  const location = useLocation();
  const isAdmin = location.pathname === "/admin" || location.pathname.startsWith("/admin/");

  return (
    <>
      <Analytics />
      {isAdmin ? (
        <Suspense fallback={<div className="min-h-screen grid place-items-center text-sm text-gray-500">Loading dashboard…</div>}>
          <AdminApp />
        </Suspense>
      ) : (
        <PublicSite />
      )}
    </>
  );
}
