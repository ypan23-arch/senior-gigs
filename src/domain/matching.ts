import type { Job, MatchReason, UserWorkPreferences } from "./types.ts";
import { preferenceWorkNeeds } from "./workNeeds.ts";
export function matchJob(job: Job, p: UserWorkPreferences): MatchReason[] {
  const r = job.requirements;
  const reasons: MatchReason[] = [];
  const add = (
    key: string,
    known: boolean,
    fits: boolean,
    fit: string,
    caution: string,
    unknown: string,
  ) =>
    reasons.push({
      key,
      kind: !known ? "unknown" : fits ? "fit" : "caution",
      label: !known ? unknown : fits ? fit : caution,
    });
  add(
    "hours",
    true,
    job.hours <= p.maxHours,
    `每次 ${job.hours} 小时`,
    `时长 ${job.hours} 小时，超过 ${p.maxHours} 小时偏好`,
    "",
  );
  add(
    "distance",
    true,
    job.distanceKm <= p.maxDistanceKm,
    `示例距离 ${job.distanceKm} 公里`,
    `示例距离 ${job.distanceKm} 公里，较远`,
    "",
  );
  if (p.days.length && p.periods.length)
    add(
      "time",
      true,
      p.days.includes(job.day) &&
        job.periods.every((v) => p.periods.includes(v)),
      "在您选择的空闲时段",
      "日期或时段不在您的选择内",
      "",
    );
  if (!p.acceptsTemporary)
    add("temporary", true, !job.temporary, "固定安排", "这是一次临时工作", "");
  if (p.wantsSeated)
    add(
      "seated",
      r.seated !== null,
      r.seated === true,
      "可以坐着工作",
      "需要站着工作",
      "能否坐着：未说明",
    );
  add(
    "standing",
    r.standingMinutes !== null,
    r.standingMinutes !== null && r.standingMinutes <= p.maxStandingMinutes,
    r.standingMinutes === 0
      ? "无需连续站立"
      : `连续站立不超过 ${r.standingMinutes} 分钟`,
    `连续站立 ${r.standingMinutes} 分钟`,
    "连续站立时长：未说明",
  );
  add(
    "lift",
    r.maxLiftKg !== null,
    r.maxLiftKg !== null && r.maxLiftKg <= p.maxLiftKg,
    `搬运不超过 ${r.maxLiftKg} 公斤`,
    `需搬运最多 ${r.maxLiftKg} 公斤`,
    "搬运重量：未说明",
  );
  // Elevator availability alone does not prove a step-free route.
  if (p.avoidsStairs)
    add(
      "stairs",
      r.stairs !== null,
      r.stairs === false,
      "不需要爬楼梯",
      r.elevator ? "有楼梯、有电梯，请确认是否全程可避开楼梯" : "需要爬楼梯",
      "楼梯要求：未说明",
    );
  if (p.avoidsFinePrint)
    add(
      "print",
      r.finePrint !== null,
      r.finePrint === false,
      "无需频繁辨认小字",
      "需要辨认小字或精细操作",
      "小字或精细操作：未说明",
    );
  for (const need of preferenceWorkNeeds) {
    if (p[need.preference] !== need.activeWhen) continue;
    const value = r[need.requirement];
    add(
      need.requirement,
      value != null,
      value === need.desired,
      need.desired ? need.present : need.absent,
      need.desired ? need.absent : need.present,
      need.unknown,
    );
  }
  return reasons;
}
export function rankJobs(jobs: Job[], p: UserWorkPreferences): Job[] {
  const score = (job: Job) =>
    matchJob(job, p).reduce(
      (sum, r) => sum + (r.kind === "fit" ? 1 : r.kind === "unknown" ? -1 : -2),
      0,
    );
  return jobs
    .filter((j) => j.status === "Published")
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        a.distanceKm - b.distanceKm ||
        a.id.localeCompare(b.id),
    );
}
