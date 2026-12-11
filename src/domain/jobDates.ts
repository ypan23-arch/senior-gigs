import type { Job } from "./types.ts";

// One calendar month, clamped to the last day of the destination month.
export function nextMonth(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last)))
    .toISOString()
    .slice(0, 10);
}
export function shiftJobMonth(job: Job): Job {
  const date = nextMonth(job.date);
  return { ...job, date, day: new Date(`${date}T12:00:00Z`).getUTCDay() };
}
