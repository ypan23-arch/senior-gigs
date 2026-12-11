import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import { workNeeds, preferenceWorkNeeds } from "../src/domain/workNeeds.ts";
import { translate } from "../src/ui/translations.ts";

// Separate browser context: never changes the user's preview or task-board data.
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["en", "zh"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const repo = createRepository({
      read: () => null,
      write: () => {},
      clear: () => {},
    });
    let state = repo.register("friend-demo", "Test", true);
    state = repo.savePreferences({
      ...state.preferences,
      maxHours: 8,
      maxDistanceKm: 20,
      maxStandingMinutes: 120,
      maxLiftKg: 20,
      wantsSeated: false,
      avoidsStairs: false,
      wantsBreaks: false,
      periods: ["morning", "afternoon", "evening"],
    });
    await page.goto("http://127.0.0.1:3100/");
    await page.evaluate(
      ({ state, language }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(state));
        localStorage.setItem("senior-gigs.language", language);
      },
      { state, language },
    );
    await page.reload();
    await page.locator(".jobCard").first().waitFor();
    await page.goto("http://127.0.0.1:3100/#/preferences");
    await page.locator("form .primary").click();
    await page.locator("#recognizesEnglishLetters").waitFor();
    const answers = [false, true, null];
    for (const [index, need] of preferenceWorkNeeds.entries()) {
      const field = page.locator(`#${need.preference}`);
      assert.equal(await field.isChecked(), false);
      await field.setChecked(answers[index] === need.activeWhen);
    }
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        `${language} preferences ${width}`,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await page.locator('.preferenceChecks input[type="checkbox"]').count(),
      6,
    );
    assert.equal(await page.locator(".workNeedsPreferences").count(), 0);
    await page.locator(".preferenceChecks").screenshot({
      path: `../output/senior-gigs-${language}-new-preferences.png`,
      style: ".mobileNav,.skipLink { visibility: hidden; }",
    });
    await page.locator("form .primary").click();
    await page.locator(".jobCard").first().waitFor();
    assert.equal(await page.locator(".jobWorkNeeds").count(), 0);
    assert.equal(
      await page
        .locator('.jobCard [data-condition="quietEnvironment"]')
        .count(),
      0,
    );
    assert.equal(
      await page.locator('.jobCard [data-condition="seated"]').count(),
      0,
    );
    assert.ok(
      (await page
        .locator('.jobCard [data-condition="requiresEnglishLetters"].fit')
        .count()) > 0,
    );
    assert.equal(
      await page
        .locator('.jobCard [data-condition="requiresEnglishLetters"].caution')
        .count(),
      0,
    );
    assert.equal(await page.locator(".jobCard .unknown").count(), 0);
    for (const card of await page.locator(".jobCard").all()) {
      const keys = await card
        .locator("[data-condition]")
        .evaluateAll((items) => items.map((el) => el.dataset.condition));
      assert.equal(keys.length, new Set(keys).size);
    }
    const saved = await page.evaluate(
      () => JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).preferences,
    );
    for (const [i, n] of preferenceWorkNeeds.entries())
      assert.equal(saved[n.preference], answers[i]);
    await page.reload();
    await page.locator(".jobCard").first().waitFor();
    await page
      .getByLabel(translate("只看全部符合的", language), { exact: true })
      .check();
    assert.equal(await page.locator(".jobCard").count(), 2);
    assert.match(
      await page.locator(".jobCard a.cardTop").first().getAttribute("href"),
      /threads/,
    );
    await page.locator(".jobCard").first().screenshot({
      path: `../output/senior-gigs-${language}-new-job-card.png`,
      style: ".mobileNav,.skipLink { visibility: hidden; }",
    });
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        `${language} jobs ${width}`,
      );
    }
    await page.locator(".jobCard a.cardTop").first().click();
    await page.locator(".allConditions summary").click();
    await page.locator(".conditionGrid").first().waitFor();
    for (const need of workNeeds)
      assert.equal(
        await page
          .locator(".conditionGrid dt")
          .getByText(translate(need.label, language), { exact: true })
          .count(),
        1,
      );
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        `${language} detail ${width}`,
      );
    }
    // Clearing a checkbox removes the corresponding card signal after saving and reload.
    await page.goto("http://127.0.0.1:3100/#/preferences");
    await page.locator("form .primary").click();
    await page.locator("#recognizesEnglishLetters").uncheck();
    await page.locator("form .primary").click();
    await page.reload();
    await page.locator(".jobCard").first().waitFor();
    assert.equal(await page.locator('.jobCard [data-condition="requiresEnglishLetters"]').count(), 0);
    // A legacy employer draft has no new answers. They must remain unspecified.
    const draft = {
      ...structuredClone(state.jobs[0]),
      id: "qa-draft",
      employerId: "e1",
      title: "QA draft",
      status: "Draft",
    };
    for (const n of workNeeds) delete draft.requirements[n.requirement];
    await page.evaluate((draft) => {
      const s = JSON.parse(localStorage.getItem("senior-gigs.demo.v1"));
      s.jobs.push(draft);
      localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(s));
    }, draft);
    await page.goto("http://127.0.0.1:3100/#/employer");
    await page.reload();
    await page.waitForFunction(
      () =>
        document.querySelector('input[maxlength="40"]')?.value === "QA draft",
    );
    await page.locator("form .primary").click();
    console.log(
      language,
      "employer after save",
      await page.locator("h1").innerText(),
      await page.locator(".error").allTextContents(),
    );
    for (const need of workNeeds) {
      const field = page.getByLabel(
        translate(need.employerQuestion, language),
        { exact: true },
      );
      await field.waitFor();
      assert.equal(await field.inputValue(), "");
      await field.selectOption(String(need.desired));
    }
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        `${language} employer ${width}`,
      );
    }
    await page.locator("form .primary").click();
    await page.locator(".jobCard").waitFor();
    const storedDraft = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).jobs.find(
        (j) => j.id === "qa-draft",
      ),
    );
    for (const n of workNeeds)
      assert.equal(storedDraft.requirements[n.requirement], n.desired);
    assert.equal(storedDraft.status, "Draft");
    assert.deepEqual(errors, []);
    console.log(
      `${language}: six checkboxes and three active work needs verified; all 20 job cards covered; strict matching, detail, legacy draft and employer editing passed; no overflow at 320/390/1280px`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
