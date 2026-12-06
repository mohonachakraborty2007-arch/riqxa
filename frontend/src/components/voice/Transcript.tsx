"use client";

import { useEffect, useRef } from "react";
import { cx } from "@/lib/cx";
import type { ChatMessage } from "@/lib/types";
import type { Status } from "@/hooks/useVoiceSession";

type Props = {
  messages: ChatMessage[];
  interim: string;
  status: Status;
};

export function Transcript({ messages, interim, status }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, interim, status]);

  return (
    <div
      ref={boxRef}
      role="log"
      aria-live="polite"
      aria-label="Conversation transcript"
      className="flex h-80 flex-col gap-3 overflow-y-auto rounded-control border border-line bg-card-alt p-4"
    >
      {messages.length === 0 && !interim && (
        <p className="m-auto max-w-xs text-center text-sm text-muted">
          Hi, I&apos;m the assistant for BrightPath Consulting. Ask about our services, prices or hours, or
          book an appointment. Tap the mic and speak, or type below.
        </p>
      )}

      {messages.map((m) => (
        <div key={m.id} className={cx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
          <p
            className={cx(
              "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm",
              m.role === "user" ? "bg-primary text-white" : "border border-line bg-card text-fg",
            )}
          >
            <span className="sr-only">{m.role === "user" ? "You: " : "Assistant: "}</span>
            {m.content}
          </p>
        </div>
      ))}

      {interim && (
        <div className="flex justify-end">
          <p className="max-w-[85%] rounded-2xl border border-dashed border-line px-4 py-2 text-sm italic text-muted">
            {interim}
          </p>
        </div>
      )}

      {status === "thinking" && (
        <p className="text-sm italic text-muted" aria-hidden="true">
          Thinking…
        </p>
      )}
    </div>
  );
}
