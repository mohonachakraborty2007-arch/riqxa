import Link from "next/link";

export const metadata = { title: "Privacy note | RIQXA" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-semibold text-fg">Privacy note</h1>
      <p className="mt-2 text-sm text-muted">RIQXA is a portfolio demo for a fictional business.</p>

      <div className="mt-6 space-y-4 text-fg">
        <p>
          When you use the voice demo, your browser turns your speech into text using its own speech service
          (in Chrome this is provided by Google). RIQXA does not record or store audio.
        </p>
        <p>
          The text of your messages is sent to our server and to Google Gemini to write the replies. The
          conversation, and any appointment you book, is stored in a database so the demo can show it again.
        </p>
        <p>Please do not enter real personal, financial or health information. Use made-up details.</p>
        <p>
          A small identifier is kept in your browser (local storage) so your conversation returns after a
          refresh. Ending the conversation removes it.
        </p>
      </div>

      <Link href="/demo" className="mt-8 inline-block text-link underline">
        Back to the demo
      </Link>
    </main>
  );
}
