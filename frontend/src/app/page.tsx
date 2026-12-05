"use client";

import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api";

type Status = "checking" | "online" | "offline";

export default function Home() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    getHealth().then((ok) => setStatus(ok ? "online" : "offline"));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2">
      <h1 className="text-3xl font-semibold">RIQXA</h1>
      <p aria-live="polite">Backend: {status}</p>
    </main>
  );
}