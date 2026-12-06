import type { Booking, Session } from "@/lib/types";

const KEY = "riqxa.session";

/** What we keep in the browser so a refresh restores the conversation. */
export type StoredSession = Session & { booking: Booking | null };

export function loadSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data?.id === "string" && typeof data?.token === "string") {
      return { id: data.id, token: data.token, booking: data.booking ?? null };
    }
  } catch {
    // Storage blocked or corrupted: behave as if there is no saved session.
  }
  return null;
}

export function saveSession(session: StoredSession): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Storage blocked: the demo still works, it just cannot survive a refresh.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
