import { test } from "node:test";
import assert from "node:assert/strict";
import { mockJobs, defaultPreferences } from "../src/data/mock.ts";
import {
  workNeeds,
  preferenceWorkNeeds,
  workNeedConditions,
} from "../src/domain/workNeeds.ts";
import { matchJob, rankJobs } from "../src/domain/matching.ts";
import { createRepository, initialState } from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";
import { translate } from "../src/ui/translations.ts";

test("active self-reported needs distinguish fit, mismatch, unknown and skipped answers", () => {
  assert.equal(preferenceWorkNeeds.length, 3);
  for (const need of preferenceWorkNeeds) {
    const p = { ...defaultPreferences, [need.preference]: need.activeWhen };
    for (const [value, expected] of [
      [need.desired, "fit"],
      [!need.desired, "caution"],
      [null, "unknown"],
      [undefined, "unknown"],
    ] as const) {
      const job = {
        ...mockJobs[0],
        requirements: {
          ...mockJobs[0].requirements,
          [need.requirement]: value,
        },
      };
      assert.equal(
        matchJob(job, p).find((r) => r.key === need.requirement)?.kind,
        expected,
        need.preference,
      );
      for (const skipped of [null, undefined, !need.activeWhen]) {
        assert.equal(
          matchJob(job, { ...p, [need.preference]: skipped }).some(
            (r) => r.key === need.requirement,
          ),
          false,
        );
      }
    }
  }
});

test("take-home preference changes ranking and strict matching without blocking applications", () => {
  const onsite = { ...mockJobs[0], id: "onsite" };
  const takehome = {
    ...onsite,
    id: "takehome",
    requirements: { ...onsite.requirements, takeHomeAvailable: true },
  };
  const p = { ...defaultPreferences, wantsTakeHome: true };
  assert.deepEqual(
    rankJobs([onsite, takehome], p).map((j) => j.id),
    ["takehome", "onsite"],
  );
  assert.equal(
    matchJob(onsite, p).every((r) => r.kind === "fit"),
    false,
  );
  assert.equal(
    matchJob(takehome, p).every((r) => r.kind === "fit"),
    true,
  );
  const repo = createRepository({
    read: () => null,
    write: () => {},
    clear: () => {},
  });
  repo.register("friend-demo", "测试", true);
  repo.savePreferences(p);
  assert.equal(repo.apply("beans", true).applications[0].jobId, "beans");
});

test("old records and drafts survive without invented answers; new answers persist and validate", () => {
  let raw = "";
  const storage = {
    read: () => raw || null,
    write: (v: string) => {
      raw = v;
    },
    clear: () => {
      raw = "";
    },
  };
  const repo = createRepository(storage);
  repo.register("friend-demo", "保留用户", true);
  const old = repo.apply("beans", true);
  old.jobs.push({
    ...structuredClone(mockJobs[0]),
    id: "custom-draft",
    status: "Draft",
    title: "自己的草稿",
  });
  for (const n of workNeeds) {
    delete old.preferences[n.preference];
    for (const j of old.jobs) delete j.requirements[n.requirement];
  }
  storage.write(JSON.stringify(old));
  const restored = createRepository(storage);
  const state = restored.load();
  assert.equal(restored.warning(), "");
  assert.equal(state.user?.name, "保留用户");
  assert.equal(state.applications.length, 1);
  assert.equal(
    workNeedConditions(state.jobs.at(-1)!.requirements).every(([, v]) =>
      v.includes("未说明"),
    ),
    true,
  );
  for (const n of workNeeds)
    assert.equal(state.preferences[n.preference], undefined);
  const next = {
    ...state.preferences,
    days: [1, 2, 3, 4, 5, 6, 0],
    periods: defaultPreferences.periods,
    recognizesEnglishLetters: false,
    canUseWorkApps: false,
    wantsGuidance: true,
    wantsTakeHome: true,
    wantsQuiet: true,
  };
  restored.savePreferences(next);
  assert.deepEqual(createRepository(storage).load().preferences, next);
  for (const n of workNeeds) {
    const invalid = initialState();
    Object.assign(invalid.preferences, { [n.preference]: "yes" });
    assert.equal(isDemoState(invalid), false);
    const invalidJob = initialState();
    Object.assign(invalidJob.jobs[0].requirements, { [n.requirement]: 1 });
    assert.equal(isDemoState(invalidJob), false);
  }
});

test("all 20 jobs describe the five needs and every new prompt and condition is bilingual", () => {
  for (const job of mockJobs) {
    assert.equal(workNeedConditions(job.requirements).length, 5);
    for (const n of workNeeds)
      assert.ok(Object.hasOwn(job.requirements, n.requirement));
  }
  assert.equal(
    mockJobs.filter((j) => j.requirements.takeHomeAvailable).length,
    4,
  );
  for (const need of workNeeds) {
    for (const key of [
      "question",
      "hint",
      "yes",
      "no",
      "label",
      "employerQuestion",
      "present",
      "absent",
      "unknown",
    ] as const) {
      assert.doesNotMatch(
        translate(need[key], "en"),
        /[\u3400-\u9fff]/u,
        need[key],
      );
    }
  }
});
