import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { setup, visit, settle } from "./motion-helpers.mjs";
import { mockJobs } from "../src/data/mock.ts";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const counts = [];
try {
  for (const language of ["zh", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = await setup(page, language);
    await page.goto("http://127.0.0.1:3100/#/jobs");
    await page.locator(".jobCard").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `../output/compact-${language}-home.png` });
    const nav = () => page.locator('.mobileNav [aria-current="page"]');
    for (const [route, parent] of [
      ["/jobs", "/jobs"],
      ["/jobs/shop", "/jobs"],
      ["/jobs/shop/confirm", "/jobs"],
      ["/jobs/threads/success", "/applications"],
      ["/jobs/beans/success", "/applications"],
      ["/preferences", "/preferences"],
      ["/invite", "/invite"],
      ["/employers", "/employers"],
      ["/become-employer", "/employers"],
      ["/employer/new", "/employer"],
      ["/community", "/community"],
      ["/community/members", "/community/members"],
    ]) {
      await visit(page, route);
      await expect(nav()).toHaveAttribute("href", "#" + parent);
    }
    await visit(page, "/applications");
    await page.locator(".applicationCard h2 a").first().click();
    await settle(page);
    await expect(nav()).toHaveAttribute("href", "#/applications");
    await expect(page.locator(".conciseJobDetail > .backLink")).toHaveAttribute(
      "href",
      "#/applications",
    );
    await page.reload();
    await page.locator(".conciseJobDetail").waitFor();
    await expect(nav()).toHaveAttribute("href", "#/applications");
    await page.locator(".conciseJobDetail > .backLink").click();
    await page.locator(".bookingBody .primary").click();
    await settle(page);
    await expect(nav()).toHaveAttribute("href", "#/applications");
    await visit(page, "/preferences");
    assert.equal(await page.locator("#ignores-distance").count(), 0);
    const monday = await page.locator(".days .choice").first().boundingBox();
    const sunday = await page.locator(".days .choice").last().boundingBox();
    const morning = await page
      .locator(".periods .choice")
      .first()
      .boundingBox();
    assert.ok(Math.abs(monday.x - sunday.x) < 1);
    assert.ok(Math.abs(monday.width - sunday.width) < 1);
    assert.ok(Math.abs(monday.width - morning.width) < 1);
    assert.ok(Math.abs(monday.height - morning.height) < 1);
    await page.locator(".days .choice").last().click();
    assert.equal(
      await page
        .locator(".days .choice")
        .last()
        .evaluate((n) => getComputedStyle(n).outlineStyle),
      "none",
    );
    await page
      .locator(".days")
      .screenshot({ path: `../output/compact-${language}-days.png` });
    await page
      .locator(".periods")
      .screenshot({ path: `../output/compact-${language}-periods.png` });
    await page.keyboard.press("Tab");
    assert.notEqual(
      await page.evaluate(
        () => getComputedStyle(document.activeElement).outlineStyle,
      ),
      "none",
    );
    for (const job of mockJobs.filter((j) => j.status === "Published")) {
      await visit(page, "/jobs/" + job.id);
      await page.locator(".conciseJobDetail").waitFor();
      const chars = (await page.locator("main").innerText()).replace(
        /\s/g,
        "",
      ).length;
      counts.push({ language, id: job.id, chars });
      assert.equal(await page.locator(".detailDisclosure[open]").count(), 0);
      await page.locator(".detailDisclosure summary").first().click();
      await expect(page.locator(".conditionGrid")).toBeVisible();
    }
    await visit(page, "/jobs/beans");
    await page.screenshot({
      path: `../output/compact-${language}-detail.png`,
      fullPage: true,
    });
    assert.deepEqual(errors, []);
    await page.close();
  }
  const before = JSON.parse(
    readFileSync("../output/details-before.json", "utf8"),
  );
  const compared = counts.map((r) => ({
    ...r,
    before: before.find((b) => b.id === r.id && b.language === r.language)
      .chars,
  }));
  const ratio =
    compared.reduce((s, r) => s + r.chars, 0) /
    compared.reduce((s, r) => s + r.before, 0);
  writeFileSync(
    "../output/details-after.json",
    JSON.stringify({ compared, ratio }, null, 2),
  );
  console.log(
    "Navigation, pointer/keyboard focus, availability, all job disclosures passed. Visible text retained:",
    ratio,
  );
} finally {
  await browser.close();
}
