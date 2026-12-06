import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "./Notice";

type Props = {
  agreed: boolean;
  onAgreedChange: (value: boolean) => void;
  onStart: () => void;
  starting: boolean;
  canListen: boolean;
};

export function ConsentCard({ agreed, onAgreedChange, onStart, starting, canListen }: Props) {
  return (
    <Card className="mx-auto max-w-xl">
      <h1 className="font-heading text-2xl font-semibold text-fg">Talk to RIQXA</h1>
      <p className="mt-2 text-sm text-muted">
        A demo voice receptionist for a fictional business, BrightPath Consulting. It answers questions and
        books appointments.
      </p>

      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-fg">
        <li>Your words are turned into text by your browser&apos;s speech service.</li>
        <li>The text is sent to our server and an AI model (Google Gemini) to write replies.</li>
        <li>The conversation is stored for this demo. Please don&apos;t share real personal details.</li>
      </ul>
      <p className="mt-3 text-sm">
        <Link href="/privacy" className="text-link underline">
          Read the privacy note
        </Link>
      </p>

      {!canListen && (
        <div className="mt-4">
          <Notice>
            This browser doesn&apos;t support voice input, so you&apos;ll use typed mode. For voice, open this
            page in desktop Chrome or Edge.
          </Notice>
        </div>
      )}

      <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-fg">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => onAgreedChange(e.target.checked)}
          className="mt-0.5 size-4 accent-primary"
        />
        <span>I understand and agree to start a demo conversation.</span>
      </label>

      <Button className="mt-5 w-full" size="lg" disabled={!agreed} loading={starting} onClick={onStart}>
        {starting ? "Starting…" : "Start conversation"}
      </Button>
    </Card>
  );
}
