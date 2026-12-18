import { createClient } from "@supabase/supabase-js";

// Both values are public by design (Supabase protects data with row level
// security), so they are safe to ship in the browser bundle. Set them in
// Vercel → Project → Settings → Environment Variables, and in a local .env.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Read before the client consumes the link: true when the page was opened from
// a "reset your password" email.
export const openedFromRecoveryLink =
  typeof window !== "undefined" && /type=recovery/.test(window.location.hash);

export const supabaseConfigured = Boolean(url && key);

export const supabase = supabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

export const MEDIA_BUCKET = "bc-media";
