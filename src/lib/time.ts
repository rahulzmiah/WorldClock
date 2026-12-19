export type TimeFormat = "system" | "24h" | "12h";

/** The calendar date and time of day that a zone's clocks show at some instant. */
export interface WallTime {
  year: number;
  month: number;
  day: number;
  /** Minutes since local midnight, 0 to 1439. */
  minutes: number;
}

const MINUS = "\u2212";
const wallFormatters = new Map<string, Intl.DateTimeFormat>();

function wallFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = wallFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    wallFormatters.set(timeZone, formatter);
  }
  return formatter;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function wallTime(at: Date, timeZone: string): WallTime {
  const parts = wallFormatter(timeZone).formatToParts(at);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day"), minutes: read("hour") * 60 + read("minute") };
}

function dayNumber({ year, month, day }: WallTime): number {
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** How many calendar days `timeZone` is ahead of (positive) or behind (negative) `fromTimeZone`. */
export function dayDifference(at: Date, timeZone: string, fromTimeZone: string): number {
  return dayNumber(wallTime(at, timeZone)) - dayNumber(wallTime(at, fromTimeZone));
}

/** How many minutes `timeZone` is ahead of (positive) or behind (negative) `fromTimeZone`. */
export function offsetMinutes(at: Date, timeZone: string, fromTimeZone: string): number {
  const there = wallTime(at, timeZone);
  const here = wallTime(at, fromTimeZone);
  return (dayNumber(there) - dayNumber(here)) * 1440 + there.minutes - here.minutes;
}

/** 300 -> "+5h", -480 -> "−8h", 330 -> "+5:30", 0 -> "" */
export function formatOffset(minutes: number): string {
  if (minutes === 0) return "";
  const sign = minutes > 0 ? "+" : MINUS;
  const hours = Math.floor(Math.abs(minutes) / 60);
  const remainder = Math.abs(minutes) % 60;
  return remainder === 0 ? `${sign}${hours}h` : `${sign}${hours}:${String(remainder).padStart(2, "0")}`;
}

/** 330 -> "UTC+5:30", 0 -> "UTC" */
export function formatUtcOffset(minutes: number): string {
  return `UTC${formatOffset(minutes).replace(/h$/, "")}`;
}

export function formatTime(at: Date, timeZone: string, format: TimeFormat, locale?: string): string {
  const options: Intl.DateTimeFormatOptions = { timeZone, hour: "numeric", minute: "2-digit" };
  if (format === "24h") {
    options.hourCycle = "h23";
    options.hour = "2-digit";
  } else if (format === "12h") {
    options.hour12 = true;
  }
  return new Intl.DateTimeFormat(locale, options).format(at);
}

export function formatWeekday(at: Date, timeZone: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone, weekday: "short" }).format(at);
}

export function formatFullDate(at: Date, timeZone: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone, dateStyle: "full" }).format(at);
}
