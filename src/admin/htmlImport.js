// Reads a project's HTML file and pulls out the details the Work pages show:
// title, category, year, description, images, live URL, problem, solution,
// features, technologies, tags and highlights.
//
// It understands three kinds of file, best first:
//   1. Explicit data: <script type="application/json" id="project-data">{...}</script>
//      with the same keys as the project form (title, description, images, ...).
//   2. Marked-up pages: elements with data-project="title" / "description" /
//      "problem" / "solution" / "feature" / "technology" / "tag" / "image" ...
//   3. Any ordinary web page: meta tags, headings, paragraphs and images.
// Everything runs in the browser. The HTML itself is never uploaded; images and
// videos the admin picked alongside it are, if the page uses them.

const KNOWN_TECH = [
  "React.js", "React", "Next.js", "Vue.js", "Vue", "Nuxt", "Angular", "Svelte", "TypeScript", "JavaScript",
  "Tailwind CSS", "Bootstrap", "Sass", "GSAP", "Framer Motion", "Three.js", "jQuery",
  "Node.js", "Express.js", "Express", "NestJS", "PHP", "Laravel", "Django", "Flask", "Python", "Java", "Spring Boot",
  "MongoDB", "PostgreSQL", "MySQL", "Firebase", "Supabase", "Redis", "GraphQL", "REST API",
  "Flutter", "Dart", "React Native", "Kotlin", "Swift", "Android", "iOS",
  "WordPress", "Shopify", "WooCommerce", "Webflow", "Frappe", "ERPNext",
  "Vercel", "Netlify", "AWS", "Docker", "Stripe", "Razorpay", "Cloudinary", "Figma",
];

// Same canonical name for spelling variants.
const TECH_ALIASES = { React: "React.js", Express: "Express.js", Vue: "Vue.js" };

const CATEGORY_RULES = [
  [/flutter|android|ios app|mobile app|react native|play store|app store/i, "Mobile Development"],
  [/ui\/ux|ux design|figma|prototype|wireframe/i, "UI/UX Design"],
  [/erp|crm|dashboard|saas|inventory|management system|portal|billing software|subscription/i, "Full Stack"],
  [/website|landing page|e-?commerce|web app|web application/i, "Web Development"],
];

const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

function meta(doc, ...names) {
  for (const n of names) {
    const el = doc.querySelector(`meta[name="${n}"], meta[property="${n}"]`);
    const v = clean(el?.getAttribute("content"));
    if (v) return v;
  }
  return "";
}

// Files the admin picked together with the HTML (its images and videos), by
// lower-case file name. Set only while one file is being parsed, which runs
// without awaiting, so imports can't interleave.
let pickedAssets = new Map();
const ASSET = "asset:";

const fileName = (src) => decodeURIComponent(String(src).split(/[?#]/)[0].split("/").pop() || "").toLowerCase();

function absolute(url, base) {
  if (!url || url.startsWith("data:")) return null;
  if (url.startsWith(ASSET)) return url;
  // A relative path that matches a picked file becomes a placeholder,
  // replaced by the uploaded file's address after parsing.
  if (!/^https?:/i.test(url) && pickedAssets.has(fileName(url))) return ASSET + fileName(url);
  try {
    return new URL(url, base || undefined).href;
  } catch {
    return null; // relative path with no base to resolve against
  }
}

// Text of the paragraphs/list items that follow a heading, up to the next heading.
function sectionAfter(heading) {
  const parts = [];
  let el = heading.nextElementSibling;
  while (el && !/^H[1-4]$/.test(el.tagName)) {
    const t = clean(el.textContent);
    if (t) parts.push(t);
    el = el.nextElementSibling;
  }
  return parts;
}

function findSection(doc, pattern) {
  const h = [...doc.querySelectorAll("h1,h2,h3,h4")].find((x) => pattern.test(clean(x.textContent)));
  return h ? sectionAfter(h) : null;
}

function listAfter(doc, pattern) {
  const h = [...doc.querySelectorAll("h1,h2,h3,h4")].find((x) => pattern.test(clean(x.textContent)));
  if (!h) return null;
  const items = [];
  let el = h.nextElementSibling;
  while (el && !/^H[1-4]$/.test(el.tagName)) {
    el.querySelectorAll?.("li").forEach((li) => items.push(clean(li.textContent)));
    el = el.nextElementSibling;
  }
  return items.filter(Boolean);
}

function fromJson(doc) {
  const el = doc.querySelector('script#project-data[type="application/json"], script[type="application/json"][data-project]');
  if (!el) return null;
  try {
    const data = JSON.parse(el.textContent);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

function fromDataAttributes(doc, base) {
  const one = (k) => clean(doc.querySelector(`[data-project="${k}"]`)?.textContent);
  const many = (k) => [...doc.querySelectorAll(`[data-project="${k}"]`)].map((e) => clean(e.textContent)).filter(Boolean);
  if (!doc.querySelector("[data-project]")) return null;
  const images = [...doc.querySelectorAll('[data-project="image"]')]
    .map((e) => absolute(e.getAttribute("src") || e.getAttribute("href") || e.textContent, base))
    .filter(Boolean);
  const features = [...doc.querySelectorAll('[data-project="feature"]')].map((e) => ({
    title: clean(e.querySelector("[data-feature-title], h3, h4, strong")?.textContent) || clean(e.textContent).slice(0, 60),
    description: clean(e.querySelector("[data-feature-description], p")?.textContent),
  }));
  return {
    title: one("title"),
    category: one("category"),
    year: one("year"),
    description: one("description"),
    liveUrl: doc.querySelector('[data-project="liveUrl"]')?.getAttribute("href") || one("liveUrl"),
    githubUrl: doc.querySelector('[data-project="githubUrl"]')?.getAttribute("href") || one("githubUrl"),
    problem: one("problem"),
    solution: one("solution"),
    features,
    technologies: many("technology"),
    tags: many("tag"),
    achievements: many("highlight").concat(many("achievement")),
    images,
  };
}

function fromPage(doc, base, warnings) {
  // Page titles look like "Name · Tagline" or "Name – What it is | Case Study".
  // Keep the name (minus "by Company") and a descriptive tagline; on landing
  // pages the <h1> is usually a slogan, so it's only the last resort.
  const h1 = clean(doc.querySelector("h1")?.textContent);
  const rawTitle = meta(doc, "og:title", "twitter:title") || clean(doc.title) || h1;
  const parts = rawTitle.split(/\s[|–—·•:-]\s/).map(clean).filter(Boolean);
  const name = (parts[0] || rawTitle).replace(/\s+by\s+.+$/i, "");
  const tagline = parts.slice(1).find((t) => !/^(home|case study|portfolio|project|official site|welcome)$/i.test(t));
  const title = tagline && name.length < 30 ? `${name} – ${tagline}` : name;

  const firstPara = [...doc.querySelectorAll("main p, article p, section p, p")]
    .map((p) => clean(p.textContent))
    .find((t) => t.length > 60);
  const description = meta(doc, "description", "og:description", "twitter:description") || firstPara || "";

  // Images: social preview first, then page images (skipping icons/logos).
  let skippedRelative = 0;
  const imgs = [];
  const og = meta(doc, "og:image", "twitter:image");
  if (og) imgs.push(absolute(og, base));
  doc.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src") || img.getAttribute("data-src") || "";
    const w = Number(img.getAttribute("width") || 0);
    if (!src || /\.svg(\?|$)/i.test(src) || /logo|icon|favicon|avatar|sprite/i.test(src) || (w && w < 200)) return;
    const abs = absolute(src, base);
    if (abs) imgs.push(abs);
    else skippedRelative++;
  });
  if (skippedRelative) {
    warnings.push(
      `${skippedRelative} image${skippedRelative > 1 ? "s are" : " is"} stored next to the HTML file. Import again and select the HTML file together with ${skippedRelative > 1 ? "those images" : "that image"}, or upload ${skippedRelative > 1 ? "them" : "it"} in Images.`
    );
  }

  const videos = findVideos(doc, base, warnings);
  if (!imgs.length) warnings.push("No images found in the file. Upload a cover image and screenshots in Images.");

  const text = clean(doc.body?.textContent);

  // A technology counts if the page text names it, or the page loads it.
  const loaded = [...doc.querySelectorAll("script[src], link[href]")]
    .map((e) => (e.getAttribute("src") || e.getAttribute("href") || "").toLowerCase())
    .join(" ");
  const escape = (t) => t.replace(/[.+]/g, "\\$&");
  const techFromText = uniq(
    KNOWN_TECH.filter(
      (t) =>
        new RegExp(`(^|[^\\w.])${escape(t)}([^\\w]|$)`, "i").test(text) ||
        (t.length > 3 && loaded.includes(t.toLowerCase().replace(/\.js$/, "").replace(/\s.*/, "")))
    ).map((t) => TECH_ALIASES[t] || t)
  );

  const keywords = meta(doc, "keywords").split(",").map(clean).filter((k) => k && k.length < 30);

  // Features: blocks under a features section. A section counts if its id or
  // class says "feature", or its heading reads like one. Pricing, steps,
  // contact and about sections are skipped.
  const features = [];
  const skip = /pric|plan|how it|step|contact|who is|about|team|faq|testimonial|footer/i;
  const roots = [...doc.querySelectorAll("section, [id], [class*=feature]")].filter((el) => {
    const label = `${el.id} ${el.className}`;
    const heading = clean(el.querySelector("h2, h3")?.textContent);
    if (skip.test(label) || skip.test(heading)) return false;
    return /feature/i.test(label) || /feature|what .* does|what we (built|did)|capabilit|for owners|highlights/i.test(heading);
  });
  const seen = new Set();
  for (const root of roots) {
    root.querySelectorAll("h3, h4").forEach((h) => {
      const t = clean(h.textContent);
      if (!t || seen.has(t) || features.length >= 12) return;
      seen.add(t);
      const p = h.nextElementSibling;
      features.push({ title: t.slice(0, 80), description: p && /^(P|DIV|SPAN)$/.test(p.tagName) ? clean(p.textContent) : "" });
    });
    root.querySelectorAll("li").forEach((li) => {
      if (features.length >= 12 || li.closest("nav")) return;
      const [t, ...rest] = clean(li.textContent).split(/[:–—-]\s/);
      const title = clean(t).slice(0, 80);
      if (!title || seen.has(title)) return;
      seen.add(title);
      features.push({ title, description: clean(rest.join(" - ")) });
    });
  }

  // Fallback for pages without sections: items after a "features" heading.
  if (!features.length) {
    const h = [...doc.querySelectorAll("h2,h3")].find((x) => /feature|what we (built|did)|highlights|capabilities/i.test(x.textContent));
    let el = h?.nextElementSibling;
    while (el && el.tagName !== h.tagName && features.length < 12) {
      el.querySelectorAll?.("li, h3, h4").forEach((item) => {
        if (features.length >= 12) return;
        if (item.tagName === "LI") {
          const [t, ...rest] = clean(item.textContent).split(/[:–—-]\s/);
          features.push({ title: clean(t).slice(0, 80), description: clean(rest.join(" - ")) });
        } else {
          const p = item.nextElementSibling;
          features.push({ title: clean(item.textContent), description: p?.tagName === "P" ? clean(p.textContent) : "" });
        }
      });
      el = el.nextElementSibling;
    }
  }

  const problem = findSection(doc, /problem|challenge|the brief|background|overview/i)?.join(" ") || "";
  const solution = findSection(doc, /solution|approach|what we did|how we/i)?.join(" ") || "";
  let achievements = listAfter(doc, /result|outcome|impact|achievement|highlight/i) || [];
  if (!achievements.length) {
    const h = [...doc.querySelectorAll("h2, h3")].find((x) => /why|who is behind|trust|benefit|result|outcome/i.test(x.textContent));
    const scope = h?.closest("section") || h?.parentElement;
    achievements = [...(scope?.querySelectorAll("b, strong") || [])]
      .map((b) => {
        const head = clean(b.textContent);
        const rest = clean(b.parentElement.textContent.replace(b.textContent, ""));
        return rest ? `${head}: ${rest}` : head;
      })
      .filter((t) => t.length > 3)
      .slice(0, 8);
  }

  const yearMatch = (meta(doc, "article:published_time", "date") || text).match(/\b(20[1-3]\d)\b/);
  const about = `${title} ${description} ${keywords.join(" ")}`;
  const category =
    (CATEGORY_RULES.find(([re]) => re.test(about)) || CATEGORY_RULES.find(([re]) => re.test(text.slice(0, 4000))) || [])[1] || "";

  return {
    title,
    category,
    year: yearMatch ? yearMatch[1] : "",
    description,
    liveUrl: absolute(doc.querySelector('link[rel="canonical"]')?.getAttribute("href") || meta(doc, "og:url"), base) || "",
    problem,
    solution,
    features,
    technologies: techFromText,
    tags: keywords.slice(0, 8),
    achievements,
    images: uniq(imgs),
    videos,
  };
}

const VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

// Videos on the page: <video> files, video links used by tab/playlist buttons
// (data-src, data-video, href), and YouTube/Vimeo embeds. A video's title is
// the text of the button that plays it, else its file name.
function findVideos(doc, base, warnings) {
  const titleFor = (src) => {
    const btn = [...doc.querySelectorAll("[data-src], [data-video], a[href]")].find(
      (el) => (el.getAttribute("data-src") || el.getAttribute("data-video") || el.getAttribute("href")) === src && clean(el.textContent)
    );
    if (btn) return clean(btn.textContent);
    const file = decodeURIComponent(src.split(/[?#]/)[0].split("/").pop() || "");
    return file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Demo video";
  };

  const sources = uniq([
    ...[...doc.querySelectorAll("video[src], video source[src]")].map((v) => v.getAttribute("src")),
    ...[...doc.querySelectorAll("[data-src], [data-video], a[href]")]
      .map((el) => el.getAttribute("data-src") || el.getAttribute("data-video") || el.getAttribute("href"))
      .filter((u) => u && VIDEO_FILE.test(u)),
  ]);

  const found = [];
  const relative = [];
  for (const src of sources) {
    const url = absolute(src, base);
    if (url) found.push({ title: titleFor(src), url });
    else relative.push(`${titleFor(src)} (${src})`);
  }
  doc.querySelectorAll("iframe[src]").forEach((f) => {
    const src = f.getAttribute("src");
    if (/youtube(-nocookie)?\.com|youtu\.be|vimeo\.com/i.test(src)) {
      found.push({ title: clean(f.getAttribute("title")) || "Demo video", url: absolute(src, "https://example.com") });
    }
  });
  if (relative.length) {
    warnings.push(
      `${relative.length} video${relative.length > 1 ? "s are" : " is"} stored next to the HTML file: ${relative.join("; ")}. Import again and select the HTML file together with ${relative.length > 1 ? "these videos" : "this video"}, or upload ${relative.length > 1 ? "them" : "it"} in Demo videos.`
    );
  }
  return found;
}

const LABELS = {
  title: "title",
  category: "category",
  year: "year",
  description: "description",
  liveUrl: "live site link",
  githubUrl: "GitHub link",
  image: "cover image",
  images: "gallery images",
  videos: "demo videos",
  problem: "problem",
  solution: "solution",
  features: "features",
  technologies: "technologies",
  tags: "tags",
  achievements: "highlights",
};

const isEmpty = (v) => v == null || v === "" || (Array.isArray(v) && v.length === 0);

export async function importProjectHtml(file, assets = []) {
  const html = await file.text();
  pickedAssets = new Map(assets.map((f) => [f.name.toLowerCase(), f]));
  try {
    return await finishImport(await parseProject(html), assets);
  } finally {
    pickedAssets = new Map();
  }
}

// Parses the page (synchronously, while pickedAssets is set).
function parseProject(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const warnings = [];
  const base =
    doc.querySelector("base[href]")?.getAttribute("href") ||
    doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ||
    meta(doc, "og:url") ||
    "";

  const data = fromJson(doc) || fromDataAttributes(doc, base) || fromPage(doc, base, warnings);

  // Tidy into the project form's shape.
  const images = uniq((data.images || []).map((u) => absolute(u, base)).filter(Boolean)).slice(0, 12);
  const project = {
    title: clean(data.title),
    category: clean(data.category),
    year: clean(String(data.year || "")),
    description: clean(data.description),
    liveUrl: clean(data.liveUrl),
    githubUrl: clean(data.githubUrl),
    image: absolute(data.image, base) || images[0] || "",
    images,
    problem: clean(data.problem),
    solution: clean(data.solution),
    features: (data.features || [])
      .map((f) => (typeof f === "string" ? { title: clean(f), description: "" } : { title: clean(f.title), description: clean(f.description) }))
      .filter((f) => f.title),
    technologies: uniq((data.technologies || []).map(clean)),
    tags: uniq((data.tags || []).map(clean)),
    achievements: uniq((data.achievements || []).map(clean)),
    videos: (data.videos || [])
      .map((v, i) => (typeof v === "string" ? { title: `Video ${i + 1}`, url: v } : v))
      .map((v) => ({ title: clean(v.title), url: absolute(v.url, base) || "" }))
      .filter((v) => v.url),
  };
  if (!project.title) warnings.push("No title found; add one before saving.");

  return { project, warnings };
}

// Uploads picked files the page refers to, then reports what was found.
async function finishImport({ project, warnings }, assets) {
  const pending = new Set(
    [project.image, ...project.images, ...project.videos.map((v) => v.url)].filter((u) => u?.startsWith(ASSET))
  );
  const uploaded = new Map();
  if (pending.size) {
    const { uploadImage, uploadVideo } = await import("./media");
    for (const ref of pending) {
      const f = assets.find((x) => x.name.toLowerCase() === ref.slice(ASSET.length));
      try {
        uploaded.set(ref, f.type.startsWith("video/") ? await uploadVideo(f, "projects/videos") : await uploadImage(f, "projects"));
      } catch (e) {
        warnings.push(`Couldn't upload ${f.name}: ${e.message}`);
      }
    }
  }
  const swap = (u) => (u?.startsWith(ASSET) ? uploaded.get(u) || "" : u);
  project.image = swap(project.image);
  project.images = project.images.map(swap).filter(Boolean);
  project.videos = project.videos.map((v) => ({ ...v, url: swap(v.url) })).filter((v) => v.url);
  if (!project.image && project.images[0]) project.image = project.images[0];

  const unused = assets.filter((f) => !pending.has(ASSET + f.name.toLowerCase()));
  if (unused.length) warnings.push(`Not used by the page, so not uploaded: ${unused.map((f) => f.name).join(", ")}.`);

  const found = Object.keys(LABELS).filter((k) => !isEmpty(project[k]));
  return { project, found: found.map((k) => LABELS[k]), warnings, uploadedCount: uploaded.size };
}

// Merge imported values into the form. By default only empty fields are filled.
export function mergeImported(form, imported, overwrite) {
  const next = { ...form };
  for (const [k, v] of Object.entries(imported)) {
    if (isEmpty(v)) continue;
    if (overwrite || isEmpty(next[k])) next[k] = v;
  }
  return next;
}
