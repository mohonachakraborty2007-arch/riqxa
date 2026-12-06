"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  createConversation,
  endConversation as endConversationOnServer,
  getConversation,
  getHealth,
  getSlots,
  sendMessage,
} from "@/lib/api";
import { clearSession, loadSession, saveSession } from "@/lib/session";
import type { Booking, ChatMessage, Session, Slot } from "@/lib/types";
import { useSpeechRecognition, type SpeechErrorCode } from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";

export type Phase = "loading" | "consent" | "active" | "ended";
export type Status = "idle" | "listening" | "thinking" | "speaking" | "error";
export type Problem = { message: string; canRetry: boolean };

const SLOW_NOTICE_MS = 4_000;
const RESUME_LISTENING_MS = 350;

const SPEECH_MESSAGES: Record<SpeechErrorCode, string> = {
  "not-allowed":
    "Microphone access is blocked. Allow it from the lock icon in your browser's address bar, or type your message below.",
  "no-speech": "I didn't hear anything. Tap the mic to try again, or type your message below.",
  "audio-capture": "No microphone was found. You can type your message below instead.",
  network:
    "Speech recognition could not reach its online service. Check your internet connection, or type your message below.",
  other: "Speech recognition stopped unexpectedly. Tap the mic to try again, or type your message below.",
};

type Handlers = {
  final: (text: string) => void;
  error: (code: SpeechErrorCode) => void;
  end: () => void;
};

const noop = () => {};

export function useVoiceSession() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [status, setStatusState] = useState<Status>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null); // null = still loading
  const [slotsFailed, setSlotsFailed] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [slowNotice, setSlowNotice] = useState(false);
  const [muted, setMuted] = useState(false);
  const [starting, setStarting] = useState(false);

  const statusRef = useRef<Status>("idle");
  const sessionRef = useRef<Session | null>(null);
  const voiceModeRef = useRef(false); // true while the hands-free loop is running
  const mutedRef = useRef(false);
  const busyRef = useRef(false); // true while a request is in flight
  const failedRef = useRef<{ text: string; viaVoice: boolean } | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setStatus = useCallback((next: Status) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);

  // Speech callbacks live in a ref so the recognition hook never needs restarting.
  const handlers = useRef<Handlers>({ final: noop, error: noop, end: noop });
  const recognition = useSpeechRecognition({
    onFinal: (text) => handlers.current.final(text),
    onError: (code) => handlers.current.error(code),
    onEnd: () => handlers.current.end(),
  });
  const synthesis = useSpeechSynthesis();

  const { start: startRecognition, stop: stopRecognition, supported: canListen } = recognition;
  const { speak, cancel: cancelSpeech, supported: canSpeak } = synthesis;

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = null;
  }, []);

  /** Stops the microphone AND the voice, so the two never overlap (echo problem). */
  const stopAudio = useCallback(() => {
    clearResumeTimer();
    stopRecognition();
    cancelSpeech();
  }, [clearResumeTimer, stopRecognition, cancelSpeech]);

  const beginListening = useCallback(() => {
    if (!sessionRef.current) return;
    if (startRecognition()) {
      setStatus("listening");
    } else {
      voiceModeRef.current = false;
      setProblem({ message: SPEECH_MESSAGES.other, canRetry: false });
      setStatus("error");
    }
  }, [startRecognition, setStatus]);

  /** After the AI finishes speaking, wait a moment, then listen again (hands-free loop). */
  const resumeAfterSpeech = useCallback(() => {
    if (!voiceModeRef.current || !sessionRef.current) {
      setStatus("idle");
      return;
    }
    setStatus("idle");
    clearResumeTimer();
    resumeTimerRef.current = setTimeout(() => {
      if (voiceModeRef.current) beginListening();
    }, RESUME_LISTENING_MS);
  }, [beginListening, clearResumeTimer, setStatus]);

  const loadSlots = useCallback(async () => {
    try {
      const data = await getSlots();
      setSlots(data);
      setSlotsFailed(false);
    } catch {
      setSlotsFailed(true);
      setSlots([]);
    }
  }, []);

  const reloadSlots = useCallback(() => {
    setSlots(null);
    setSlotsFailed(false);
    void loadSlots();
  }, [loadSlots]);

  const leaveSession = useCallback(
    (next: Phase, message: string | null) => {
      stopAudio();
      clearSession();
      sessionRef.current = null;
      voiceModeRef.current = false;
      failedRef.current = null;
      setMessages([]);
      setBooking(null);
      setSlots(null);
      setSlowNotice(false);
      setStatus("idle");
      setProblem(message ? { message, canRetry: false } : null);
      setPhase(next);
    },
    [stopAudio, setStatus],
  );

  const send = useCallback(
    async (text: string, viaVoice: boolean) => {
      const session = sessionRef.current;
      const content = text.trim();
      if (!session || !content || busyRef.current) return;

      busyRef.current = true;
      stopAudio();
      voiceModeRef.current = viaVoice;
      failedRef.current = null;
      setProblem(null);
      setStatus("thinking");

      const tempId = `tmp-${Date.now()}`;
      setMessages((list) => [
        ...list,
        { id: tempId, role: "user", content, created_at: new Date().toISOString() },
      ]);
      slowTimerRef.current = setTimeout(() => setSlowNotice(true), SLOW_NOTICE_MS);

      try {
        const result = await sendMessage(session, content);
        if (sessionRef.current !== session) return; // the conversation was ended meanwhile

        setMessages((list) => [
          ...list,
          {
            id: `ai-${Date.now()}`,
            role: "assistant",
            content: result.reply,
            created_at: new Date().toISOString(),
          },
        ]);

        if (result.booking) {
          setBooking(result.booking);
          saveSession({ ...session, booking: result.booking });
          void loadSlots(); // the booked slot should disappear from the list
        }

        if (voiceModeRef.current && !mutedRef.current && canSpeak) {
          setStatus("speaking");
          speak(result.reply, resumeAfterSpeech);
        } else if (voiceModeRef.current) {
          resumeAfterSpeech();
        } else {
          setStatus("idle");
        }
      } catch (error) {
        if (sessionRef.current !== session) return;
        setMessages((list) => list.filter((m) => m.id !== tempId));
        voiceModeRef.current = false;

        const apiError = error instanceof ApiError ? error : null;
        if (apiError && (apiError.code === "INVALID_TOKEN" || apiError.code === "MISSING_TOKEN" || apiError.status === 404)) {
          leaveSession("consent", "Your session has expired. Please start a new conversation.");
          return;
        }
        if (apiError?.code === "CONVERSATION_ENDED") {
          leaveSession("ended", null);
          return;
        }

        const canRetry =
          !apiError || (apiError.code !== "MESSAGE_LIMIT_REACHED" && apiError.code !== "INVALID_INPUT");
        if (canRetry) failedRef.current = { text: content, viaVoice };
        setProblem({
          message: apiError?.message ?? "Something went wrong. Please try again.",
          canRetry,
        });
        setStatus("error");
      } finally {
        if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
        setSlowNotice(false);
        busyRef.current = false;
      }
    },
    [stopAudio, setStatus, canSpeak, speak, resumeAfterSpeech, leaveSession, loadSlots],
  );

  // Keep the speech callbacks pointing at the newest functions.
  useEffect(() => {
    handlers.current = {
      final: (text) => void send(text, true),
      error: (code) => {
        voiceModeRef.current = false;
        setProblem({ message: SPEECH_MESSAGES[code], canRetry: false });
        setStatus(code === "no-speech" ? "idle" : "error");
      },
      end: () => {
        // Recognition ended on its own without a result or an error.
        if (statusRef.current === "listening") {
          voiceModeRef.current = false;
          setStatus("idle");
        }
      },
    };
  });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  // On page load: wake the server and restore a saved conversation.
  useEffect(() => {
    let cancelled = false;
    void getHealth();

    const restore = async () => {
      const stored = loadSession();
      if (!stored) {
        if (!cancelled) setPhase("consent");
        return;
      }
      try {
        const detail = await getConversation({ id: stored.id, token: stored.token });
        if (cancelled) return;
        sessionRef.current = { id: stored.id, token: stored.token };
        setMessages(detail.messages);
        setBooking(stored.booking);
        setPhase("active");
        void loadSlots();
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
          clearSession();
          setPhase("consent");
        } else {
          // Server unreachable: keep the saved session and let the person try again.
          setProblem({
            message:
              "We couldn't reach the server to restore your conversation. It may be waking up, so please refresh in a minute.",
            canRetry: false,
          });
          setPhase("consent");
        }
      }
    };
    void restore();

    return () => {
      cancelled = true;
    };
  }, [loadSlots]);

  // Clear timers when leaving the page.
  useEffect(
    () => () => {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    },
    [],
  );

  const start = useCallback(async () => {
    setStarting(true);
    setProblem(null);
    try {
      const created = await createConversation(canListen ? "voice" : "text");
      const session = { id: created.id, token: created.session_token };
      sessionRef.current = session;
      saveSession({ ...session, booking: null });
      setMessages([]);
      setBooking(null);
      setSlots(null);
      setStatus("idle");
      setPhase("active");
      void loadSlots();
    } catch (error) {
      setProblem({
        message: error instanceof ApiError ? error.message : "Could not start the conversation.",
        canRetry: true,
      });
    } finally {
      setStarting(false);
    }
  }, [canListen, setStatus, loadSlots]);

  const toggleMic = useCallback(() => {
    if (!canListen || statusRef.current === "thinking") return;
    if (statusRef.current === "listening") {
      stopRecognition();
      voiceModeRef.current = false;
      setStatus("idle");
      return;
    }
    // Idle, error or speaking (tapping while the AI talks interrupts it).
    clearResumeTimer();
    cancelSpeech();
    voiceModeRef.current = true;
    setProblem(null);
    beginListening();
  }, [canListen, stopRecognition, cancelSpeech, clearResumeTimer, beginListening, setStatus]);

  const submitText = useCallback(
    (text: string) => {
      void send(text, false);
    },
    [send],
  );

  const retry = useCallback(() => {
    const failed = failedRef.current;
    if (failed) void send(failed.text, failed.viaVoice);
  }, [send]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (next && statusRef.current === "speaking") {
      cancelSpeech();
      resumeAfterSpeech();
    }
  }, [cancelSpeech, resumeAfterSpeech]);

  const endConversation = useCallback(() => {
    const session = sessionRef.current;
    leaveSession("ended", null);
    // Fire and forget: the server saves the summary. The visitor does not wait for it.
    if (session) void endConversationOnServer(session).catch(() => {});
  }, [leaveSession]);

  const newConversation = useCallback(() => {
    setProblem(null);
    setPhase("consent");
  }, []);

  return {
    phase,
    status,
    messages,
    booking,
    slots,
    slotsFailed,
    problem,
    slowNotice,
    muted,
    starting,
    interim: recognition.interim,
    canListen,
    canSpeak,
    start,
    toggleMic,
    submitText,
    retry,
    toggleMute,
    reloadSlots,
    endConversation,
    newConversation,
  };
}
