import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultPreferences, mockJobs } from "../src/data/mock.ts";
import { matchJob, rankJobs } from "../src/domain/matching.ts";
import { createRepository, initialState } from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";
test("retired unlimited-distance flag cannot bypass distance matching or ranking", () => {
  const near = { ...mockJobs[0], id: "z-near", distanceKm: 1 };
  const far = { ...near, id: "a-far", distanceKm: 100 };
  const p = { ...defaultPreferences, ignoresDistance: true };
  assert.deepEqual(matchJob(far, p), matchJob(far, defaultPreferences));
  assert.equal(
    matchJob(far, p).find((r) => r.key === "distance")?.kind,
    "caution",
  );
  assert.equal(rankJobs([far, near], p)[0].id, "z-near");
});
test("legacy distance setting retires without losing the chosen limit or other records", () => {
  const old = initialState();
  old.preferences.maxDistanceKm = 5;
  old.preferences.ignoresDistance = true;
  let raw = JSON.stringify(old);
  const storage = {
    read: () => raw,
    write: (v: string) => {
      raw = v;
    },
    clear: () => {},
  };
  const repo = createRepository(storage);
  const restored = repo.load();
  assert.equal(restored.preferences.ignoresDistance, false);
  assert.equal(restored.preferences.maxDistanceKm, 5);
  assert.deepEqual(restored.applications, old.applications);
  assert.deepEqual(restored.jobs, old.jobs);
  repo.register("friend-demo", "林阿姨", true);
  const saved = repo.savePreferences({
    ...defaultPreferences,
    maxDistanceKm: 10,
    ignoresDistance: true,
  });
  assert.equal(saved.preferences.ignoresDistance, false);
  assert.equal(saved.preferences.maxDistanceKm, 10);
  delete old.preferences.ignoresDistance;
  assert.ok(isDemoState(old));
});
