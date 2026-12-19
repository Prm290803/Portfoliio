import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import servicesData from "../Data/Services.json";
import projectsData from "../Data/Project.json";

// Page titles, descriptions and canonical links. index.html holds the
// homepage values for crawlers that don't run JavaScript; this keeps them
// right for every other route once the app loads.

export const SITE_URL = "https://www.buildcrew.co.in";
const BRAND = "BuildCrew";
const DEFAULT_DESCRIPTION =
  "BuildCrew helps businesses attract more customers online through professional websites, eCommerce solutions, SEO services and digital growth strategies.";

const PAGES = {
  "/": {
    title: "BuildCrew | Need a Website for Your Business? Get More Customers Online",
    description: DEFAULT_DESCRIPTION,
  },
  "/about": {
    title: `About Us | ${BRAND}`,
    description: "Meet BuildCrew, a web development studio that builds fast, modern websites that help businesses grow online.",
  },
  "/services": {
    title: `Services: Websites, eCommerce & SEO | ${BRAND}`,
    description: "Website development, eCommerce stores, SEO, UI/UX design and web applications built to bring your business more customers.",
  },
  "/work": {
    title: `Our Work | ${BRAND}`,
    description: "Websites and web apps BuildCrew has designed and built for businesses, with the results they delivered.",
  },
  "/process": {
    title: `Our Process | ${BRAND}`,
    description: "How BuildCrew takes a website from first call to launch: discovery, design, development, testing and support.",
  },
  "/team": {
    title: `Our Team | ${BRAND}`,
    description: "The designers and developers behind BuildCrew.",
  },
  "/contact": {
    title: `Contact Us | ${BRAND}`,
    description: "Tell us about your project. BuildCrew replies within 24 hours.",
  },
};

const NOT_FOUND = {
  title: `Page not found | ${BRAND}`,
  description: DEFAULT_DESCRIPTION,
  noindex: true,
};

const clip = (text, max = 160) =>
  !text || text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

/** Meta for a path. Detail pages use the bundled JSON as their source. */
export function metaFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (PAGES[path]) return { ...PAGES[path], path };

  let m = path.match(/^\/services\/([^/]+)$/);
  if (m) {
    const s = servicesData.services.find((x) => x.slug === m[1]);
    return {
      path,
      title: `${s ? s.title : "Services"} | ${BRAND}`,
      description: clip(s?.description) || PAGES["/services"].description,
    };
  }

  m = path.match(/^\/work\/([^/]+)$/);
  if (m) {
    const p = projectsData.projects.find((x) => String(x.id) === m[1]);
    return {
      path,
      title: `${p ? p.title : "Our Work"} | ${BRAND}`,
      description: clip(p?.description) || PAGES["/work"].description,
    };
  }

  return { ...NOT_FOUND, path };
}

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/** Keeps <head> in step with the current public route. */
export function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = metaFor(pathname);
    const url = SITE_URL + (meta.path === "/" ? "/" : meta.path);
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:url", url);
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);
    setCanonical(url);
    setMeta("name", "robots", meta.noindex ? "noindex, follow" : "index, follow, max-image-preview:large");
  }, [pathname]);

  return null;
}
