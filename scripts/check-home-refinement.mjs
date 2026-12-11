import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import { defaultPreferences } from "../src/data/mock.ts";
const repo = createRepository({ read: () => null, write: () => {}, clear: () => {} });
repo.register("friend-demo", "QA", true);
const seed = repo.savePreferences(defaultPreferences);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(({ seed, language }) => {
      localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
      localStorage.setItem("senior-gigs.language", language);
      localStorage.setItem("senior-gigs.draft.v1.job.e1.new", JSON.stringify({ base: "new", jobDateRevision: 1, value: { job: { ...seed.jobs[0], id: "unfinished", category: "包装分拣", status: "Draft" }, step: 1 } }));
    }, { seed, language });
    await page.goto("http://127.0.0.1:3100/#/jobs");
    await page.locator(".jobCard").first().waitFor();
    assert.equal(await page.locator(".filterChip").count(), 6);
    assert.equal(await page.locator(".jobCard").count(), 20);
    const union = new Set();
    for (let i = 1; i <= 5; i++) {
      await page.locator(".filterChip").nth(i).click();
      await page.evaluate(() => new Promise(r => requestAnimationFrame(r)));
      const links = await page.locator(".jobCardBody").evaluateAll(nodes => nodes.map(n => n.getAttribute("href")));
      assert.ok(links.length > 0);
      links.forEach(link => union.add(link));
      if (i === 5) assert.equal(links.length, 4);
    }
    assert.equal(union.size, 20);
    await page.locator(".filterChip").first().click();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("senior-gigs.draft.v1.job.e1.new")).value.job.category), "理货分拣");
    const glass = await page.locator(".languageToggle,.homeSearch").evaluateAll(nodes => nodes.map(n => {
      const css = getComputedStyle(n); return { color: css.backgroundColor, blur: css.backdropFilter };
    }));
    assert.equal(glass.length, 2);
    glass.forEach(value => { assert.match(value.color, /0\.48\)/); assert.match(value.blur, /blur\(18px\)/); });
    assert.equal(await page.locator('.homeSearch input').evaluate(n => getComputedStyle(n).backgroundColor), "rgba(0, 0, 0, 0)");
    await page.locator(".homepageImage img").evaluate(img => img.decode());
    await page.screenshot({ path: `../output/home-refined-${language}.png` });
    await page.setViewportSize({ width: 1000, height: 1000 });
    await page.goto("http://127.0.0.1:3100/app-preview.html");
    const frame = page.frames().find(f => f.parentFrame());
    await frame.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--preview-top") === "32px");
    await frame.locator(".homepageImage img").evaluate(img => img.decode());
    const bounds = await frame.evaluate(() => {
      const links = [...document.querySelectorAll(".mobileNav a")].map(a => a.getBoundingClientRect());
      return { firstLeft: links[0].left, bottom: links[0].bottom, viewport: innerHeight, headerTop: document.querySelector(".brandButton").getBoundingClientRect().top, glow: getComputedStyle(document.querySelector('.mobileNav a[aria-current="page"]'), "::before").backgroundImage, glowBottom: getComputedStyle(document.querySelector('.mobileNav a[aria-current="page"]'), "::before").bottom };
    });
    assert.equal(bounds.firstLeft, 0);
    assert.equal(bounds.viewport - bounds.bottom, 18);
    assert.match(bounds.glow, /radial-gradient/);
    assert.equal(bounds.glowBottom, "-18px");
    assert.ok(bounds.headerTop >= 32);
    for (const selector of [".status", ".home"]) assert.equal(await page.locator(selector).evaluate(n => getComputedStyle(n).backgroundColor), "rgba(0, 0, 0, 0)");
    await page.screenshot({ path: `../output/home-refined-${language}-phone.png` });
    await frame.locator(".brandButton").click();
    assert.ok(await frame.locator(".drawerHeading").evaluate(n => n.getBoundingClientRect().top >= 32));
    await page.keyboard.press("Escape");
    await frame.locator('.mobileNav a[href="#/preferences"]').click();
    await frame.waitForURL("**/#/preferences");
    assert.equal(await frame.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--preview-top")), "32px");
    await page.setViewportSize({ width: 390, height: 844 });
    await frame.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--preview-top") === "0px");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(language, "five categories cover all 20 jobs; old draft migrated; glass and preview insets passed");
  }
} finally { await browser.close(); }
