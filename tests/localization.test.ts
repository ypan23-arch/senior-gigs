import { test } from "node:test";
import assert from "node:assert/strict";
import { mockJobs, defaultPreferences } from "../src/data/mock.ts";
import { matchJob } from "../src/domain/matching.ts";
import { payText } from "../src/domain/compensation.ts";
import { conditions } from "../src/ui/labels.ts";
import { translate } from "../src/ui/translations.ts";
import { initialState } from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";

test("all seed job details, pay and matching conditions have English copy", () => {
  for (const job of mockJobs) {
    const copy = [
      job.title,
      job.category,
      job.location,
      job.description,
      job.settlement,
      job.paymentMethod!,
      payText(job),
      ...conditions(job.requirements).flat(),
      ...matchJob(job, defaultPreferences).map((r) => r.label),
      ...(job.piecework ? [job.piecework.unit, job.piecework.acceptance] : []),
    ];
    for (const value of copy) {
      assert.doesNotMatch(translate(value, "en"), /[\u3400-\u9fff]/u, value);
      assert.ok(translate(value, "zh").trim().length > 0);
    }
  }
  assert.equal(translate("My custom job", "en"), "My custom job");
  assert.equal(translate("用户自己填写的工作", "en"), "用户自己填写的工作");
});
test("optional payment method supports old records and rejects invalid data", () => {
  const state = initialState();
  delete state.jobs[0].paymentMethod;
  assert.equal(isDemoState(state), true);
  const invalid = structuredClone(state) as unknown as {
    jobs: { paymentMethod: unknown }[];
  };
  invalid.jobs[0].paymentMethod = 123;
  assert.equal(isDemoState(invalid), false);
});
