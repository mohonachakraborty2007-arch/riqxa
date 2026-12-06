export type Role = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: Role;
  content: string;
  created_at: string;
};

export type Slot = {
  id: string;
  starts_at: string;
  ends_at: string;
  service: string;
};

/** Built by the backend from the database row, never from the AI's text. */
export type Booking = {
  appointment_id: string;
  service: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  when: string;
};

export type Session = {
  id: string;
  token: string;
};

export type ConversationCreated = {
  id: string;
  session_token: string;
};

export type ChatReply = {
  reply: string;
  booking: Booking | null;
};

export type ConversationDetail = {
  id: string;
  mode: string;
  outcome: string;
  created_at: string;
  messages: ChatMessage[];
};
