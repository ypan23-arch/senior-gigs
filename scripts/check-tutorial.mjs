import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { seedState, settle } from "./motion-helpers.mjs";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const reports = [];
async function stable(page) {
  await settle(page);
  await page.waitForTimeout(350);
  await page.evaluate(async () => {
    let previous = scrollY,
      still = 0;
    for (let frame = 0; frame < 70 && still < 5; frame++) {
      await new Promise((resolve) => setTimeout(resolve, 30));
      still = Math.abs(scrollY - previous) < 0.1 ? still + 1 : 0;
      previous = scrollY;
    }
  });
  await expect(page.locator(".coachPanel")).toBeVisible();
}
async function audit(page, label) {
  await stable(page);
  const value = await page.evaluate(() => {
    const p = document.querySelector(".coachPanel"),
      h = document.querySelector(".coachHighlight");
    const r = p.getBoundingClientRect(),
      a = h.getBoundingClientRect();
    const controls = [...p.querySelectorAll("button")].map((e) => {
      const b = e.getBoundingClientRect();
      return { text: e.textContent, x: b.x, y: b.y, w: b.width, h: b.height };
    });
    const overlap =
      Math.max(0, Math.min(r.right, a.right) - Math.max(r.left, a.left)) *
      Math.max(0, Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top));
    const actual = document.elementFromPoint(
      a.x + a.width / 2,
      a.y + a.height / 2,
    );
    return {
      width: r.width,
      height: r.height,
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
      viewport: innerWidth,
      viewportHeight: innerHeight,
      overlap,
      controls,
      overflow: p.scrollWidth > p.clientWidth + 1,
      blocked: !!actual?.closest(".coachPanel"),
      modal: !!document.querySelector("dialog[open]"),
      lock: document.body.style.overflow,
      step: document.querySelector(".coachLayer").dataset.step,
    };
  });
  assert.equal(value.modal, false, label + " modal");
  assert.notEqual(value.lock, "hidden");
  assert.ok(
    value.width <= 321 && value.height < value.viewportHeight * 0.7,
    label + JSON.stringify(value),
  );
  assert.ok(
    value.left >= 10 &&
      value.right <= value.viewport + 1 &&
      value.top >= 0 &&
      value.bottom <= value.viewportHeight,
    label + JSON.stringify(value),
  );
  assert.equal(value.overflow, false, label + " overflow");
  assert.equal(value.blocked, false, label + " target blocked");
  assert.equal(
    value.overlap,
    0,
    label + " target overlap " + JSON.stringify(value),
  );
  for (const c of value.controls)
    assert.ok(c.w >= 49.5 && c.h >= 49.5, label + JSON.stringify(c));
  for (let i = 0; i < value.controls.length; i++)
    for (let j = i + 1; j < value.controls.length; j++) {
      const a = value.controls[i],
        b = value.controls[j];
      const dx = Math.max(a.x - b.x - b.w, b.x - a.x - a.w, 0),
        dy = Math.max(a.y - b.y - b.h, b.y - a.y - a.h, 0);
      assert.ok(Math.hypot(dx, dy) >= 9.5, label + " controls gap");
    }
  reports.push({ label, ...value });
  console.log('Checked', label);
}
async function next(page) {
  await page.locator(".coachActions .primary").click();
  await stable(page);
}
async function replay(page) {
  await page.locator(".brandButton").click();
  await page.locator(".tutorialMenuLink").click();
  await stable(page);
}
async function clickTarget(page) {
  const r = await page.locator(".coachHighlight").boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}
try {
  for (const language of ["zh", "en"])
    for (const mode of ["native", "reduce", "fallback"]) {
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(
        ({ language, mode, seed }) => {
          if (!localStorage.getItem("senior-gigs.demo.v1"))
            localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
          if (!localStorage.getItem("senior-gigs.language"))
            localStorage.setItem("senior-gigs.language", language);
          if (mode === "fallback") document.startViewTransition = undefined;
          window.spoken = 0;
          speechSynthesis.speak = () => {
            window.spoken++;
          };
        },
        { language, mode, seed: seedState() },
      );
      await p.goto("http://127.0.0.1:3100/#/jobs");
      await audit(p, `${language}-${mode}-categories`);
      const before = await p.evaluate(() =>
        localStorage.getItem("senior-gigs.demo.v1"),
      );
      if (mode === "native")
        await p.screenshot({
          path: `../output/coach-${language}-categories.png`,
        });
      assert.equal(await p.evaluate(() => window.spoken), 0);
      // Click the real highlighted category; list filtering and coach advancement both happen.
      await clickTarget(p);
      await stable(p);
      await expect(p.locator(".coachLayer")).toHaveAttribute(
        "data-step",
        "listen",
      );
      assert.ok((await p.locator(".jobGrid .jobCard").count()) < 20);
      await audit(p, `${language}-${mode}-listen`);
      if (mode === "native")
        await p.screenshot({ path: `../output/coach-${language}-listen.png` });
      await clickTarget(p);
      await stable(p);
      assert.ok((await p.evaluate(() => window.spoken)) > 0);
      await expect(p.locator(".coachLayer")).toHaveAttribute(
        "data-step",
        "details",
      );
      await audit(p, `${language}-${mode}-details`);
      await clickTarget(p);
      await stable(p);
      await expect(p.locator(".conciseJobDetail")).toBeVisible();
      await expect(p.locator(".coachLayer")).toHaveAttribute(
        "data-step",
        "preferences",
      );
      await audit(p, `${language}-${mode}-preferences-nav`);
      if (mode === "native")
        await p.screenshot({
          path: `../output/coach-${language}-preferences-nav.png`,
        });
      await clickTarget(p);
      await stable(p);
      await expect(p.locator(".preferencesPage")).toBeVisible();
      await audit(p, `${language}-${mode}-preferences-form`);
      // Real form remains editable, language switching does not clear it, and tutorial controls do not save it.
      await p.locator("#preferred-distance").selectOption("10");
      await p.locator(".siteHeader .languageToggle").click();
      await stable(p);
      await expect(p.locator("#preferred-distance")).toHaveValue("10");
      await p.locator(".siteHeader .languageToggle").click();
      await stable(p);
      await next(p);
      await expect(p.locator("#preferred-distance")).toHaveValue("10");
      assert.equal(
        await p.evaluate(() => localStorage.getItem("senior-gigs.demo.v1")),
        before,
      );
      await audit(p, `${language}-${mode}-applications-nav`);
      await clickTarget(p);
      await stable(p);
      await expect(p.locator(".applicationsPage")).toBeVisible();
      await audit(p, `${language}-${mode}-applications`);
      if (language === "en")
        assert.doesNotMatch(
          await p.locator(".coachPanel").innerText(),
          /[\u3400-\u9fff]/u,
        );
      if (mode === "native")
        await p.screenshot({
          path: `../output/coach-${language}-applications.png`,
        });
      await p.locator(".coachActions .primary").click();
      await expect(p.locator(".coachPanel")).toHaveCount(0);
      await p.reload();
      await p.locator("main h1").waitFor();
      await expect(p.locator(".coachPanel")).toHaveCount(0);
      await replay(p);
      await p.locator(".brandButton").click();
      await expect(p.locator(".coachLayer")).toHaveAttribute(
        "data-paused",
        "true",
      );
      await p.locator(".menuClose").click();
      await stable(p);
      await p.keyboard.press("Escape");
      await expect(p.locator(".coachPanel")).toHaveCount(0);
      await replay(p);
      await p.locator(".coachSkip").click();
      await expect(p.locator(".coachPanel")).toHaveCount(0);
      await p.reload();
      await p.locator("main h1").waitFor();
      await expect(p.locator(".coachPanel")).toHaveCount(0);
      assert.deepEqual(errors, []);
      await p.close();
    }
  for (const language of ["zh", "en"])
    for (const width of [320, 390, 1280])
      for (const large of [false, true]) {
        const p = await browser.newPage({
          viewport: { width, height: width === 320 ? 568 : 900 },
          reducedMotion: "reduce",
        });
        await p.addInitScript(
          ({ language, large, seed }) => {
            localStorage.setItem("senior-gigs.language", language);
            localStorage.setItem("senior-gigs.large-text", String(large));
            localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
          },
          { language, large, seed: seedState() },
        );
        await p.goto("http://127.0.0.1:3100/#/jobs");
        for (let n = 0; n < 5; n++) {
          await audit(p, `layout-${language}-${width}-${large}-${n}`);
          if (width === 320 && large)
            await p.screenshot({
              path: `../output/coach-${language}-small-${n}.png`,
            });
          if (n < 4) await next(p);
        }
        await p.close();
      }
  const guest = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await guest.goto("http://127.0.0.1:3100/");
  await audit(guest, "guest-invitation");
  await clickTarget(guest);
  await stable(guest);
  assert.match(guest.url(), /invitation/);
  assert.equal(
    await guest.evaluate(
      () =>
        JSON.parse(localStorage.getItem("senior-gigs.demo.v1") ?? "{}").user ??
        null,
    ),
    null,
  );
  await guest.locator(".coachSkip").click();
  await expect(guest.locator(".coachPanel")).toHaveCount(0);
  await guest.close();
  const framed = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await framed.addInitScript(
    (seed) => localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed)),
    seedState(),
  );
  await framed.goto("http://127.0.0.1:3100/app-preview.html");
  const frame = await (
    await framed.locator("iframe").elementHandle()
  ).contentFrame();
  await audit(frame, "phone-preview");
  await framed.screenshot({ path: "../output/coach-phone-preview.png" });
  await framed.close();
  await writeFile(
    "../output/coach-audit.json",
    JSON.stringify(reports, null, 2),
  );
  console.log(
    `PASS: contextual real controls, no modal/scroll lock, filtering/speech/navigation, editable form, language/menu/replay/persistence, ${reports.length} geometry checks.`,
  );
} finally {
  await browser.close();
}
