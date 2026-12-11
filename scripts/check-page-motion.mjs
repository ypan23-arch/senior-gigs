import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { setup, settle, visit, expectTransition } from "./motion-helpers.mjs";
import { translate } from "../src/ui/translations.ts";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"])
    for (const mode of ["normal", "reduce", "fallback"]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
      });
      const errors = await setup(page, language, mode === "fallback");
      const animated = mode === "normal";
      const t = (k) => translate(k, language);
      await page.goto("http://127.0.0.1:3100/#/jobs");
      await page.locator(".jobCard").first().waitFor();
      await settle(page);
      await page.evaluate(() => {
        window.header = document.querySelector(".siteHeader");
        window.nav = document.querySelector(".mobileNav");
      });
      const paths = [
        "/preferences",
        "/applications",
        "/invite",
        "/profile",
        "/profile/setup",
        "/employers",
        "/become-employer",
        "/employer/new",
        "/community",
        "/community/members",
        "/jobs/beans",
        "/jobs/shop/confirm",
        "/jobs/threads/success",
        "/demo",
        "/",
        "/invitation/friend-demo",
        "/register/friend-demo",
        "/jobs",
      ];
      for (const path of paths) {
        await expectTransition(page, () => visit(page, path), animated);
        assert.equal(
          await page
            .locator("main")
            .evaluate((n) => getComputedStyle(n).opacity),
          "1",
        );
        assert.equal(
          await page
            .locator("main")
            .evaluate((n) => getComputedStyle(n).transform),
          "none",
        );
      }
      const card = page.locator(".jobHeadingLink").nth(8);
      await card.scrollIntoViewIfNeeded();
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
      const listY = await page.evaluate(() => scrollY);
      await expectTransition(page, () => card.click(), animated);
      await expectTransition(page, () => visit(page, "/jobs"), animated);
      assert.ok(Math.abs((await page.evaluate(() => scrollY)) - listY) < 2);
      await expect(card).toBeFocused();
      await visit(page, "/preferences");
      await page.locator("#preferred-distance").selectOption("5");
      await page
        .locator(".preferencesPage form > label.checkRow input")
        .check();
      const count = await page.evaluate(() => window.transitions.length);
      await page
        .locator(".preferencesPage form > label.checkRow input")
        .uncheck();
      assert.equal(await page.evaluate(() => window.transitions.length), count);
      await expectTransition(
        page,
        () => page.locator("form .primary").click(),
        animated,
      );
      await page.locator("#recognizesEnglishLetters").waitFor();
      await expectTransition(
        page,
        () => page.locator("form .secondary").click(),
        animated,
      );
      await expect(page.locator("#preferred-distance")).toHaveValue("5");
      await visit(page, "/employer/motion-draft");
      await expectTransition(
        page,
        () => page.locator("form .primary").click(),
        animated,
      );
      await page.locator("select[aria-label]").first().waitFor();
      await expectTransition(
        page,
        () => page.locator("form .primary").click(),
        animated,
      );
      await page.locator(".jobCard").waitFor();
      await visit(page, "/community");
      await page.locator("input[name=memberName]").fill("王阿姨");
      await expectTransition(
        page,
        () =>
          page
            .getByRole("button", { name: t("生成邀请二维码"), exact: true })
            .click(),
        animated,
      );
      await page.locator(".communityCode img").waitFor();
      await visit(page, "/community/members");
      await expectTransition(
        page,
        () =>
          page
            .getByRole("button", { name: t("查看用户"), exact: true })
            .click(),
        animated,
      );
      await page.locator(".communityEditor").waitFor();
      await expectTransition(
        page,
        () =>
          page
            .getByRole("button", { name: t("返回用户名单"), exact: false })
            .click(),
        animated,
      );
      // Rapid requests must settle on the final route without losing language changes.
      await page.evaluate(async () => {
        for (const path of [
          "/invite",
          "/applications",
          "/jobs",
          "/preferences",
        ]) {
          location.hash = path;
          await new Promise((r) => setTimeout(r, 20));
        }
        document.querySelector(".languageToggle").click();
      });
      await page.locator("#preferred-distance").waitFor();
      await settle(page);
      await page.evaluate(async () => {
        window.delayUpdates = 100;
        location.hash = "/invite";
        await new Promise((r) => setTimeout(r, 10));
        location.hash = "/preferences";
        await new Promise((r) => setTimeout(r, 20));
      });
      await settle(page);
      await expect(page.locator("#preferred-distance")).toBeVisible();
      assert.equal(await page.evaluate(() => location.hash), "#/preferences");
      await page.evaluate(() => {
        window.delayUpdates = 0;
      });
      assert.ok(
        await page.evaluate(
          () =>
            window.header === document.querySelector(".siteHeader") &&
            window.nav === document.querySelector(".mobileNav"),
        ),
      );
      assert.equal(
        await page.locator("html").getAttribute("lang"),
        language === "zh" ? "en" : "zh-CN",
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      assert.deepEqual(errors, []);
      console.log(
        language,
        mode,
        `${paths.length} routes, preferences/employer/community steps, rapid switches and draft retention passed`,
      );
      await page.close();
    }
} finally {
  await browser.close();
}
