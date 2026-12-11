import { test } from "node:test";
import assert from "node:assert/strict";
import { createRepository, initialState } from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";
import { mockJobs } from "../src/data/mock.ts";
test("employer onboarding persists separately from worker data and new jobs await review", () => {
  let raw: string | null = null;
  const storage = {
    read: () => raw,
    write: (v: string) => {
      raw = v;
    },
    clear: () => {
      raw = null;
    },
  };
  const repo = createRepository(storage);
  repo.register("friend-demo", "求职用户", true);
  repo.apply("beans", true);
  assert.throws(() =>
    repo.saveEmployerAccount({
      name: " ",
      contactName: "陈",
      location: "姑苏区",
    }),
  );
  let state = repo.saveEmployerAccount({
    name: "邻里小店",
    contactName: "陈",
    location: "姑苏区",
  });
  const id = state.employerAccount!.id;
  assert.equal(state.user!.name, "求职用户");
  assert.equal(state.applications.length, 1);
  assert.equal(createRepository(storage).load().employerAccount!.id, id);
  state = repo.saveDraft({
    ...mockJobs[1],
    id: "new-local-job",
    employerId: id,
    employerName: "forged name",
    title: "整理货架",
  });
  assert.equal(state.jobs.at(-1)!.status, "Draft");
  assert.equal(state.jobs.at(-1)!.employerName, "邻里小店");
  state = repo.submitJob("new-local-job");
  assert.equal(state.jobs.at(-1)!.status, "PendingReview");
  state = repo.saveEmployerAccount({
    name: "邻里日用店",
    contactName: "陈",
    location: "姑苏区",
  });
  assert.equal(state.employerAccount!.id, id);
  assert.equal(state.jobs.at(-1)!.employerName, "邻里日用店");
  assert.equal(state.applications.length, 1);
});
test("legacy states remain valid while malformed employer profiles are rejected", () => {
  assert.equal(isDemoState(initialState()), true);
  assert.equal(
    isDemoState({
      ...initialState(),
      employerAccount: { id: "a", name: "店", contactName: "", location: "区" },
    }),
    false,
  );
  assert.equal(
    isDemoState({ ...initialState(), employerAccount: null }),
    false,
  );
});
