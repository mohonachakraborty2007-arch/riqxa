import Image from "next/image";
import Link from "next/link";
import {
  CalendarCheck,
  ChartColumn,
  Mic,
  ShieldCheck,
  Sparkles,
  Database,
} from "lucide-react";
import { ContactSection } from "@/components/landing/ContactSection";
import { CtaSection } from "@/components/landing/CtaSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { FeatureTabs } from "@/components/landing/FeatureTabs";
import { HeroScene } from "@/components/landing/HeroScene";
import { Section } from "@/components/landing/Section";
import { PageBackground } from "@/components/ui/PageBackground";

export const metadata = {
  title: "RIQXA - AI voice receptionist",
  description:
    "A browser-based AI voice receptionist that answers questions, books real appointments and reports to an admin dashboard. Portfolio demo.",
};

const FEATURES = [
  {
    icon: Mic,
    title: "Talk or type",
    text: "Speak to it in your browser, or type if you prefer. No app to install, and typed mode works everywhere.",
  },
  {
    icon: Sparkles,
    title: "Answers from facts only",
    text: "It answers from the business information it was given, and says so when it does not know.",
  },
  {
    icon: CalendarCheck,
    title: "Books real slots",
    text: "Appointments come from a live database. A slot can only be booked once, even if two people try at the same time.",
  },
  {
    icon: Database,
    title: "Saved summaries",
    text: "When a conversation ends, it is saved with a short summary, an outcome and a topic.",
  },
  {
    icon: ChartColumn,
    title: "Admin dashboard",
    text: "Admins sign in to see conversations per day, top topics, transcripts and every booking.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy first",
    text: "Visitors give consent before starting. No audio is stored, and admin pages need a login.",
  },
];

const STEPS = [
  { title: "Say hello", text: "Accept the short consent note and tap the microphone." },
  { title: "Ask or book", text: "Ask about hours, prices or services, or pick an open time and give your name." },
  { title: "Get a confirmation", text: "The booking is saved in the database and shown on screen only after it really succeeds." },
];

const STACK = ["Next.js", "React", "Tailwind CSS", "FastAPI", "Supabase", "Google Gemini", "Web Speech API"];

const FAQ = [
  {
    q: "Does it record my voice?",
    a: "No audio is stored. Your browser turns speech into text using its own speech service, and only the text is sent to the server.",
  },
  {
    q: "Which browsers support voice?",
    a: "Desktop Chrome and Edge. Other browsers, including Firefox and Brave, use typed mode.",
  },
  {
    q: "Is BrightPath Consulting a real business?",
    a: "No. It is a made-up business used for this demo. Please do not enter real personal details.",
  },
  {
    q: "Why was the first reply slow?",
    a: "The demo runs on free hosting that goes to sleep when nobody uses it. The first request can take up to a minute to wake it.",
  },
  {
    q: "Can the AI make mistakes?",
    a: "Yes. That is why bookings are only confirmed by the database, never by the AI's own words.",
  },
];

export default function HomePage() {
  // Set NEXT_PUBLIC_CONTACT_EMAIL to show the contact section.
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "";

  return (
    <>
      <PageBackground />
      <div className="relative z-10">
        {/* Hero: a 3D corridor that follows the mouse, with the logo at the far end. */}
        <div className="relative h-[100svh] min-h-[640px] overflow-hidden">
          <HeroScene />
          <div aria-hidden="true" className="riqxa-grain pointer-events-none absolute inset-0 opacity-[0.14]" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-page via-page/80 to-transparent"
          />

          <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-heading text-xl font-semibold text-fg">
              <Image src="/logo-small.png" alt="" width={32} height={32} className="size-8" />
              RIQXA
            </Link>
            <nav aria-label="Main" className="flex items-center gap-4 text-sm font-medium">
              <a href="#features" className="hidden text-fg hover:underline sm:inline">Features</a>
              <a href="#how-it-works" className="hidden text-fg hover:underline sm:inline">How it works</a>
              <a href="#faq" className="hidden text-fg hover:underline sm:inline">FAQ</a>
              {contactEmail && (
                <a href="#contact" className="hidden text-fg hover:underline sm:inline">Contact</a>
              )}
              <Link
                href="/demo"
                className="inline-flex h-10 items-center rounded-control bg-primary px-4 text-white shadow-glow transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                Try the demo
              </Link>
            </nav>
          </header>

          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-20 z-10 hidden justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted md:flex"
          >
            <span>RIQXA / AI voice agent</span>
            <span>[ answers · books · reports ]</span>
            <span>BrightPath Consulting</span>
          </p>

          <div className="absolute inset-x-0 bottom-0 z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pb-8 text-center sm:px-6 sm:pb-10">
            <h1 className="font-heading text-3xl font-semibold leading-tight text-fg sm:text-4xl lg:text-5xl">
              A receptionist that{" "}
              <span className="bg-[image:var(--gradient)] bg-clip-text text-transparent">answers, books and reports.</span>
            </h1>
            <p className="mt-3 max-w-lg text-base text-muted">
              Ask out loud, hear the answer and book a real appointment, all in your browser.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/demo"
                className="inline-flex h-12 items-center rounded-control bg-primary px-6 font-medium text-white shadow-glow transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                Try the voice demo
              </Link>
              <Link
                href="/admin/login"
                className="inline-flex h-12 items-center rounded-control border border-line bg-card/70 px-6 font-medium text-fg backdrop-blur transition-colors hover:bg-card-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                Admin sign in
              </Link>
            </div>
            <p aria-hidden="true" className="mt-6 hidden font-mono text-[11px] uppercase tracking-[0.18em] text-muted md:block">
              Move your cursor to look around
            </p>
          </div>
        </div>

        <main className="mx-auto max-w-6xl px-4 sm:px-6">
          <Section id="example" title="See it in action" intro="A typical conversation, from question to confirmed booking.">
            <div
              aria-label="Example conversation"
              role="img"
              className="mx-auto max-w-xl rounded-card border border-line bg-card/80 p-5 shadow-card backdrop-blur"
            >
              <div className="flex flex-col gap-3 text-sm">
                <p className="max-w-[85%] self-end rounded-2xl bg-primary px-4 py-2 text-white">
                  Do you have anything on Monday morning?
                </p>
                <p className="max-w-[85%] rounded-2xl border border-line bg-card-alt px-4 py-2 text-fg">
                  Yes, I have an Initial Consultation at 10:00 AM India time. Shall I book it?
                </p>
                <p className="max-w-[85%] self-end rounded-2xl bg-primary px-4 py-2 text-white">
                  Please do. My name is Asha Rao.
                </p>
                <p className="max-w-[85%] rounded-2xl border border-line bg-card-alt px-4 py-2 text-fg">
                  Done. Your Initial Consultation is booked for Monday at 10:00 AM.
                </p>
              </div>
            </div>
          </Section>

          <Section id="features" title="What it does" intro="Everything a small front desk does, without the waiting.">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-card border border-line bg-card/80 p-5 shadow-card backdrop-blur transition hover:border-primary/60 hover:shadow-glow">
                  <Icon className="size-6 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <h3 className="mt-3 font-heading text-lg font-semibold text-fg">{title}</h3>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="closer-look" title="A closer look" intro="Three parts that work together.">
            <FeatureTabs />
          </Section>

          <Section id="how-it-works" title="How it works">
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-card border border-line bg-card p-5 shadow-card">
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-3 font-heading text-lg font-semibold text-fg">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="stack" title="Built with">
            <ul className="flex flex-wrap gap-2">
              {STACK.map((item) => (
                <li key={item} className="rounded-full border border-line bg-card px-4 py-1.5 text-sm font-medium text-fg">
                  {item}
                </li>
              ))}
            </ul>
          </Section>

          <FaqSection items={FAQ} />

          {contactEmail && <ContactSection email={contactEmail} />}

          <CtaSection />
        </main>

        <footer className="mx-auto mt-6 max-w-6xl border-t border-line px-4 py-8 text-sm text-muted sm:px-6">
          <p>RIQXA is a portfolio project. BrightPath Consulting is a fictional business.</p>
          <p className="mt-2 flex flex-wrap gap-4">
            <Link href="/privacy" className="text-link underline">Privacy note</Link>
            <Link href="/demo" className="text-link underline">Voice demo</Link>
            <Link href="/admin/login" className="text-link underline">Admin</Link>
          </p>
        </footer>
      </div>
    </>
  );
}
