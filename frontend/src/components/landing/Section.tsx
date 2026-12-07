import type { ReactNode } from "react";

type Props = { id?: string; title: string; intro?: string; children: ReactNode };

export function Section({ id, title, intro, children }: Props) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="scroll-mt-20 py-14">
      <h2 id={id ? `${id}-title` : undefined} className="font-heading text-3xl font-semibold text-fg">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}
