// Derived from numeric history, never written to the card or used by FSRS.
// Aggregate per study day so that ten retries today are weaker evidence
// than forgetting the same card on two different days.
export interface Recurrence {
  day: string;
  beforeToday: number;
  weight: number;
  failedDays: number;
  misses: number;
  failedSessions: number;
  firstPass?: number;
}
const madridDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function createDayLookup() {
  const hours = new Map<number, string>();
  return (time: number) => {
    const hour = Math.floor(time / 3600000);
    let value = hours.get(hour);
    if (!value) {
      value = madridDay.format(time);
      hours.set(hour, value);
    }
    return value;
  };
}
export function addEvidence(
  prev: Recurrence | undefined,
  day: string,
  score: number,
  independent: boolean,
): Recurrence {
  const s: Recurrence =
    prev?.day === day
      ? prev
      : {
          day,
          beforeToday: prev?.weight ?? 0,
          weight: prev?.weight ?? 0,
          failedDays: prev?.failedDays ?? 0,
          misses: 0,
          failedSessions: 0,
        };
  if (score < 5) {
    if (!s.misses) s.failedDays++;
    s.misses++;
    if (independent) s.failedSessions++;
  } else if (independent && s.firstPass === undefined) s.firstPass = score;
  if (s.misses) {
    // Primary daily signal + bounded bonuses for more practice that day.
    s.weight = Math.min(
      10,
      s.beforeToday +
        2 +
        Math.min(2, s.misses - 1) * 0.25 +
        Math.min(2, Math.max(0, s.failedSessions - 1)) * 0.25,
    );
  } else if (s.firstPass !== undefined) {
    const faded = s.beforeToday * (s.firstPass >= 7 ? 0.45 : 0.8);
    s.weight = faded < 0.25 ? 0 : faded;
  }
  return s;
}
export function suggestFocusedPractice(signal?: Recurrence) {
  return !!signal && signal.failedDays >= 2 && signal.weight >= 2;
}
