// Content for the public pages.
//
// Pages render instantly from the bundled JSON files (or from the copy cached
// on the last visit), then swap in the live content from Supabase once it
// arrives. If Supabase isn't configured or can't be reached, the site keeps
// showing the bundled content, so it never goes blank.
import { useEffect, useState } from "react";
// The Supabase library is large, so the public pages load it only when they
// need it (after first paint), instead of in the main bundle.
const supabaseConfigured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
const getClient = () => import("./supabase").then((m) => m.supabase);
import projectFile from "../Data/Project.json";
import servicesFile from "../Data/Services.json";
import teamFile from "../Data/Team.json";

const CACHE_PREFIX = "bc_content_v1_";

const loaders = {
  projects: async (supabase) => {
    const { data, error } = await supabase
      .from("bc_projects")
      .select("id, data")
      .eq("published", true)
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data.map((row) => ({ ...row.data, id: row.id }));
  },
  services: async (supabase) => {
    const { data, error } = await supabase
      .from("bc_services")
      .select("id, slug, data")
      .eq("published", true)
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data.map((row) => ({ ...row.data, id: row.id, slug: row.slug }));
  },
  team: async (supabase) => {
    const { data, error } = await supabase
      .from("bc_team")
      .select("id, name, role, bio, image, socials")
      .eq("published", true)
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data;
  },
};

const bundled = {
  projects: projectFile.projects || [],
  services: servicesFile.services || [],
  team: teamFile.team || [],
};

function readCache(kind) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + kind);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(kind, value) {
  try {
    localStorage.setItem(CACHE_PREFIX + kind, JSON.stringify(value));
  } catch {
    // storage full or blocked: ignore
  }
}

// One request per kind per page load, shared by every component that asks.
const inflight = {};
const fresh = {};

function fetchKind(kind) {
  if (!inflight[kind]) {
    inflight[kind] = getClient()
      .then((client) => loaders[kind](client))
      .then((rows) => {
        fresh[kind] = rows;
        writeCache(kind, rows);
        return rows;
      })
      .catch((err) => {
        console.warn(`Could not load ${kind} from Supabase; showing saved content.`, err);
        delete inflight[kind];
        return null;
      });
  }
  return inflight[kind];
}

function initial(kind) {
  if (!supabaseConfigured) return bundled[kind];
  return fresh[kind] || readCache(kind) || bundled[kind];
}

function useContent(kind) {
  const [items, setItems] = useState(() => initial(kind));
  const [ready, setReady] = useState(() => !supabaseConfigured || Boolean(fresh[kind]));

  useEffect(() => {
    if (!supabaseConfigured || fresh[kind]) return;
    let alive = true;
    fetchKind(kind).then((rows) => {
      if (!alive) return;
      if (rows) setItems(rows);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [kind]);

  return { items, ready };
}

export const useProjects = () => useContent("projects");
export const useServices = () => useContent("services");
export const useTeam = () => useContent("team");

// Saves a contact-form message so it shows up in the dashboard's Inquiries.
export async function submitInquiry(fields) {
  if (!supabaseConfigured) return { saved: false };
  const supabase = await getClient();
  const { error } = await supabase.from("bc_inquiries").insert({
    name: fields.name,
    email: fields.email,
    phone: fields.phone || null,
    company: fields.company || null,
    budget: fields.budget || null,
    service: fields.service || null,
    message: fields.message,
    source: (window.location.pathname + (document.referrer ? ` (from ${document.referrer})` : "")).slice(0, 300),
  });
  if (error) throw error;
  return { saved: true };
}
