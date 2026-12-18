/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const AdminContext = createContext({ session: null, user: null, isAdmin: false, checking: true });

export function AdminProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) {
      setIsAdmin(false);
      setChecking(false);
      return;
    }
    let alive = true;
    setChecking(true);
    supabase.rpc("bc_is_admin").then(({ data, error }) => {
      if (!alive) return;
      setIsAdmin(!error && data === true);
      setChecking(false);
    });
    return () => {
      alive = false;
    };
    // Re-check when the session first resolves (even to "signed out") and
    // whenever a different user signs in; token refreshes don't re-check.
  }, [session === undefined, session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AdminContext.Provider value={{ session, user: session?.user ?? null, isAdmin, checking: checking || session === undefined }}>
      {children}
    </AdminContext.Provider>
  );
}

export const useAdmin = () => useContext(AdminContext);
