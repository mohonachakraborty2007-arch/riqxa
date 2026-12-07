import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "Privacy note | RIQXA",
  description: "What the RIQXA demo collects, where it goes and how long it is kept.",
};

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-heading text-xl font-semibold text-fg">{title}</h2>
      <div className="mt-2 space-y-3 text-fg">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/" className="font-heading text-lg font-semibold text-fg">
        RIQXA
      </Link>
      <h1 className="mt-6 font-heading text-3xl font-semibold text-fg">Privacy note</h1>
      <p className="mt-2 text-sm text-muted">
        RIQXA is a portfolio demo for a fictional business. This page explains what it does with your data.
      </p>

      <Block title="What is collected">
        <p>
          The text of your messages, the replies, the time and length of the conversation, and a short summary made
          when you end it. If you book an appointment, the name and phone number or email you give are saved with it.
        </p>
        <p>No audio is recorded or stored.</p>
      </Block>

      <Block title="How voice works">
        <p>
          When you use the microphone, your browser turns your speech into text using its own speech service. In
          Chrome and Edge that service is run by the browser maker, so your audio may be processed by them under their
          own privacy terms. RIQXA only receives the text.
        </p>
      </Block>

      <Block title="Who else sees it">
        <p>
          Your messages are sent to Google Gemini to write replies, and are stored in a Supabase database. Only
          signed-in admins can read stored conversations and bookings.
        </p>
      </Block>

      <Block title="What stays in your browser">
        <p>
          A conversation id and a private token are kept in your browser (local storage) so your conversation returns
          after a refresh. Ending the conversation removes them. There are no advertising or tracking cookies.
        </p>
      </Block>

      <Block title="How long it is kept">
        <p>
          Demo conversations are kept only to show how the product works, and may be deleted at any time. To ask for
          your conversation to be deleted, contact the project owner and mention the time of your conversation.
        </p>
      </Block>

      <Block title="Please do not share real details">
        <p>Use made-up names and contact details. Do not enter financial, health or other sensitive information.</p>
      </Block>

      <Link href="/demo" className="mt-10 inline-block text-link underline">
        Back to the demo
      </Link>
    </main>
  );
}
