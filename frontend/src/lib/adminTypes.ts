import type { ChatMessage } from "@/lib/types";

export type Outcome = "active" | "booked" | "resolved" | "unresolved";

export type AdminConversation = {
  id: string;
  mode: string;
  outcome: string;
  summary: string | null;
  topic: string | null;
  customer_name: string | null;
  duration_seconds: number | null;
  created_at: string;
  ended_at: string | null;
};

export type AdminConversationList = {
  items: AdminConversation[];
  total: number;
  limit: number;
  offset: number;
};

export type AdminAppointment = {
  id: string;
  conversation_id: string | null;
  customer_name: string;
  contact: string | null;
  service: string | null;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string | null;
};

export type AdminAppointmentList = {
  items: AdminAppointment[];
  total: number;
  limit: number;
  offset: number;
};

export type AdminConversationDetail = AdminConversation & {
  messages: ChatMessage[];
  appointments: AdminAppointment[];
};

export type AdminStats = {
  total_conversations: number;
  active: number;
  resolved: number;
  unresolved: number;
  booked: number;
  appointments_booked: number;
  average_duration_seconds: number | null;
  conversations_per_day: { date: string; count: number }[];
  top_topics: { topic: string; count: number }[];
};
