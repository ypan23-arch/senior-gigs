import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { setup, visit, seedState } from "./motion-helpers.mjs";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 1000, height: 1000 },
      reducedMotion: "reduce",
    });
    const errors = await setup(page, language);
    await page.goto("http://127.0.0.1:3100/app-preview.html");
    const f = page.frames().find((f) => f !== page.mainFrame());
    await f.locator(".jobCard").first().waitFor();
    await f.evaluate(() => document.fonts.ready);
    await f.locator(".homepageImage img").evaluate((i) => i.decode());
    for (const [name, path] of [
      ["home", "/jobs"],
      ["preferences", "/preferences"],
      ["applications", "/applications"],
      ["profile", "/profile"],
      ["progress", "/jobs/threads/success"],
    ]) {
      await visit(f, path);
      await page
        .locator("iframe")
        .screenshot({ path: `../output/refinement-${language}-${name}.png` });
      if (name === "profile") {
        assert.doesNotMatch(
          await f.locator(".profilePage").innerText(),
          /演示|选填|optional|demo/i,
        );
      }
      if (name === "home") {
        await expect(
          f.locator(".mobileNav .icon-preferences circle").first(),
        ).toHaveCSS("fill", "none");
        await expect(
          f.locator(
            '.jobCard:has(.jobHeadingLink[href="#/jobs/threads"]) .cardFooter',
          ),
        ).toContainText(language === "zh" ? "待回复" : "Awaiting reply");
        await expect(
          f.locator(
            '.jobCard:has(.jobHeadingLink[href="#/jobs/beans"]) .cardFooter',
          ),
        ).toContainText(language === "zh" ? "老板已同意" : "Confirmed");
        await expect(f.locator(".filterChip.active").first()).toHaveCSS(
          "backdrop-filter",
          "blur(18px) saturate(1.25)",
        );
      }
      if (name === "preferences") {
        console.log(
          language,
          await f.locator(".choiceGrid").evaluateAll((ns) =>
            ns.map((n) => ({
              width: n.getBoundingClientRect().width,
              left: n.getBoundingClientRect().left,
              display: getComputedStyle(n).display,
            })),
          ),
        );
        await expect(
          f.locator(".mobileNav .icon-preferences circle").first(),
        ).toHaveCSS("fill", "rgb(37, 41, 35)");
        await f.locator(".choiceGrid.periods").scrollIntoViewIfNeeded();
        await page
          .locator("iframe")
          .screenshot({
            path: `../output/refinement-${language}-availability.png`,
          });
      }
      if (name === "applications") {
        await f.locator(".bookingMap").first().click();
        await expect(f.locator(".routeDialog[open]")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(f.locator("dialog[open]")).toHaveCount(0);
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      language,
      "visual pages, profile labels, selected knob, map preview passed",
    );
    await page.close();
  }
  const sample = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const seed = seedState();
  seed.applications = seed.applications.filter((a) => a.status !== "Accepted");
  await sample.addInitScript((seed) => {
    localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
    localStorage.setItem("senior-gigs.language", "zh");
  }, seed);
  await sample.goto("http://127.0.0.1:3100/#/applications");
  await expect(sample.locator(".bookingStatus")).toContainText("工作安排示例");
  await sample.locator(".bookingMap").click();
  await expect(sample.locator("dialog[open]")).toBeVisible();
  assert.equal(await sample.locator('a[href*="google.com/maps"]').count(), 0);
  await sample.keyboard.press("Escape");
  const stored = await sample.evaluate(() =>
    JSON.parse(localStorage.getItem("senior-gigs.demo.v1")),
  );
  assert.deepEqual(stored.applications, seed.applications);
  await sample.close();
  console.log(
    "Confirmed example shown without changing pending applications; map remains local.",
  );
} finally {
  await browser.close();
}
