"use client";

import { useCallback, useEffect, useRef } from "react";
import { useBrowserSupport } from "./useBrowserSupport";

function isSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function useSpeechSynthesis() {
  const supported = useBrowserSupport(isSupported);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  // Every speak/cancel bumps this, so events from an older utterance are ignored.
  const generationRef = useRef(0);

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;

    // Voices load late in Chrome, so pick again when the list changes.
    const pickVoice = () => {
      const voices = synth.getVoices();
      voiceRef.current =
        voices.find((v) => v.lang === "en-IN") ?? voices.find((v) => v.lang.startsWith("en")) ?? null;
    };
    pickVoice();
    synth.addEventListener("voiceschanged", pickVoice);
    const invalidate = () => {
      generationRef.current++;
    };

    return () => {
      synth.removeEventListener("voiceschanged", pickVoice);
      invalidate();
      synth.cancel();
    };
  }, [supported]);

  /** Speaks `text`, then calls `onEnd`. A cancelled utterance never calls `onEnd`. */
  const speak = useCallback(
    (text: string, onEnd: () => void) => {
      if (!supported) {
        onEnd();
        return;
      }
      const synth = window.speechSynthesis;
      synth.cancel();
      const generation = ++generationRef.current;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voiceRef.current?.lang ?? "en-IN";
      if (voiceRef.current) utterance.voice = voiceRef.current;

      utterance.onend = () => {
        if (generationRef.current === generation) onEnd();
      };
      utterance.onerror = () => {
        // A real failure (or a blocked autoplay) must not freeze the conversation.
        if (generationRef.current === generation) onEnd();
      };
      synth.speak(utterance);
    },
    [supported],
  );

  const cancel = useCallback(() => {
    generationRef.current++;
    if (isSupported()) window.speechSynthesis.cancel();
  }, []);

  return { supported, speak, cancel };
}
