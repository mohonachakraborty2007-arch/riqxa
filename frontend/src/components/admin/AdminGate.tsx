"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { useAdminSession } from "@/hooks/useAdminSession";
import { AdminShell } from "./AdminShell";

/**
 * Sends visitors who are not signed in to the login page. This only improves the experience:
 * the real protection is the backend, which rejects every admin request without a valid admin login.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const session = useAdminSession();
  const router = useRouter();

  useEffect(() => {
    if (session.status === "signedOut") router.replace("/admin/login");
  }, [session.status, router]);

  if (session.status === "unconfigured") {
    return (
      <main className="mx-auto max-w-lg p-6">
        <Card>
          <h1 className="font-heading text-xl font-semibold text-fg">Admin sign-in is not set up</h1>
          <p className="mt-2 text-sm text-muted">
            Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to frontend/.env.local, then restart the
            frontend.
          </p>
        </Card>
      </main>
    );
  }

  if (session.status !== "signedIn") {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-muted" role="status">
        <Spinner />
        <span>Checking your sign-in…</span>
      </div>
    );
  }

  return <AdminShell email={session.email}>{children}</AdminShell>;
}
