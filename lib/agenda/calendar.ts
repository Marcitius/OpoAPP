// Treat dates as calendar days, never as local midnights. UTC arithmetic also
// keeps the month grid unchanged when daylight saving time begins or ends.
const dateAtNoon = (iso: string) => new Date(iso + "T12:00:00Z");
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const minDay = "0000-01-01",
  maxDay = "9999-12-31";
function bounded(d: Date) {
  return d.getUTCFullYear() < 0
    ? minDay
    : d.getUTCFullYear() > 9999
      ? maxDay
      : isoDay(d);
}
export function shiftDay(iso: string, n: number) {
  const d = dateAtNoon(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return bounded(d);
}
export function shiftMonth(iso: string, n: number) {
  const d = dateAtNoon(iso),
    preferred = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  if (d.getUTCFullYear() < 0 || d.getUTCFullYear() > 9999) return bounded(d);
  const end = new Date(d);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(preferred, end.getUTCDate()));
  return isoDay(d);
}
export const weekdayIndex = (iso: string) =>
  (dateAtNoon(iso).getUTCDay() + 6) % 7;
export function monthGrid(iso: string): (string | null)[] {
  const first = iso.slice(0, 8) + "01",
    end = dateAtNoon(first);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const n = end.getUTCDate(),
    skip = weekdayIndex(first);
  return Array.from({ length: Math.ceil((skip + n) / 7) * 7 }, (_, i) =>
    i < skip || i >= skip + n
      ? null
      : first.slice(0, 8) + String(i - skip + 1).padStart(2, "0"),
  );
}
export function monthName(iso: string) {
  return new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateAtNoon(iso));
}
