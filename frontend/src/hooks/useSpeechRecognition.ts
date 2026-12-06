"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useBrowserSupport } from "./useBrowserSupport";

export type SpeechErrorCode = "not-allowed" | "no-speech" | "audio-capture" | "network" | "other";

// Minimal types for the browser API (Chrome ships it with a webkit prefix).
type ResultItem = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<ResultItem> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => Recognition;

function getConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function isSupported(): boolean {
  return getConstructor() !== null;
}

function mapError(code: string): SpeechErrorCode | null {
  switch (code) {
    case "aborted":
      return null; // we stopped it on purpose
    case "not-allowed":
    case "service-not-allowed":
      return "not-allowed";
    case "no-speech":
      return "no-speech";
    case "audio-capture":
      return "audio-capture";
    case "network":
      return "network";
    default:
      return "other";
  }
}

type Options = {
  lang?: string;
  /** Called once per utterance with the FINAL transcript only. */
  onFinal: (text: string) => void;
  onError: (code: SpeechErrorCode) => void;
  /** Called when recognition ends by itself (silence, error). Not called after stop(). */
  onEnd: () => void;
};

export function useSpeechRecognition(options: Options) {
  const supported = useBrowserSupport(isSupported);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);

  // Always call the newest callbacks without restarting recognition.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const lang = options.lang ?? "en-IN";

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null; // late events from this instance are ignored
    setListening(false);
    setInterim("");
    if (recognition) {
      try {
        recognition.abort();
      } catch {
        // Already stopped.
      }
    }
  }, []);

  const start = useCallback((): boolean => {
    const Constructor = getConstructor();
    if (!Constructor) return false;
    stop();

    const recognition = new Constructor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let delivered = false;

    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      let interimText = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (finalText.trim() && !delivered) {
        delivered = true;
        setInterim("");
        optionsRef.current.onFinal(finalText.trim()); // only the final text triggers the API
      } else if (!delivered) {
        setInterim(interimText); // greyed preview only
      }
    };

    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      const code = mapError(event.error);
      if (code) optionsRef.current.onError(code);
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setListening(false);
      setInterim("");
      optionsRef.current.onEnd();
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      return false;
    }
    setListening(true);
    return true;
  }, [lang, stop]);

  // Stop the microphone when the page is left.
  useEffect(() => stop, [stop]);

  return { supported, listening, interim, start, stop };
}
