import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import { workNeeds } from "../src/domain/workNeeds.ts";
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const repo = createRepository({
      read: () => null,
      write: () => {},
      clear: () => {},
    });
    const seed = repo.register("friend-demo", "QA", true);
    await p.goto("http://127.0.0.1:3100/");
    await p.evaluate(
      ({ seed, language }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
        localStorage.setItem("senior-gigs.language", language);
      },
      { seed, language },
    );
    await p.reload();
    await p.locator(".jobCard").first().waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: `../output/senior-gigs-${language}-balanced-filters.png`,
    });
    await p.setViewportSize({ width: 390, height: 1400 });
    await p
      .locator(".jobCard")
      .first()
      .screenshot({
        path: `../output/senior-gigs-${language}-refined-card.png`,
        style: ".mobileNav,.skipLink{visibility:hidden}",
      });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator(".brandButton").click();
    await p.locator(".sideMenu[open]").waitFor();
    assert.equal(await p.locator('.sideMenu a[href="#/employers"]').count(), 0);
    assert.equal(
      await p.locator('.sideMenu a[href="#/become-employer"]').count(),
      1,
    );
    await p.screenshot({
      path: `../output/senior-gigs-${language}-employer-menu.png`,
    });
    await p.locator('.sideMenu a[href="#/become-employer"]').click();
    await p
      .locator("input[name=businessName]")
      .fill(language === "zh" ? "邻里手作坊" : "Neighborhood Workshop");
    await p.locator("input[name=contactName]").fill("QA");
    await p
      .locator("input[name=businessLocation]")
      .fill(language === "zh" ? "苏州 · 姑苏区" : "Gusu, Suzhou");
    await p.screenshot({
      path: `../output/senior-gigs-${language}-employer-signup.png`,
    });
    await p.locator("form .primary").click();
    await p.locator(".employerHub").waitFor();
    assert.equal(await p.locator(".employerPost").count(), 0);
    await p.locator('.employerHero a[href="#/employer/new"]').click();
    await p
      .locator('input[maxlength="40"]')
      .fill(language === "zh" ? "礼品装袋" : "Packing gifts");
    await p.locator('textarea[maxlength="500"]').fill("Pack gifts by hand.");
    await p.locator("form .primary").click();
    await p.locator("select[aria-label]").first().waitFor();
    for (const need of workNeeds)
      await p
        .locator("select[aria-label]")
        .nth(workNeeds.indexOf(need))
        .selectOption(String(need.desired));
    await p.locator("form .primary").click();
    await p.locator(".jobCard").waitFor();
    const snapshot = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("senior-gigs.demo.v1")),
    );
    const own = snapshot.jobs.find(
      (j) => j.employerId === snapshot.employerAccount.id,
    );
    assert.equal(own.status, "Draft");
    assert.equal(own.requirements.takeHomeAvailable, true);
    await p.goto("http://127.0.0.1:3100/#/employers");
    await p.locator(".employerPost").waitFor();
    await p.locator(`a[href="#/employer/${own.id}"]`).click();
    assert.equal(
      await p.locator('input[maxlength="40"]').inputValue(),
      own.title,
    );
    await p.locator("form .primary").click();
    await p.locator("select[aria-label]").first().waitFor();
    assert.equal(
      await p.locator("select[aria-label]").nth(3).inputValue(),
      "true",
    );
    await p.locator("form .primary").click();
    await p.locator(".jobCard").waitFor();
    await p.locator("button.primary").last().click();
    await p.locator(".employerHub").waitFor();
    assert.equal(await p.locator(".employerPost").count(), 1);
    const submitted = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("senior-gigs.demo.v1")),
    );
    assert.equal(
      submitted.jobs.find((j) => j.id === own.id).status,
      "PendingReview",
    );
    assert.equal(submitted.user.id, seed.user.id);
    await p.reload();
    await p.locator(".employerPost").waitFor();
    await p.screenshot({
      path: `../output/senior-gigs-${language}-employer-hub.png`,
    });
    await p.locator(`a[href="#/employers/${own.id}"]`).click();
    await p.locator(".employerJobPreview").waitFor();
    assert.equal(await p.locator(".jobCard h2").innerText(), own.title);
    console.log(
      language +
        ": original menu entry retained, independent employer signup, new draft, resume, five conditions, submit, reload and preview passed",
    );
    await p.close();
  }
} finally {
  await b.close();
}
