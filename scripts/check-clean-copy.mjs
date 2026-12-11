import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { setup, visit, settle, expectTransition } from "./motion-helpers.mjs";
import { mockJobs } from "../src/data/mock.ts";

const b = await chromium.launch({ channel: "msedge", headless: true });
const reports = [];
const forbidden =
  /演示|模拟|虚构|示例|例子|假工作|课堂|试用版|\b(?:demo|fictional|simulated|classroom|examples?)\b/i;
try {
  for (const language of ["zh", "en"]) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = await setup(p, language);

    await p.goto("http://127.0.0.1:3100/#/jobs");
    await p.locator(".jobCard").first().waitFor();
    const routes = [
      "/",
      "/invitation/friend-demo",
      "/invitation/community-demo",
      "/register/friend-demo",
      "/jobs",
      "/preferences",
      "/applications",
      "/invite",
      "/profile",
      "/become-employer",
      "/employers",
      "/employer/new",
      "/community",
      "/community/members",
      "/jobs/shop/confirm",
      "/jobs/threads/success",
      "/jobs/beans/success",
      "/demo",
      ...mockJobs
        .filter((j) => j.status === "Published")
        .map((j) => "/jobs/" + j.id),
    ];
    for (const route of routes) {
      await visit(p, route);
      for (const details of await p.locator("main details").all())
        await details.evaluate((n) => (n.open = true));
      const text = await p.locator("main").innerText();
      reports.push({ language, route, text });
      assert.ok(
        !forbidden.test(text),
        language + " " + route + " " + text.match(forbidden),
      );
    }
    await p.locator(".brandButton").click();
    await p.locator(".sideMenu .aboutToggle").click();
    assert.ok(!forbidden.test(await p.locator(".sideMenu").innerText()));
    const sampleStyle = (el) =>
      el.evaluate((n) => {
        const s = getComputedStyle(n);
        return [
          s.backgroundColor,
          s.boxShadow,
          s.color,
          s.borderColor,
          s.textDecoration,
          s.transform,
        ];
      });
    for (const el of await p
      .locator(".sideMenu .drawerLink,.sideMenu button")
      .all()) {
      await p.mouse.move(389, 800);
      const before = await sampleStyle(el);
      await el.hover();
      assert.deepEqual(await sampleStyle(el), before);
    }
    await p
      .locator(".sideMenu")
      .screenshot({ path: `../output/clean-${language}-menu.png` });
    await p.keyboard.press("Escape");
    await visit(p, "/applications");
    for (const el of await p
      .locator(".applicationsPage a:visible,.applicationsPage button:visible")
      .all()) {
      await el.scrollIntoViewIfNeeded();
      await p.mouse.move(389, 1);
      const before = await sampleStyle(el);
      await el.hover();
      assert.deepEqual(await sampleStyle(el), before);
    }
    await visit(p, "/jobs");
    await p.locator(".homepageImage img").evaluate((i) => i.decode());
    await p.screenshot({ path: `../output/clean-${language}-home.png` });
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      language,
      "38 routes incl all job disclosures, about, menu and application hovers passed",
    );
  }
  for (const mode of ["normal", "reduce", "fallback"]) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
    });
    const errors = await setup(p, "zh", mode === "fallback");
    await p.goto("http://127.0.0.1:3100/#/jobs");
    await p.locator(".jobCard").first().waitFor();
    await settle(p);
    const photo = p.locator(".homepageImage img");
    await photo.evaluate((i) => i.decode());
    const bounds = await photo.evaluate((n) => {
      const r = n.getBoundingClientRect();
      return {
        x: r.x + scrollX,
        y: r.y + scrollY,
        width: r.width,
        height: r.height,
      };
    });
    const chips = p.locator(".jobListSection .filterChip");
    for (let i = 1; i < 6; i++) {
      await expectTransition(p, () => chips.nth(i).click(), mode === "normal");
      await expect(chips.nth(i)).toHaveAttribute("aria-pressed", "true");
      assert.ok(await p.locator(".jobCard").count());
      assert.deepEqual(
        await photo.evaluate((n) => {
          const r = n.getBoundingClientRect();
          return {
            x: r.x + scrollX,
            y: r.y + scrollY,
            width: r.width,
            height: r.height,
          };
        }),
        bounds,
      );
    }
    await p.evaluate(() => {
      const chips = document.querySelectorAll(".jobListSection .filterChip");
      chips[2].click();
      chips[0].click();
    });
    await p.waitForTimeout(50);
    await settle(p);
    await expect(chips.first()).toHaveAttribute("aria-pressed", "true");
    assert.equal(await p.locator(".jobCard").count(), 20);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(mode, "category transitions and rapid return passed");
  }
  writeFileSync(
    "../output/clean-copy-audit.json",
    JSON.stringify(reports, null, 2),
  );
} finally {
  await b.close();
}
