// Writes dist/sitemap.xml after `vite build`, from the site's routes and the
// bundled content files. Runs automatically as part of `npm run build`.
// Projects or services that exist only in the dashboard aren't listed until
// they are also added to src/Data/*.json.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const SITE_URL = "https://www.buildcrew.co.in";
const read = (p) => JSON.parse(readFileSync(new URL(`../src/Data/${p}`, import.meta.url), "utf8"));

const pages = [
  { path: "/", priority: "1.0" },
  { path: "/services", priority: "0.9" },
  { path: "/work", priority: "0.9" },
  { path: "/about", priority: "0.7" },
  { path: "/process", priority: "0.6" },
  { path: "/team", priority: "0.5" },
  { path: "/contact", priority: "0.8" },
  ...read("Services.json").services.map((s) => ({ path: `/services/${s.slug}`, priority: "0.8" })),
  ...read("Project.json").projects.map((p) => ({ path: `/work/${p.id}`, priority: "0.6" })),
];

const today = new Date().toISOString().slice(0, 10);
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map(
    (p) => `  <url><loc>${SITE_URL}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`
  ),
  "</urlset>",
  "",
].join("\n");

const dist = new URL("../dist/", import.meta.url);
if (!existsSync(dist)) {
  console.error("dist/ not found. Run vite build first.");
  process.exit(1);
}
writeFileSync(new URL("sitemap.xml", dist), xml);
console.log(`sitemap.xml: ${pages.length} URLs`);
