import type { Job } from "./types.ts";
export function calculatePiecePay(
  rate: number,
  quantity: number,
): number | null {
  if (
    !Number.isFinite(rate) ||
    !Number.isFinite(quantity) ||
    rate < 0 ||
    quantity < 0
  )
    return null;
  return Math.round(rate * quantity * 100) / 100;
}
export const payUnit = (job: Job) => job.piecework?.unit ?? "次";
export const payText = (job: Job) =>
  `¥${job.pay} / ${payUnit(job)}${job.piecework ? "（计件）" : ""}`;
export const hourlyEquivalent = (job: Job) =>
  job.piecework ? null : job.pay / job.hours;
export function sortByHourlyPay(jobs: Job[]): Job[] {
  return [...jobs].sort(
    (a, b) => (hourlyEquivalent(b) ?? -1) - (hourlyEquivalent(a) ?? -1),
  );
}
