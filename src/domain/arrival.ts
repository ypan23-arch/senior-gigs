import type { Job } from "./types.ts";
export function arrivalPhase(
  job: Pick<Job, "date" | "startTime" | "endTime">,
  now: number,
): "upcoming" | "started" | "past" {
  const start = Date.parse(`${job.date}T${job.startTime}:00+08:00`);
  const end = Date.parse(`${job.date}T${job.endTime}:00+08:00`);
  return now >= end ? "past" : now >= start ? "started" : "upcoming";
}
