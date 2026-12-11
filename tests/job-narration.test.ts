import { test } from "node:test";
import assert from "node:assert/strict";
import { mockJobs, defaultPreferences } from "../src/data/mock.ts";
import { jobNarration, speechChunks } from "../src/ui/jobNarration.ts";
import { displayConditions } from "../src/domain/displayConditions.ts";
import { matchJob } from "../src/domain/matching.ts";
import { translate } from "../src/ui/translations.ts";

test("narration preserves piecework units, no guarantee, acceptance and dates in both languages", () => {
  const beans = mockJobs.find((job) => job.id === "beans")!;
  const zh = jobNarration(beans, defaultPreferences, "zh").join(" ");
  const en = jobNarration(beans, defaultPreferences, "en").join(" ");
  assert.match(zh, /每斤豆仁1.5元/);
  assert.match(zh, /没有保底/);
  assert.ok(zh.includes(translate(beans.piecework!.acceptance, "zh")));
  assert.match(en, /1.5 yuan per 500 g/);
  assert.match(en, /no guaranteed minimum/);
  assert.ok(zh.includes(beans.date.slice(0, 4)));
  assert.match(zh, /点整/);
  assert.doesNotMatch(en, /[\u3400-\u9fff]/u);
});

test("all seed narrations are localized and read only the same selected conditions as the screen", () => {
  for (const job of mockJobs) {
    for (const language of ["zh", "en"] as const) {
      const chunks = jobNarration(job, defaultPreferences, language);
      assert.ok(
        chunks.every((chunk) => chunk.length > 0 && chunk.length <= 150),
      );
      if (language === "en")
        assert.doesNotMatch(chunks.join(" "), /[\u3400-\u9fff]/u);
      const conditions = displayConditions(matchJob(job, defaultPreferences));
      const spokenConditions = chunks.filter((chunk) =>
        /^(符合您的需要：|需要留意：|Fits your needs: |Please note: )/.test(
          chunk,
        ),
      );
      assert.equal(spokenConditions.length, conditions.length);
      conditions.forEach((condition, index) =>
        assert.ok(
          spokenConditions[index].endsWith(
            translate(condition.label, language),
          ),
        ),
      );
      if (!job.piecework)
        assert.ok(
          chunks[1].includes(language === "zh" ? "每次" : "agreed shift"),
        );
    }
  }
});

test("chunking keeps all words and decimals in long employer-authored descriptions", () => {
  const text =
    "Read this sentence with 1.50 yuan and careful instructions. ".repeat(30);
  const parts = speechChunks([text, "", "  "]);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((part) => part.length <= 150));
  assert.equal(parts.join(" ").replace(/\s/g, ""), text.replace(/\s/g, ""));
});
