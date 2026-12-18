// What the dashboard can edit, and how each form maps onto its table.
// Project and service fields mirror src/Data/Project.json and Services.json.

const PROJECT_CATEGORIES = ["Web Development", "Full Stack", "Mobile Development", "UI/UX Design", "Custom Software"];
const SERVICE_ICONS = ["Globe", "Palette", "Smartphone", "Code", "Plug", "Cloud", "Wrench"];

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const CONTENT = {
  projects: {
    table: "bc_projects",
    label: "Projects",
    singular: "project",
    folder: "projects",
    select: "id, sort_order, published, updated_at, data",
    publicPath: (row) => `/work/${row.id}`,
    listTitle: (row) => row.data?.title || "Untitled project",
    listSubtitle: (row) => [row.data?.category, row.data?.year].filter(Boolean).join(" · "),
    listImage: (row) => row.data?.image || row.data?.images?.[0],
    blank: () => ({ title: "", category: "Web Development", year: String(new Date().getFullYear()), size: "small", images: [], features: [], technologies: [], tags: [], achievements: [], metrics: {} }),
    toForm: (row) => ({ ...row.data }),
    toRow: (form) => ({ data: form }),
    validate: (form) => (!form.title?.trim() ? "Add a title." : null),
    sections: [
      {
        title: "Basics",
        fields: [
          { key: "title", label: "Title", required: true, wide: true },
          { key: "category", label: "Category", type: "combo", options: PROJECT_CATEGORIES, hint: "Used by the filters on the Work page." },
          { key: "year", label: "Year", placeholder: "2025" },
          { key: "size", label: "Card size", type: "select", required: true, options: [{ value: "small", label: "Small (portrait)" }, { value: "large", label: "Large (wide, featured)" }] },
          { key: "liveUrl", label: "Live site URL", type: "url", placeholder: "https://" },
          { key: "githubUrl", label: "GitHub URL", type: "url", placeholder: "https://github.com/…" },
          { key: "description", label: "Short description", type: "textarea", rows: 3 },
        ],
      },
      {
        title: "Images",
        fields: [
          { key: "image", label: "Cover image", type: "image", hint: "Shown on the Work and Home pages." },
          { key: "images", label: "Gallery", type: "images", hint: "Shown on the project page. Drag order with the arrows." },
        ],
      },
      {
        title: "Case study",
        fields: [
          { key: "role", label: "Our role", placeholder: "Design & development" },
          { key: "duration", label: "Duration", placeholder: "2 months" },
          { key: "teamSize", label: "Team size", placeholder: "3 people" },
          { key: "problem", label: "Problem", type: "textarea" },
          { key: "solution", label: "Solution", type: "textarea" },
          { key: "features", label: "Features", type: "objlist", addLabel: "Add feature", fields: [{ key: "title", label: "Feature title" }, { key: "description", label: "Description", type: "textarea" }] },
          { key: "achievements", label: "Achievements", type: "lines", placeholder: "What you achieved" },
          { key: "technologies", label: "Technologies", type: "tags", placeholder: "React.js, Tailwind CSS…" },
          { key: "tags", label: "Tags", type: "tags" },
          { key: "metrics", label: "Metrics", type: "keyvalue" },
        ],
      },
    ],
  },

  services: {
    table: "bc_services",
    label: "Services",
    singular: "service",
    folder: "services",
    select: "id, slug, sort_order, published, updated_at, data",
    publicPath: (row) => `/services/${row.slug}`,
    listTitle: (row) => row.data?.title || row.slug,
    listSubtitle: (row) => `/services/${row.slug}`,
    listImage: () => null,
    blank: () => ({ slug: "", title: "", icon: "Globe", features: [], process: [], technologies: [], caseStudies: [], benefits: [] }),
    toForm: (row) => ({ ...row.data, slug: row.slug }),
    toRow: (form) => {
      const { slug, ...data } = form;
      return { slug: slugify(slug || form.title), data };
    },
    validate: (form) => {
      if (!form.title?.trim()) return "Add a title.";
      if (!slugify(form.slug || form.title)) return "Add a web address (slug).";
      return null;
    },
    sections: [
      {
        title: "Basics",
        fields: [
          { key: "title", label: "Title", required: true },
          { key: "slug", label: "Web address", placeholder: "web-development", hint: "The part after /services/. Left blank, it's made from the title." },
          { key: "number", label: "Number", placeholder: "01" },
          { key: "icon", label: "Icon", type: "select", required: true, options: SERVICE_ICONS },
          { key: "description", label: "Short description", type: "textarea", rows: 3 },
          { key: "detailedDescription", label: "Detailed description", type: "textarea", rows: 5 },
        ],
      },
      {
        title: "Details",
        fields: [
          { key: "features", label: "Features", type: "lines" },
          { key: "process", label: "Process steps", type: "objlist", addLabel: "Add step", fields: [{ key: "step", label: "Step number (01)" }, { key: "title", label: "Step title" }, { key: "description", label: "Description", type: "textarea" }] },
          { key: "technologies", label: "Technologies", type: "tags" },
          { key: "caseStudies", label: "Case studies", type: "objlist", addLabel: "Add case study", fields: [{ key: "title", label: "Title" }, { key: "description", label: "Description", type: "textarea" }] },
          { key: "benefits", label: "Benefits", type: "lines" },
        ],
      },
    ],
  },

  team: {
    table: "bc_team",
    label: "Team",
    singular: "team member",
    folder: "team",
    select: "id, sort_order, published, updated_at, name, role, bio, image, socials",
    publicPath: () => "/team",
    listTitle: (row) => row.name,
    listSubtitle: (row) => row.role,
    listImage: (row) => row.image,
    blank: () => ({ name: "", role: "", bio: "", image: "", socials: [{ platform: "linkedin", url: "" }] }),
    toForm: (row) => ({ name: row.name, role: row.role, bio: row.bio, image: row.image, socials: row.socials || [] }),
    toRow: (form) => ({
      name: form.name.trim(),
      role: form.role || "",
      bio: form.bio || "",
      image: form.image || "",
      socials: (form.socials || []).map((s) => ({ platform: (s.platform || "").toLowerCase().trim(), url: (s.url || "").trim() })).filter((s) => s.platform || s.url),
    }),
    validate: (form) => (!form.name?.trim() ? "Add a name." : null),
    sections: [
      {
        title: "Person",
        fields: [
          { key: "name", label: "Name", required: true },
          { key: "role", label: "Role", placeholder: "Lead Frontend Engineer" },
          { key: "bio", label: "Short bio", type: "textarea", rows: 3 },
          { key: "image", label: "Photo", type: "image" },
          { key: "socials", label: "Social links", type: "objlist", addLabel: "Add link", fields: [{ key: "platform", label: "Platform: linkedin, twitter, github or dribbble" }, { key: "url", label: "https://…" }] },
        ],
      },
    ],
  },
};
