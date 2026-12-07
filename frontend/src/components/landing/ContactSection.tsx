"use client";

import { useState, type FormEvent } from "react";
import { Mail, Send } from "lucide-react";

const FIELD =
  "w-full rounded-control border border-line bg-page/60 px-3 py-2.5 text-fg placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

/**
 * There is no contact backend, so the form opens the visitor's own email app with the message filled in.
 * Nothing is stored by this site.
 */
export function ContactSection({ email }: { email: string }) {
  const [opened, setOpened] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const from = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const subject = `RIQXA message from ${name}`;
    const body = `${message}\n\n${name}\n${from}`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-20 py-14">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <span className="inline-flex rounded-full border border-line bg-card-alt px-3 py-1 text-xs font-medium uppercase tracking-widest text-muted">
            Contact
          </span>
          <h2 id="contact-title" className="mt-4 font-heading text-3xl font-semibold text-fg">
            Say hello
          </h2>
          <p className="mt-2 max-w-md text-muted">
            Feedback, questions or a collaboration idea? Send a note and I will reply by email.
          </p>
          <a href={`mailto:${email}`} className="mt-6 inline-flex items-center gap-2 text-link underline">
            <Mail className="size-4" aria-hidden="true" />
            {email}
          </a>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-card border border-line bg-card/80 p-6 shadow-card backdrop-blur"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-fg">
                Name
              </label>
              <input id="contact-name" name="name" type="text" required autoComplete="name" className={FIELD} placeholder="Your name" />
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-fg">
                Email
              </label>
              <input id="contact-email" name="email" type="email" required autoComplete="email" className={FIELD} placeholder="you@example.com" />
            </div>
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-fg">
              Message
            </label>
            <textarea id="contact-message" name="message" required rows={5} className={`${FIELD} resize-y`} placeholder="What would you like to say?" />
          </div>
          <button
            type="submit"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary font-medium text-white shadow-glow transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            Send message
            <Send className="size-4" aria-hidden="true" />
          </button>
          <p role="status" className="min-h-5 text-sm text-muted">
            {opened ? `Your email app should open. If it does not, write to ${email}.` : "This opens your email app. Nothing is stored on this site."}
          </p>
        </form>
      </div>
    </section>
  );
}
