import { test } from "node:test";
import assert from "node:assert/strict";
import { mockJobs, defaultPreferences } from "../src/data/mock.ts";
import { nextMonth } from "../src/domain/jobDates.ts";
import { matchesJobSearch } from "../src/domain/search.ts";
import { createRepository } from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";

function memory() {
  let raw: string | null = null;
  return {
    read: () => raw,
    write: (s: string) => {
      raw = s;
    },
    clear: () => {
      raw = null;
    },
  };
}
test("calendar month shift handles month ends and year boundaries", () => {
  assert.equal(nextMonth("2026-11-24"), "2026-12-24");
  assert.equal(nextMonth("2026-12-31"), "2027-01-31");
  assert.equal(nextMonth("2027-01-31"), "2027-02-28");
  assert.equal(nextMonth("2028-01-31"), "2028-02-29");
  for (const job of mockJobs)
    assert.equal(job.day, new Date(job.date + "T12:00:00Z").getUTCDay());
  assert.equal(mockJobs.find((j) => j.id === "shop")?.date, "2026-12-24");
});
test("old saved jobs migrate once and preserve applications, profile and preferences", () => {
  const storage = memory();
  const repo = createRepository(storage);
  repo.register("friend-demo", "林阿姨", true);
  repo.savePreferences(defaultPreferences);
  const old = repo.apply("shop", true);
  delete old.jobDateRevision;
  old.jobs.push({
    ...mockJobs[0],
    id: "local-old",
    date: "2026-12-31",
    day: 4,
    status: "Draft",
  });
  storage.write(JSON.stringify(old));
  const updated = createRepository(storage).load();
  assert.equal(
    updated.jobs.find((j) => j.id === "local-old")?.date,
    "2027-01-31",
  );
  assert.deepEqual(updated.user, old.user);
  assert.deepEqual(updated.preferences, old.preferences);
  assert.deepEqual(updated.applications, old.applications);
  assert.deepEqual(createRepository(storage).load(), updated);
});
test("withdrawal is persistent, idempotent and can be followed by reapplication", () => {
  const storage = memory();
  let repo = createRepository(storage);
  repo.register("friend-demo", "林阿姨", true);
  const applied = repo.apply("shop", true).applications[0];
  repo.advanceApplication(applied.id);
  const withdrawn = repo.withdrawApplication(applied.id);
  assert.equal(isDemoState(withdrawn), true);
  assert.equal(withdrawn.applications[0].status, "Withdrawn");
  assert.equal(repo.withdrawApplication(applied.id).applications.length, 1);
  assert.throws(() => repo.advanceApplication(applied.id));
  repo = createRepository(storage);
  assert.equal(repo.load().applications[0].status, "Withdrawn");
  assert.equal(repo.apply("shop", true).applications[0].status, "Submitted");
  assert.equal(repo.apply("shop", true).applications.length, 1);
  repo.advanceApplication(applied.id);
  repo.advanceApplication(applied.id);
  assert.throws(() => repo.withdrawApplication(applied.id));
  assert.equal(repo.snapshot().applications[0].status, "Accepted");
  assert.throws(() => repo.withdrawApplication("someone-else"));
});
test("search supports category names and everyday synonyms without inventing results", () => {
  assert.equal(
    mockJobs.filter((j) => matchesJobSearch(j, "stocking shelves")).length,
    2,
  );
  assert.equal(mockJobs.filter((j) => matchesJobSearch(j, "理货")).length, 2);
  assert.ok(
    mockJobs.some((j) => matchesJobSearch(j, "剥豆") && j.id === "beans"),
  );
  assert.ok(
    mockJobs.some((j) => matchesJobSearch(j, "修线头") && j.id === "threads"),
  );
  assert.equal(
    mockJobs.filter((j) => matchesJobSearch(j, "完全不存在的工作")).length,
    0,
  );
});
test("new availability starts empty; saved choices survive reload", () => {
  const storage = memory();
  const repo = createRepository(storage);
  const fresh = repo.register("friend-demo", "林阿姨", true);
  assert.deepEqual(fresh.preferences.days, []);
  assert.deepEqual(fresh.preferences.periods, []);
  assert.throws(() => repo.savePreferences(fresh.preferences));
  repo.savePreferences({
    ...defaultPreferences,
    days: [2],
    periods: ["morning"],
  });
  assert.deepEqual(createRepository(storage).load().preferences.days, [2]);
});
