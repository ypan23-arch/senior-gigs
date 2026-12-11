import type { DemoState } from "../domain/types.ts";
import { workNeeds } from "../domain/workNeeds.ts";
import { isWorkerProfile } from "../domain/profile.ts";
import { shiftJobMonth } from "../domain/jobDates.ts";
import { normalizeJobCategory } from "../data/categories.ts";
export interface StorageAdapter {
  read(): string | null;
  write(value: string): void;
  clear(): void;
}
export const storageKey = "senior-gigs.demo.v1";
export const browserStorage: StorageAdapter = {
  read: () => {
    // Unsubmitted employer forms also receive the one-time date update.
    for (const key of Object.keys(window.localStorage)) {
      if (!key.startsWith("senior-gigs.draft.v1.job.")) continue;
      try {
        const saved = JSON.parse(window.localStorage.getItem(key) ?? "null");
        let changed = false;
        if (
          saved?.jobDateRevision !== 1 &&
          typeof saved?.value?.job?.date === "string"
        ) {
          saved.value.job = shiftJobMonth(saved.value.job);
          saved.jobDateRevision = 1;
          changed = true;
        }
        if (typeof saved?.value?.job?.category === "string") {
          const category = normalizeJobCategory(saved.value.job.category);
          if (category !== saved.value.job.category) {
            saved.value.job.category = category;
            changed = true;
          }
        }
        if (changed) window.localStorage.setItem(key, JSON.stringify(saved));
      } catch {
        /* A damaged optional draft must not discard the main account. */
      }
    }
    return window.localStorage.getItem(storageKey);
  },
  write: (value) => window.localStorage.setItem(storageKey, value),
  clear: () => {
    window.localStorage.removeItem(storageKey);
    // A user-requested demo reset also clears unfinished forms.
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("senior-gigs.draft.v1."))
        window.localStorage.removeItem(key);
    }
  },
};
// Shape checks at the persistence boundary keep stale/corrupt demos out of the UI.
export function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== "object") return false;
  const s = value as DemoState;
  const p = s.preferences;
  return (
    s.version === 1 &&
    (s.communityMembers === undefined ||
      (Array.isArray(s.communityMembers) &&
        s.communityMembers.every(
          (m) =>
            m &&
            typeof m.id === "string" &&
            typeof m.name === "string" &&
            m.name.trim().length > 0 &&
            m.name.length <= 24 &&
            typeof m.note === "string" &&
            m.note.length <= 200 &&
            typeof m.invitationId === "string" &&
            typeof m.createdAt === "string" &&
            (m.registeredAt === undefined ||
              typeof m.registeredAt === "string") &&
            typeof m.archived === "boolean",
        ))) &&
    (s.employerAccount === undefined ||
      (!!s.employerAccount &&
        typeof s.employerAccount.id === "string" &&
        [
          s.employerAccount.name,
          s.employerAccount.contactName,
          s.employerAccount.location,
        ].every(
          (v) => typeof v === "string" && v.trim().length > 0 && v.length <= 80,
        ))) &&
    !!p &&
    (p.ignoresDistance === undefined || typeof p.ignoresDistance === "boolean") &&
    workNeeds.every(
      ({ preference }) =>
        p[preference] == null || typeof p[preference] === "boolean",
    ) &&
    [p.maxHours, p.maxDistanceKm, p.maxStandingMinutes, p.maxLiftKg].every(
      (n) => Number.isFinite(n) && n >= 0,
    ) &&
    Array.isArray(p.days) &&
    p.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
    Array.isArray(p.periods) &&
    p.periods.every((n) => ["morning", "afternoon", "evening"].includes(n)) &&
    [
      p.acceptsTemporary,
      p.wantsSeated,
      p.avoidsStairs,
      p.avoidsFinePrint,
      p.wantsBreaks,
    ].every((v) => typeof v === "boolean") &&
    (s.user === null ||
      (!!s.user &&
        typeof s.user.id === "string" &&
        typeof s.user.name === "string" &&
        typeof s.user.invitationId === "string" &&
        typeof s.user.consentAt === "string" &&
        (s.user.profile === undefined || isWorkerProfile(s.user.profile)))) &&
    Array.isArray(s.jobs) &&
    s.jobs.every(
      (j) =>
        j &&
        typeof j.id === "string" &&
        typeof j.title === "string" &&
        typeof j.employerId === "string" &&
        (j.employerName === undefined || typeof j.employerName === "string") &&
        typeof j.category === "string" &&
        typeof j.location === "string" &&
        typeof j.description === "string" &&
        typeof j.date === "string" &&
        typeof j.startTime === "string" &&
        typeof j.endTime === "string" &&
        typeof j.settlement === "string" &&
        (j.paymentMethod === undefined ||
          typeof j.paymentMethod === "string") &&
        [j.distanceKm, j.hours, j.day, j.pay, j.headcount].every(
          Number.isFinite,
        ) &&
        typeof j.temporary === "boolean" &&
        Array.isArray(j.periods) &&
        j.periods.every((v) =>
          ["morning", "afternoon", "evening"].includes(v),
        ) &&
        ["Draft", "PendingReview", "Published", "Archived"].includes(
          j.status,
        ) &&
        j.demo === true &&
        !!j.requirements &&
        workNeeds.every(
          ({ requirement }) =>
            j.requirements[requirement] == null ||
            typeof j.requirements[requirement] === "boolean",
        ) &&
        ["seated", "stairs", "elevator", "finePrint"].every((k) => {
          const v = j.requirements[k as keyof typeof j.requirements];
          return v === null || typeof v === "boolean";
        }) &&
        ["standingMinutes", "maxLiftKg"].every((k) => {
          const v = j.requirements[k as keyof typeof j.requirements];
          return (
            v === null ||
            (typeof v === "number" && Number.isFinite(v) && v >= 0)
          );
        }) &&
        (j.requirements.breaksAvailable === undefined ||
          j.requirements.breaksAvailable === null ||
          typeof j.requirements.breaksAvailable === "boolean") &&
        ["breaks", "lighting", "other"].every((k) => {
          const v = j.requirements[k as keyof typeof j.requirements];
          return v === null || typeof v === "string";
        }) &&
        [null, "indoor", "outdoor"].includes(j.requirements.setting),
    ) &&
    s.jobs.every(
      (j) =>
        j.piecework === undefined ||
        (!!j.piecework &&
          ["件", "斤豆仁", "袋"].includes(j.piecework.unit) &&
          Number.isFinite(j.piecework.exampleQuantity) &&
          j.piecework.exampleQuantity >= 0 &&
          typeof j.piecework.acceptance === "string" &&
          !!j.piecework.acceptance.trim()),
    ) &&
    Array.isArray(s.applications) &&
    s.applications.every(
      (a) =>
        a &&
        typeof a.id === "string" &&
        typeof a.userId === "string" &&
        typeof a.jobId === "string" &&
        typeof a.submittedAt === "string" &&
        ["Submitted", "Waiting", "Accepted", "Withdrawn"].includes(a.status),
    ) &&
    Array.isArray(s.invitations) &&
    s.invitations.every(
      (i) =>
        i &&
        typeof i.id === "string" &&
        typeof i.inviterName === "string" &&
        ["person", "community"].includes(i.kind) &&
        typeof i.active === "boolean",
    )
  );
}
