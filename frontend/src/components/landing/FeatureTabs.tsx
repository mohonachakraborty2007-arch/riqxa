"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CalendarCheck, ChartColumn, Mic, type LucideIcon } from "lucide-react";

type Tab = { id: string; name: string; icon: LucideIcon; title: string; points: string[]; visual: ReactNode };

const BARS = [30, 55, 40, 75, 50, 90, 60, 35, 70, 45, 80, 55, 30];

const TABS: Tab[] = [
  {
    id: "voice",
    name: "Voice",
    icon: Mic,
    title: "Talk like you would on the phone",
    points: [
      "Your browser turns speech into text, and only the text is sent on.",
      "Replies are read aloud, and you can mute the voice any time.",
      "Prefer typing? Typed mode works in every browser.",
    ],
    visual: (
      <div className="flex h-full items-center justify-center gap-1.5">
        {BARS.map((height, i) => (
          <span key={i} className="w-1.5 rounded-full bg-[image:var(--gradient)]" style={{ height: `${height}%` }} />
        ))}
      </div>
    ),
  },
  {
    id: "booking",
    name: "Booking",
    icon: CalendarCheck,
    title: "Real slots, never double-booked",
    points: [
      "Open times come straight from the database.",
      "A slot can be booked only once, even if two people try together.",
      "A booking is confirmed only after the database accepts it.",
    ],
    visual: (
      <div className="flex h-full flex-col justify-center gap-2 text-sm">
        <p className="text-xs uppercase tracking-widest text-muted">Mon 8 Dec</p>
        <div className="flex flex-wrap gap-2">
          {["10:00 AM", "11:30 AM", "2:00 PM"].map((time, i) => (
            <span
              key={time}
              className={
                i === 0
                  ? "rounded-control bg-primary px-3 py-1.5 font-medium text-white shadow-glow"
                  : "rounded-control border border-line bg-card-alt px-3 py-1.5 text-fg"
              }
            >
              {time}
            </span>
          ))}
        </div>
        <p className="text-xs text-success">Booked for Asha Rao</p>
      </div>
    ),
  },
  {
    id: "admin",
    name: "Admin",
    icon: ChartColumn,
    title: "See exactly what happened",
    points: [
      "Conversations per day and the most asked topics.",
      "Every chat saved with a short summary and an outcome.",
      "Transcripts and every appointment, behind a login.",
    ],
    visual: (
      <div className="flex h-full items-end justify-between gap-2">
        {[35, 55, 30, 70, 50, 85, 60].map((height, i) => (
          <span key={i} className="flex-1 rounded-t-md bg-secondary/80" style={{ height: `${height}%` }} />
        ))}
      </div>
    ),
  },
];

/** Pill-style tabs. Arrow keys, Home and End move between them. */
export function FeatureTabs() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = (index + TABS.length) % TABS.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") select(active + 1);
    else if (event.key === "ArrowLeft") select(active - 1);
    else if (event.key === "Home") select(0);
    else if (event.key === "End") select(TABS.length - 1);
    else return;
    event.preventDefault();
  };

  const tab = TABS[active];

  return (
    <div>
      <div
        role="tablist"
        aria-label="A closer look at RIQXA"
        onKeyDown={onKeyDown}
        className="inline-flex gap-1 rounded-full border border-line bg-card/80 p-1 backdrop-blur"
      >
        {TABS.map(({ id, name, icon: Icon }, index) => (
          <button
            key={id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            id={`tab-${id}`}
            role="tab"
            type="button"
            aria-selected={index === active}
            aria-controls={`panel-${id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
              index === active ? "bg-primary text-white shadow-glow" : "text-muted hover:text-fg"
            }`}
          >
            <Icon className="size-4" strokeWidth={2.25} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>

      <div
        key={tab.id}
        id={`panel-${tab.id}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab.id}`}
        className="riqxa-fade-in mt-6 grid gap-6 rounded-card border border-line bg-card/80 p-6 shadow-card backdrop-blur md:grid-cols-2 md:p-8"
      >
        <div>
          <h3 className="font-heading text-2xl font-semibold text-fg">{tab.title}</h3>
          <ul className="mt-4 space-y-3 text-muted">
            {tab.points.map((point) => (
              <li key={point} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden="true" className="h-44 rounded-control border border-line bg-page/60 p-5">
          {tab.visual}
        </div>
      </div>
    </div>
  );
}
