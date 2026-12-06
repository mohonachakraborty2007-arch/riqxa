import type {
  ChatReply,
  ConversationCreated,
  ConversationDetail,
  Session,
  Slot,
} from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// A sleeping free-tier backend can take up to a minute to wake up.
const DEFAULT_TIMEOUT_MS = 70_000;

const NETWORK_MESSAGE =
  "I can't reach the server right now. It may be waking up, which can take up to a minute. Please try again.";

/** status 0 means the request never got an answer (offline, asleep or timed out). */
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  token?: string;
  timeoutMs?: number;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers["X-Session-Token"] = options.token;

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      let code = "HTTP_ERROR";
      let message = "Something went wrong. Please try again.";
      try {
        const data = await response.json();
        if (data?.error?.code) code = String(data.error.code);
        if (data?.error?.message) message = String(data.error.message);
      } catch {
        // The body was not JSON; keep the generic message.
      }
      throw new ApiError(response.status, code, message);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, "NETWORK", NETWORK_MESSAGE);
  } finally {
    clearTimeout(timer);
  }
}

/** Also used as a wake-up ping for the sleeping backend. */
export async function getHealth(): Promise<boolean> {
  try {
    const data = await request<{ status: string }>("/health", { timeoutMs: 10_000 });
    return data.status === "ok";
  } catch {
    return false;
  }
}

export function createConversation(mode: "voice" | "text"): Promise<ConversationCreated> {
  return request<ConversationCreated>("/api/conversations", {
    method: "POST",
    body: { consent: true, mode },
  });
}

export function sendMessage(session: Session, content: string): Promise<ChatReply> {
  return request<ChatReply>(`/api/conversations/${session.id}/messages`, {
    method: "POST",
    body: { content },
    token: session.token,
  });
}

/** Tells the server the conversation is over so it can save a summary. The visitor never sees it. */
export function endConversation(session: Session): Promise<unknown> {
  return request<unknown>(`/api/conversations/${session.id}/end`, {
    method: "POST",
    token: session.token,
    timeoutMs: 30_000,
  });
}

export function getConversation(session: Session): Promise<ConversationDetail> {
  return request<ConversationDetail>(`/api/conversations/${session.id}`, { token: session.token });
}

export function getSlots(): Promise<Slot[]> {
  return request<Slot[]>("/api/slots");
}
