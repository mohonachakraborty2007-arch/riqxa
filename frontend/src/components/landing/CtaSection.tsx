import Link from "next/link";
import { Mic, ShieldCheck, Sparkles } from "lucide-react";

const POINTS = [
  { icon: ShieldCheck, text: "No audio stored" },
  { icon: Mic, text: "Voice in Chrome and Edge" },
  { icon: Sparkles, text: "Free, no sign-up" },
];

export function CtaSection() {
  return (
    <section aria-labelledby="cta-title" className="py-14">
      <div className="relative overflow-hidden rounded-card border border-line bg-card/60 px-6 py-16 text-center shadow-card backdrop-blur sm:py-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: "radial-gradient(rgba(196,176,255,0.55) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
            maskImage: "radial-gradient(ellipse at center, black 20%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 20%, transparent 70%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 h-48 w-2/3 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl"
        />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card-alt px-3 py-1 text-xs font-medium text-fg">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            Free to try
          </span>
          <h2 id="cta-title" className="mx-auto mt-5 max-w-2xl text-balance font-heading text-3xl font-semibold text-fg sm:text-5xl">
            Hear your front desk{" "}
            <em className="bg-[image:var(--gradient)] bg-clip-text pr-1 font-semibold text-transparent">talk back.</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted">
            Ask a question, book a slot, then open the admin dashboard and watch the conversation appear.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/demo"
              className="inline-flex h-12 items-center rounded-control bg-primary px-6 font-medium text-white shadow-glow transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              Try the voice demo
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-12 items-center rounded-control border border-line bg-card/70 px-6 font-medium text-fg transition-colors hover:bg-card-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              See how it works
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="size-4 text-secondary" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
