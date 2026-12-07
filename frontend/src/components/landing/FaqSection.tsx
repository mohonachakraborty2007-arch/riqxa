import Link from "next/link";
import { ChevronDown } from "lucide-react";

type Item = { q: string; a: string };

function Column({ items }: { items: Item[] }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map(({ q, a }) => (
        <details
          key={q}
          name="faq"
          className="group rounded-card border border-line bg-card/80 shadow-card backdrop-blur transition-colors open:border-primary/50 open:bg-card-alt/80"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-card p-4 font-medium text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus [&::-webkit-details-marker]:hidden">
            {q}
            <ChevronDown
              className="size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180 group-open:text-fg"
              aria-hidden="true"
            />
          </summary>
          <p className="px-4 pb-4 text-sm text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}

/** Two columns on wide screens (even questions left, odd right). One answer opens at a time. */
export function FaqSection({ items }: { items: Item[] }) {
  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 py-14">
      <div className="max-w-2xl">
        <span className="inline-flex rounded-full border border-line bg-card-alt px-3 py-1 text-xs font-medium uppercase tracking-widest text-muted">
          FAQ
        </span>
        <h2 id="faq-title" className="mt-4 font-heading text-3xl font-semibold text-fg">
          Questions, answered
        </h2>
        <p className="mt-2 text-muted">Quick answers about voice, privacy and how the demo works.</p>
        <Link
          href="/demo"
          className="mt-5 inline-flex h-11 items-center rounded-control border border-line bg-card/70 px-5 font-medium text-fg transition-colors hover:bg-card-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          Or just try it
        </Link>
      </div>
      <div className="mt-8 grid items-start gap-3 md:grid-cols-2">
        <Column items={left} />
        <Column items={right} />
      </div>
    </section>
  );
}
