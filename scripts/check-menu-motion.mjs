import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import { defaultPreferences } from "../src/data/mock.ts";

const repo = createRepository({ read: () => null, write: () => {}, clear: () => {} });
repo.register("friend-demo", "QA", true);
const seed = repo.savePreferences(defaultPreferences);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.addInitScript(({ seed, language }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
        localStorage.setItem("senior-gigs.language", language);
      }, { seed, language });
      await page.goto("http://127.0.0.1:3100/#/jobs");
      await page.locator(".jobCard").first().waitFor();
      const menu = page.locator(".sideMenu");
      const open = async () => {
        await page.locator(".brandButton").click();
        await expect(menu).toHaveAttribute("open", "");
        await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
      };
      const closed = async () => {
        await expect(menu).not.toHaveAttribute("open");
        await expect(page.locator(".brandButton")).toHaveAttribute("aria-expanded", "false");
        await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      };
      await open();
      if (reducedMotion !== "reduce") {
        // Closing partway through opening should start at the current opacity.
        const opacity = await menu.evaluate(n => {
          const animation = n.getAnimations().find(a => a.animationName === "menuSoftIn");
          animation.pause();
          animation.currentTime = 70;
          return Number(getComputedStyle(n).opacity);
        });
        await menu.locator(".drawerHeading button").evaluate(n => n.click());
        await expect(menu).toHaveAttribute("data-phase", "closing");
        const start = await menu.evaluate(n => Number(n.style.getPropertyValue("--menu-exit-opacity")));
        assert.ok(Math.abs(start - opacity) < 0.01);
      } else await menu.locator(".drawerHeading button").click();
      await closed();
      await expect(page.locator(".brandButton")).toBeFocused();
      await open();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await closed();
      await open();
      await page.mouse.click(385, 300);
      await closed();
      await open();
      await menu.locator('a[href="#/profile"]').click();
      await closed();
      await page.waitForURL("**/#/profile");
      await expect(page.locator("main h1")).toBeFocused();
      await open();
      await menu.locator(".drawerHeading button").evaluate(n => n.click());
      // A cancelled animation still closes and releases the scroll lock.
      await menu.evaluate(n => n.getAnimations().forEach(animation => animation.cancel()));
      await closed();
      await open();
      if (reducedMotion !== "reduce") {
        await menu.evaluate(n => Promise.all(n.getAnimations().map(a => a.finished)));
        await page.screenshot({ path: `../output/soft-menu-${language}.png` });
      }
      await page.keyboard.press("Escape");
      await closed();
      assert.deepEqual(errors, []);
      console.log(language, reducedMotion, "menu entry/exit, interruption, Escape, backdrop, navigation and focus passed");
      await page.close();
    }
  }
} finally { await browser.close(); }
