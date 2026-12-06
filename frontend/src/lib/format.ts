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

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

const shortDateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** For example: Mon 7 Dec. */
export function formatSlotDay(iso: string): string {
  const parts = dayParts.formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

/** For example: 10:00 AM (India time). */
export function formatSlotTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** For example: 7 Dec, 10:00 am (India time). */
export function formatDateTime(iso: string | null | undefined): string {
  return iso ? dateTimeFormat.format(new Date(iso)) : "-";
}

/** For a plain YYYY-MM-DD date. For example: 7 Dec. */
export function formatShortDate(ymd: string): string {
  return shortDateFormat.format(new Date(`${ymd}T00:00:00Z`));
}

/** For example: 2m 5s. */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "-";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}
