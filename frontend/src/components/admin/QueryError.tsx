"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import type { AdminApiError } from "@/lib/adminApi";
import { getSupabase } from "@/lib/supabase";

type Props = { error: AdminApiError; onRetry?: () => void };

export function QueryError({ error, onRetry }: Props) {
  const signOut = () => void getSupabase()?.auth.signOut();

  // The server said the login is no longer valid: sign out, and the gate sends you to the login page.
  useEffect(() => {
    if (error.status === 401) void getSupabase()?.auth.signOut();
  }, [error]);

  if (error.status === 403) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <h2 className="font-heading text-xl font-semibold text-fg">This account is not an admin</h2>
        <p className="mt-2 text-sm text-muted">
          You are signed in, but your email is not on the admin list. Sign in with an admin account.
        </p>
        <Button className="mt-4" variant="secondary" onClick={signOut}>
          Sign out
        </Button>
      </Card>
    );
  }
  return <ErrorBanner message={error.message} onRetry={onRetry} />;
}
