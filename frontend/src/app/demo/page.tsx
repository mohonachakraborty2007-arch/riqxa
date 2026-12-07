"use client";

import Link from "next/link";
import { useState } from "react";
import { PhoneOff, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { PageBackground } from "@/components/ui/PageBackground";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { BookingCard } from "@/components/voice/BookingCard";
import { ConsentCard } from "@/components/voice/ConsentCard";
import { MicButton } from "@/components/voice/MicButton";
import { Notice } from "@/components/voice/Notice";
import { SlotList } from "@/components/voice/SlotList";
import { StatusBadge } from "@/components/voice/StatusBadge";
import { TextInput } from "@/components/voice/TextInput";
import { Transcript } from "@/components/voice/Transcript";
import { Waveform } from "@/components/voice/Waveform";
import { useVoiceSession } from "@/hooks/useVoiceSession";
import "./demo.css";

export default function DemoPage() {
  const voice = useVoiceSession();
  const [agreed, setAgreed] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const busy = voice.status === "thinking";

  return (
    <>
    <PageBackground />
    <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link href="/" className="font-heading text-lg font-semibold text-fg">
          RIQXA
        </Link>
        {voice.phase === "active" && <StatusBadge status={voice.status} />}
      </header>

      {voice.phase === "loading" && (
        <div className="flex items-center justify-center gap-3 py-24 text-muted" role="status">
          <Spinner />
          <span>Loading…</span>
        </div>
      )}

      {voice.phase === "consent" && (
        <div className="flex flex-col gap-4">
          {voice.problem && (
            <div className="mx-auto w-full max-w-xl">
              <ErrorBanner message={voice.problem.message} onRetry={voice.problem.canRetry ? voice.start : undefined} />
            </div>
          )}
          <ConsentCard
            agreed={agreed}
            onAgreedChange={setAgreed}
            onStart={voice.start}
            starting={voice.starting}
            canListen={voice.canListen}
          />
        </div>
      )}

      {voice.phase === "ended" && (
        <Card className="mx-auto max-w-xl text-center">
          <h1 className="font-heading text-2xl font-semibold text-fg">Conversation ended</h1>
          <p className="mt-2 text-sm text-muted">Thanks for trying the RIQXA demo.</p>
          <Button className="mt-5" onClick={voice.newConversation}>
            Start a new conversation
          </Button>
        </Card>
      )}

      {voice.phase === "active" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* Left: voice controls */}
          <section aria-label="Voice controls" className="flex flex-col gap-4">
            <Card className="flex flex-col items-center gap-5 py-8">
              <Waveform status={voice.status} />
              <MicButton status={voice.status} supported={voice.canListen} onClick={voice.toggleMic} />
              <p className="text-center text-sm text-muted">
                {voice.canListen
                  ? "Tap the mic and speak. Tap again to stop."
                  : "Voice isn't available in this browser. Use the text box instead."}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {voice.canSpeak && (
                  <Button variant="ghost" onClick={voice.toggleMute} aria-pressed={voice.muted}>
                    {voice.muted ? (
                      <VolumeX className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Volume2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    {voice.muted ? "Unmute voice" : "Mute voice"}
                  </Button>
                )}
                <Button variant="secondary" onClick={() => setConfirmEnd(true)}>
                  <PhoneOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  End
                </Button>
              </div>
            </Card>

            <div aria-live="polite" className="flex flex-col gap-3">
              {voice.slowNotice && (
                <Notice>Still working on it. If the server was asleep, this can take up to a minute.</Notice>
              )}
              {voice.problem && (
                <ErrorBanner message={voice.problem.message} onRetry={voice.problem.canRetry ? voice.retry : undefined} />
              )}
            </div>
          </section>

          {/* Right: booking, transcript, open slots */}
          <section aria-label="Conversation" className="flex flex-col gap-4">
            {voice.booking && <BookingCard booking={voice.booking} />}

            <Card title="Transcript">
              <Transcript messages={voice.messages} interim={voice.interim} status={voice.status} />
              <div className="mt-4">
                <TextInput disabled={busy} onSubmit={voice.submitText} />
              </div>
            </Card>

            <Card title="Open slots">
              <SlotList slots={voice.slots} failed={voice.slotsFailed} onRetry={voice.reloadSlots} />
            </Card>
          </section>
        </div>
      )}

      <Modal open={confirmEnd} onClose={() => setConfirmEnd(false)} title="End this conversation?">
        <p className="text-sm text-muted">
          The transcript will be cleared from this screen. You can start a new conversation any time.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmEnd(false)}>
            Keep talking
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setConfirmEnd(false);
              voice.endConversation();
            }}
          >
            End conversation
          </Button>
        </div>
      </Modal>
    </main>
    </>
  );
}
