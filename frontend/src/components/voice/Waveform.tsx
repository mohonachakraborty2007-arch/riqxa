import type { CSSProperties } from "react";
import type { Status } from "@/hooks/useVoiceSession";

const BARS = 24;

/** Decorative CSS animation only. It does not read the real microphone level. */
export function Waveform({ status }: { status: Status }) {
  return (
    <div className="wave" data-state={status} aria-hidden="true">
      {Array.from({ length: BARS }, (_, i) => (
        <span key={i} style={{ "--i": i, "--v": i % 5 } as CSSProperties} />
      ))}
    </div>
  );
}
