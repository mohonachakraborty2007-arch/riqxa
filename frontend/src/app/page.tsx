import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="font-heading text-4xl font-semibold text-fg">RIQXA</h1>
      <p className="text-lg text-muted">
        An AI voice receptionist. Ask questions, hear answers and book an appointment, all in your browser.
      </p>
      <Link
        href="/demo"
        className="inline-flex h-12 items-center justify-center rounded-control bg-primary px-6 font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        Try the voice demo
      </Link>
      <Link href="/privacy" className="text-sm text-link underline">
        Privacy note
      </Link>
    </main>
  );
}
