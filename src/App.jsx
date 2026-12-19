import { Routes, Route, useLocation } from "react-router-dom";
import { LenisProvider } from "./Lenis";
import { RouteTransition } from "./components/PageTransition";
import HomePage from "./Pages/HomePage/homepage";
import './App.css'
import './index.css'
import { lazy, Suspense, useEffect } from "react";
import { Analytics } from '@vercel/analytics/react';
import { RouteSeo } from "./lib/seo";

// The homepage ships in the main bundle. Every other page is its own chunk,
// fetched in the background once the first page has loaded, so moving between
// pages never waits on the network.
const pageLoaders = {
  About: () => import("./Pages/About/about"),
  Contact: () => import("./Pages/Contact/contact"),
  Services: () => import("./Pages/Services/services"),
  ServiceDetail: () => import("./Pages/Services/ServiceDetails"),
  Work: () => import("./Pages/Work/Work"),
  ProjectPage: () => import("./Pages/Work/ProjectPage"),
  Process: () => import("./Pages/Process/Process"),
  Team: () => import("./Pages/Team/Team"),
  NotFound: () => import("./Pages/NotFound"),
};
const About = lazy(pageLoaders.About);
const Contact = lazy(pageLoaders.Contact);
const Services = lazy(pageLoaders.Services);
const ServiceDetail = lazy(pageLoaders.ServiceDetail);
const Work = lazy(pageLoaders.Work);
const ProjectPage = lazy(pageLoaders.ProjectPage);
const Process = lazy(pageLoaders.Process);
const Team = lazy(pageLoaders.Team);
const NotFound = lazy(pageLoaders.NotFound);

function usePreloadPages() {
  useEffect(() => {
    const load = () => Object.values(pageLoaders).forEach((fn) => fn().catch(() => {}));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(load, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(load, 1500);
    return () => clearTimeout(t);
  }, []);
}

// The dashboard is loaded only when someone opens /admin, so it adds nothing
// to the public site's bundle.
const AdminApp = lazy(() => import("./admin/AdminApp"));

function PublicSite() {
  usePreloadPages();
  return (
    <LenisProvider>
      <RouteSeo />
      <RouteTransition>
        {(location) => (
          <Suspense fallback={<div className="min-h-screen" />}>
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
          </Suspense>
        )}
      </RouteTransition>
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
