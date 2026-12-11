import { test } from "node:test";
import assert from "node:assert/strict";
import { displayConditions } from "../src/domain/displayConditions.ts";
import { matchJob } from "../src/domain/matching.ts";
import { mockJobs, defaultPreferences } from "../src/data/mock.ts";
import { preferenceWorkNeeds } from "../src/domain/workNeeds.ts";

test("seating appears only as a benefit and stairs only as a concern", () => {
  for (const seated of [true, false, null]) {
    for (const stairs of [true, false, null]) {
      const job = {
        ...mockJobs[0],
        requirements: { ...mockJobs[0].requirements, seated, stairs },
      };
      const reasons = displayConditions(
        matchJob(job, {
          ...defaultPreferences,
          wantsSeated: true,
          avoidsStairs: true,
        }),
      );
      assert.equal(
        reasons.some((r) => r.key === "seated"),
        seated === true,
      );
      assert.equal(
        reasons.some((r) => r.key === "stairs"),
        stairs === true,
      );
      assert.equal(
        reasons.find((r) => r.key === "seated")?.kind,
        seated === true ? "fit" : undefined,
      );
      assert.equal(
        reasons.find((r) => r.key === "stairs")?.kind,
        stairs === true ? "caution" : undefined,
      );
      const ignored = displayConditions(
        matchJob(job, {
          ...defaultPreferences,
          wantsSeated: false,
          avoidsStairs: false,
        }),
      );
      assert.equal(
        ignored.some((r) => ["seated", "stairs"].includes(r.key)),
        false,
      );
    }
  }
});

test("new needs show only selected, confirmed benefits; skipping never invents an ability", () => {
  for (const need of preferenceWorkNeeds) {
    for (const value of [true, false, null, undefined]) {
      const job = {
        ...mockJobs[0],
        requirements: {
          ...mockJobs[0].requirements,
          [need.requirement]: value,
        },
      };
      const selected = {
        ...defaultPreferences,
        [need.preference]: need.activeWhen,
      };
      const shown = displayConditions(matchJob(job, selected));
      assert.equal(
        shown.some((r) => r.key === need.requirement),
        value === need.desired,
      );
      for (const skipped of [null, undefined, !need.activeWhen]) {
        const hidden = displayConditions(
          matchJob(job, { ...selected, [need.preference]: skipped }),
        );
        assert.equal(
          hidden.some((r) => r.key === need.requirement),
          false,
        );
      }
      // Display suppression must not turn a mismatch or unknown into a strict match.
      if (value !== need.desired)
        assert.notEqual(
          matchJob(job, selected).find((r) => r.key === need.requirement)?.kind,
          "fit",
        );
    }
  }
});

test("display groups benefits before concerns, removes duplicates and unknowns", () => {
  const shown = displayConditions([
    { key: "stairs", kind: "caution", label: "stairs" },
    { key: "quietEnvironment", kind: "fit", label: "quiet" },
    { key: "stairs", kind: "caution", label: "duplicate" },
    { key: "seated", kind: "unknown", label: "unknown" },
    { key: "lift", kind: "fit", label: "within limit" },
    { key: "standing", kind: "caution", label: "over limit" },
  ]);
  assert.deepEqual(
    shown.map((r) => r.key),
    ["quietEnvironment", "stairs", "standing"],
  );
});

test("retired preferences in saved records no longer affect matching", () => {
  for (const job of mockJobs) {
    assert.deepEqual(
      matchJob(job, { ...defaultPreferences, wantsBreaks: true, canUseWorkApps: false, wantsGuidance: true }),
      matchJob(job, { ...defaultPreferences, wantsBreaks: false, canUseWorkApps: null, wantsGuidance: null }),
    );
  }
});
