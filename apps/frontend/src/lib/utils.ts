export { cn } from "cn";

export function formatPrice(value: string | number): string {
  const numericPrice = Number(value);
  if (!Number.isFinite(numericPrice)) return String(value);
  if (numericPrice === 0) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: numericPrice % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numericPrice);
}

export function formatCurrencyExact(value: string | number): string {
  const numericPrice = Number(value);
  if (!Number.isFinite(numericPrice)) return String(value);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericPrice);
}

/** Returns remaining (`totalAvailable`) and total (`totalAvailable + totalSold`) ticket counts. */
export function getTicketAvailability(ticketType: {
  totalAvailable: number;
  totalSold: number;
}) {
  const remaining = Math.max(0, ticketType.totalAvailable);
  const total = Math.max(0, ticketType.totalAvailable + ticketType.totalSold);
  return { remaining, total };
}

/** Returns the current user's IANA timezone name, if available. */
export function getUserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

const HAS_TIMEZONE_RE = /(?:Z|[+-]\d{2}:?\d{2})$/i;
const NAIVE_TIMESTAMP_RE =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
const DATETIME_LOCAL_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Parses an API timestamp string as a UTC-based Date when no offset is present. */
export function parseUtcDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  let normalized = trimmed;
  if (!HAS_TIMEZONE_RE.test(trimmed) && NAIVE_TIMESTAMP_RE.test(trimmed)) {
    normalized = `${trimmed.replace(" ", "T")}Z`;
  }

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Formats an API date-time string in the current user's timezone. */
export function formatDateTime(value: string): string {
  const date = parseUtcDate(value);
  if (!date) return value;

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: getUserTimeZone(),
  }).format(date);
}

/** Formats a compact date badge (e.g., "SAT, DEC 14") and time (e.g., "7:30 PM"). */
export function formatEventDateParts(value: string): {
  monthShort: string;
  dayNum: string;
  weekdayShort: string;
  time: string;
  fullDate: string;
} {
  const date = parseUtcDate(value);
  if (!date) {
    return {
      monthShort: "TBD",
      dayNum: "--",
      weekdayShort: "",
      time: "",
      fullDate: value,
    };
  }
  const tz = getUserTimeZone();
  return {
    monthShort: new Intl.DateTimeFormat(undefined, {
      month: "short",
      timeZone: tz,
    })
      .format(date)
      .toUpperCase(),
    dayNum: new Intl.DateTimeFormat(undefined, {
      day: "2-digit",
      timeZone: tz,
    }).format(date),
    weekdayShort: new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      timeZone: tz,
    }).format(date),
    time: new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: tz,
    }).format(date),
    fullDate: new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: tz,
    }).format(date),
  };
}

/** Converts an API timestamp into a local YYYY-MM-DDTHH:mm value for datetime-local inputs. */
export function toDateTimeLocalValue(value: string | undefined): string {
  if (!value) return "";
  const date = parseUtcDate(value);
  if (!date) return "";

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Converts a datetime-local input value from the user's timezone to a UTC ISO string. */
export function toUtcIsoString(localValue: string): string {
  const trimmed = localValue.trim();
  if (!trimmed) return trimmed;

  const match = DATETIME_LOCAL_RE.exec(trimmed);
  if (match) {
    const [, y, m, d, h, min, s] = match;
    const date = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(h),
      Number(min),
      s ? Number(s) : 0,
    );
    return Number.isNaN(date.getTime()) ? localValue : date.toISOString();
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? localValue : date.toISOString();
}
