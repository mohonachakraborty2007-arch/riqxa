"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAdminSession } from "@/hooks/useAdminSession";
import { getSupabase } from "@/lib/supabase";

export default function AdminLoginPage() {
  const router = useRouter();
  const session = useAdminSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in: go straight to the dashboard.
  useEffect(() => {
    if (session.status === "signedIn") router.replace("/admin");
  }, [session.status, router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;
    setSubmitting(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setError(
        signInError.message.toLowerCase().includes("invalid login")
          ? "Wrong email or password."
          : "Could not sign in. Please try again.",
      );
      setSubmitting(false);
      return;
    }
    router.replace("/admin");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-4">
      <Card className="w-full max-w-sm">
        <h1 className="font-heading text-2xl font-semibold text-fg">Admin sign in</h1>
        <p className="mt-1 text-sm text-muted">RIQXA dashboard. Admins only.</p>

        {session.status === "unconfigured" ? (
          <p role="alert" className="mt-4 text-sm text-danger-text">
            Sign-in is not set up. Add the Supabase values to frontend/.env.local and restart the frontend.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-sm text-danger-text">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" loading={submitting}>
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
