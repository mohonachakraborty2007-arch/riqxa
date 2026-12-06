import { Mic } from "lucide-react";
import { cx } from "@/lib/cx";
import type { Status } from "@/hooks/useVoiceSession";

type Props = {
  status: Status;
  supported: boolean;
  onClick: () => void;
};

function labelFor(status: Status, supported: boolean): string {
  if (!supported) return "Voice is not available in this browser";
  if (status === "listening") return "Stop listening";
  if (status === "thinking") return "Thinking, please wait";
  if (status === "speaking") return "Interrupt and talk";
  return "Start talking";
}

export function MicButton({ status, supported, onClick }: Props) {
  const disabled = !supported || status === "thinking";
  const listening = status === "listening";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={listening}
      aria-label={labelFor(status, supported)}
      className={cx(
        "mic relative flex size-24 items-center justify-center rounded-full text-white shadow-card transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page",
        "disabled:cursor-not-allowed disabled:opacity-50",
        listening ? "mic-listening bg-danger" : "bg-primary hover:bg-primary-hover",
      )}
    >
      <Mic className="size-10" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
