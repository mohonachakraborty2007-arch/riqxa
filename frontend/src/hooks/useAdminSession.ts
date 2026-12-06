"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export type AdminSession =
  | { status: "loading" }
  | { status: "unconfigured" }
  | { status: "signedOut" }
  | { status: "signedIn"; email: string };

function fromSession(session: Session | null): AdminSession {
  return session ? { status: "signedIn", email: session.user.email ?? "" } : { status: "signedOut" };
}

/** Reads the Supabase login after the page has loaded, so nothing mismatches during hydration. */
export function useAdminSession(): AdminSession {
  const [session, setSession] = useState<AdminSession>({ status: "loading" });

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSession(fromSession(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(fromSession(next));
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  return isSupabaseConfigured ? session : { status: "unconfigured" };
}
