import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { setup, settle, visit, expectTransition } from "./motion-helpers.mjs";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({
      viewport: { width: 1000, height: 1000 },
      reducedMotion,
    });
    const errors = await setup(page);
    await page.route("**/home-friends.webp", async (route) => {
      await new Promise((r) => setTimeout(r, 400));
      await route.continue();
    });
    await page.goto("http://127.0.0.1:3100/app-preview.html");
    const f = page.frames().find((f) => f !== page.mainFrame());
    const photo = f.locator(".homepageImage img");
    await photo.waitFor();
    const reserved = await photo.boundingBox();
    await photo.evaluate((i) => i.decode());
    await f.evaluate(() => document.fonts.ready);
    await settle(f);
    assert.deepEqual(await photo.boundingBox(), reserved);
    await f.evaluate(
      () =>
        (window.originalPhoto = document.querySelector(".homepageImage img")),
    );
    for (let i = 0; i < 2; i++) {
      const rect = await photo.boundingBox();
      const clip = {
        x: Math.round(rect.x + rect.width - 90),
        y: Math.round(rect.y + rect.height / 2),
        width: 60,
        height: 70,
      };
      const beforeShot = await page.screenshot({
        clip,
        path: "../output/photo-before.png",
      });
      const before = await sharp(beforeShot).raw().toBuffer();
      if (reducedMotion === "no-preference")
        await f.evaluate(() => (window.pauseTransitions = true));
      await f.locator(".languageToggle").click();
      if (reducedMotion === "no-preference") {
        await f.waitForFunction(() => window.transitions.at(-1)?.ready);
        assert.ok(
          await f.evaluate(() =>
            document
              .getAnimations()
              .some(
                (a) =>
                  a.animationName === "viewCrossfade" &&
                  a.playState === "paused",
              ),
          ),
        );
        await page
          .locator("iframe")
          .screenshot({ path: "../output/motion-crossfade-mid.png" });
        const mid = await sharp(
          await page.screenshot({ clip, path: "../output/photo-mid.png" }),
        )
          .raw()
          .toBuffer();
        let changed = 0;
        for (let j = 0; j < before.length; j++)
          if (Math.abs(before[j] - mid[j]) > 3) changed++;
        assert.ok(
          changed / before.length < 0.01,
          `photo changed ${((changed / before.length) * 100).toFixed(2)}%`,
        );
        if (i === 0)
          await page
            .locator("iframe")
            .screenshot({ path: "../output/motion-crossfade-mid.png" });
        await f.evaluate(() => {
          window.pauseTransitions = false;
          document
            .getAnimations()
            .filter((a) => a.animationName === "viewCrossfade")
            .forEach((a) => a.finish());
        });
      }
      await settle(f);
      assert.deepEqual(await photo.boundingBox(), reserved);
      assert.ok(
        await f.evaluate(
          () =>
            window.originalPhoto ===
            document.querySelector(".homepageImage img"),
        ),
      );
      assert.equal(
        await f.locator("main").evaluate((n) => getComputedStyle(n).opacity),
        "1",
      );
      if (i === 0)
        await page
          .locator("iframe")
          .screenshot({ path: "../output/motion-crossfade-end.png" });
    }
    await visit(f, "/preferences");
    await f.locator("#preferred-distance").selectOption("5");
    await f.locator(".preferencesPage form > label.checkRow input").uncheck();
    await expectTransition(
      f,
      () => f.locator(".languageToggle").click(),
      reducedMotion === "no-preference",
    );
    await expect(f.locator("#preferred-distance")).toHaveValue("5");
    await expect(
      f.locator(".preferencesPage form > label.checkRow input"),
    ).not.toBeChecked();
    for (let i = 0; i < 2; i++) {
      await visit(f, "/jobs");
      await photo.evaluate((i) => i.decode());
      assert.deepEqual(await photo.boundingBox(), reserved);
      await visit(f, "/invite");
    }
    assert.deepEqual(errors, []);
    console.log(
      reducedMotion,
      "actual preview: cold image, language snapshot/pixel stability, photo reuse, form preservation, repeated returns passed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
