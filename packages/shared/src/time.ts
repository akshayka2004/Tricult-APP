/** Every time shown to people is in the event's configured time zone, never the device's. */

interface Parts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function zonedParts(value: string | number | Date, timeZone: string): Parts {
  const map: Record<string, string> = {};
  for (const p of partsFormatter(timeZone).formatToParts(new Date(value))) map[p.type] = p.value;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2027-01-30" in the event zone. */
export function dayKey(value: string | number | Date, timeZone: string): string {
  const p = zonedParts(value, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "Sat 30 Jan" for a day key. */
export function formatDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]}`;
}

export function formatDay(value: string, timeZone: string): string {
  return formatDayKey(dayKey(value, timeZone));
}

/** "6:05 pm". */
export function formatTime(value: string, timeZone: string): string {
  const { hour, minute } = zonedParts(value, timeZone);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? "am" : "pm"}`;
}

export function formatTimeRange(start: string, end: string, timeZone: string): string {
  return `${formatTime(start, timeZone)} – ${formatTime(end, timeZone)}`;
}

export function formatDateTime(value: string, timeZone: string): string {
  return `${formatDay(value, timeZone)}, ${formatTime(value, timeZone)}`;
}

export function formatDuration(start: string, end: string): string {
  const total = Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / 60_000));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return `${minutes} min`;
  return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

function offsetAt(instant: number, timeZone: string): number {
  const p = zonedParts(instant, timeZone);
  return (
    Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(instant / 60_000) * 60_000
  );
}

/** Turns a "YYYY-MM-DDTHH:mm" wall-clock value in the event zone into a UTC ISO string. */
export function zonedInputToIso(input: string, timeZone: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(input);
  if (!match) throw new RangeError(`Not a date and time: ${input}`);
  const [, y, mo, d, h, mi] = match.map(Number) as number[];
  const wall = Date.UTC(y!, mo! - 1, d!, h!, mi!);
  // Two passes settle the offset around daylight-saving changes.
  let instant = wall - offsetAt(wall, timeZone);
  instant = wall - offsetAt(instant, timeZone);
  return new Date(instant).toISOString();
}

export function isoToZonedInput(value: string, timeZone: string): string {
  const p = zonedParts(value, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
}

export function countdownTo(target: string, now: number = Date.now()): Countdown | null {
  const ms = Date.parse(target) - now;
  if (ms <= 0) return null;
  const minutes = Math.floor(ms / 60_000);
  return {
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
  };
}
