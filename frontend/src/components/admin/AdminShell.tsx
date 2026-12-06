"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CalendarCheck, LayoutDashboard, LogOut, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import { getSupabase } from "@/lib/supabase";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/conversations", label: "Conversations", icon: MessagesSquare, exact: false },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarCheck, exact: false },
];

export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const signOut = () => void getSupabase()?.auth.signOut();

  const links = (layout: "side" | "top") =>
    NAV.map(({ href, label, icon: Icon, exact }) => {
      const active = exact ? pathname === href : pathname.startsWith(href);
      return (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={cx(
            "flex shrink-0 items-center gap-2 rounded-control px-3 py-2 text-sm font-medium transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
            active ? "bg-primary text-white" : "text-fg hover:bg-card-alt",
            layout === "side" && "w-full",
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
          {label}
        </Link>
      );
    });

  return (
    <div className="min-h-screen bg-page lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      {/* Sidebar on large screens */}
      <aside className="hidden border-r border-line bg-card lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:p-4">
        <p className="px-3 py-2 font-heading text-xl font-semibold text-fg">RIQXA Admin</p>
        <nav aria-label="Admin" className="mt-4 flex flex-col gap-1">
          {links("side")}
        </nav>
        <div className="mt-auto border-t border-line pt-4">
          <p className="truncate px-3 text-xs text-muted" title={email}>{email}</p>
          <Button variant="ghost" className="mt-2 w-full justify-start" onClick={signOut}>
            <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Top bar with the menu on small screens */}
        <header className="sticky top-0 z-20 border-b border-line bg-card lg:hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2">
            <p className="font-heading text-lg font-semibold text-fg">RIQXA Admin</p>
            <Button variant="ghost" onClick={signOut} aria-label="Sign out">
              <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
          <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-4 pb-2">
            {links("top")}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
