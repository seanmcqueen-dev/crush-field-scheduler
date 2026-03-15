import { DateTime } from "luxon";

const APP_TIME_ZONE =
  process.env.NEXT_PUBLIC_APP_TIME_ZONE ?? process.env.APP_TIME_ZONE ?? "America/Chicago";

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function addMinutesToTime(time: string, minutesToAdd: number) {
  const totalMinutes = toMinutes(time) + minutesToAdd;
  const normalizedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalizedMinutes / 60);
  const minutes = normalizedMinutes % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
}

export function formatDate(date: string) {
  return DateTime.fromISO(date, { zone: APP_TIME_ZONE }).toFormat("ccc, LLL d");
}

export function formatTime(time: string) {
  return DateTime.fromFormat(time, "HH:mm", { zone: APP_TIME_ZONE }).toFormat("h:mm a");
}

export function formatCurrencyCents(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount / 100);
}

export function localDateTimeToUtc(date: string, time: string) {
  return DateTime.fromISO(`${date}T${time}`, { zone: APP_TIME_ZONE }).toUTC().toJSDate();
}

export function toLocalDateTimeParts(iso: string) {
  const dateTime = DateTime.fromISO(iso, { zone: "utc" }).setZone(APP_TIME_ZONE);
  return {
    date: dateTime.toISODate() ?? "",
    time: dateTime.toFormat("HH:mm"),
  };
}

export function startOfWeek(date: Date) {
  const next = new Date(date);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  return next;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function toDateString(date: Date) {
  return DateTime.fromJSDate(date).setZone(APP_TIME_ZONE).toISODate() ?? "";
}
