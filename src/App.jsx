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
import { lazy, Suspense } from "react";
import ProjectPage from "./Pages/Work/ProjectPage";
import ServiceDetail from "./Pages/Services/ServiceDetails";
import { Analytics } from '@vercel/analytics/react';

// The dashboard is loaded only when someone opens /admin, so it adds nothing
// to the public site's bundle.
const AdminApp = lazy(() => import("./admin/AdminApp"));

function PublicSite() {
  const location = useLocation();
  return (
    <LenisProvider>
      <DigitalCurtainTransition>
        <AnimatePresence mode="wait">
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
