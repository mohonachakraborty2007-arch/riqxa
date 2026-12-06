const TIME_ZONE = "Asia/Kolkata";

const dayParts = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

/** For example: Mon 7 Dec (India time). */
export function formatSlotDay(iso: string): string {
  const parts = dayParts.formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

/** For example: 10:00 AM (India time). */
export function formatSlotTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}
