import { getSupabase } from "@/lib/supabase";
import type {
  AdminAppointmentList,
  AdminConversationDetail,
  AdminConversationList,
  AdminStats,
  Outcome,
} from "@/lib/adminTypes";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TIMEOUT_MS = 70_000; // the free backend can take about a minute to wake up

/** status 0 means the server could not be reached. */
export class AdminApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
  }
}

export function toAdminError(error: unknown): AdminApiError {
  if (error instanceof AdminApiError) return error;
  return new AdminApiError(0, "UNKNOWN", "Something went wrong. Please try again.");
}

async function adminGet<T>(path: string): Promise<T> {
  const supabase = getSupabase();
  if (!supabase) throw new AdminApiError(0, "NOT_CONFIGURED", "Admin sign-in is not set up yet.");

  // The access token is sent to the backend, which is the real protection.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new AdminApiError(401, "MISSING_TOKEN", "Please sign in.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      let code = "HTTP_ERROR";
      let message = "Something went wrong. Please try again.";
      try {
        const body = await response.json();
        if (body?.error?.code) code = String(body.error.code);
        if (body?.error?.message) message = String(body.error.message);
      } catch {
        // not JSON: keep the generic message
      }
      throw new AdminApiError(response.status, code, message);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof AdminApiError) throw error;
    throw new AdminApiError(
      0,
      "NETWORK",
      "I can't reach the server right now. It may be waking up, which can take up to a minute. Please try again.",
    );
  } finally {
    clearTimeout(timer);
  }
}

export const getStats = () => adminGet<AdminStats>("/api/admin/stats");

export function getConversations(options: { status?: Outcome | ""; limit: number; offset: number }) {
  const query = new URLSearchParams({ limit: String(options.limit), offset: String(options.offset) });
  if (options.status) query.set("status", options.status);
  return adminGet<AdminConversationList>(`/api/admin/conversations?${query}`);
}

export const getConversation = (id: string) =>
  adminGet<AdminConversationDetail>(`/api/admin/conversations/${encodeURIComponent(id)}`);

export function getAppointments(options: { limit: number; offset: number }) {
  const query = new URLSearchParams({ limit: String(options.limit), offset: String(options.offset) });
  return adminGet<AdminAppointmentList>(`/api/admin/appointments?${query}`);
}
