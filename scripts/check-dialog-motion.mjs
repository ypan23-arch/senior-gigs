import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { setup, visit, expectTransition } from "./motion-helpers.mjs";
import { translate } from "../src/ui/translations.ts";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"])
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        reducedMotion,
      });
      const errors = await setup(page, language);
      const t = (k) => translate(k, language);
      const animated = reducedMotion === "no-preference";
      await page.goto("http://127.0.0.1:3100/#/jobs");
      await page.locator(".jobCard").first().waitFor();
      const opened = async (trigger) => {
        await trigger.click();
        const d = page.locator("dialog[open]");
        await expect(d).toHaveAttribute("data-phase", "open");
        await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
        return d;
      };
      const closed = async (trigger) => {
        await expect(page.locator("dialog[open]")).toHaveCount(0);
        await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
        if (trigger) await expect(trigger).toBeFocused();
      };
      for (const type of ["route", "question", "accepted", "withdraw"]) {
        await visit(
          page,
          type === "route"
            ? "/jobs"
            : type === "question"
              ? "/jobs/shop"
              : "/applications",
        );
        const trigger =
          type === "route"
            ? page.locator(".arrivalActions button").first()
            : type === "withdraw"
              ? page.locator(".withdrawTrigger").first()
              : page
                  .getByRole("button", {
                    name: t(
                      type === "accepted" ? "有事想商量" : "问问工作情况",
                    ),
                    exact: true,
                  })
                  .first();
        const d = await opened(trigger);
        if (animated) {
          const opacity = await d.evaluate((n) => {
            const a = n
              .getAnimations()
              .find((a) => a.animationName === "dialogSoftIn");
            a.pause();
            a.currentTime = 80;
            return Number(getComputedStyle(n).opacity);
          });
          await d.locator(".drawerHeading button").evaluate((n) => n.click());
          await expect(d).toHaveAttribute("data-phase", "closing");
          assert.ok(
            Math.abs(
              (await d.evaluate((n) =>
                Number(n.style.getPropertyValue("--menu-exit-opacity")),
              )) - opacity,
            ) < 0.01,
          );
        } else await d.locator(".drawerHeading button").click();
        await closed(trigger);
        await opened(trigger);
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
        await closed(trigger);
        await opened(trigger);
        await page.mouse.click(2, 2);
        await closed(trigger);
        // Defensive cleanup also covers browser-native closure.
        await opened(trigger);
        await page.locator("dialog[open]").evaluate((n) => n.close());
        await closed(trigger);
        await opened(trigger);
        await page.keyboard.press("Escape");
        await closed(trigger);
        console.log(
          language,
          reducedMotion,
          type,
          "entry/exit, interruption, repeated Escape, backdrop, native close and focus passed",
        );
      }
      await visit(page, "/jobs");
      await opened(page.locator(".arrivalActions button").first());
      const modes = page.locator("dialog[open] .routeModes button");
      assert.ok((await modes.count()) > 1);
      await expectTransition(page, () => modes.nth(1).click(), animated);
      await page.keyboard.press("Escape");
      await closed();
      await visit(page, "/jobs/shop");
      await opened(
        page.getByRole("button", { name: t("问问工作情况"), exact: true }),
      );
      await page.locator("dialog[open] textarea").fill("请问在哪里集合？");
      await expectTransition(
        page,
        () =>
          page
            .getByRole("button", { name: t("保存问题"), exact: true })
            .click(),
        animated,
      );
      await page.locator(".questionSaved").waitFor();
      await expectTransition(
        page,
        () =>
          page
            .getByRole("button", { name: t("修改问题"), exact: true })
            .click(),
        animated,
      );
      await expect(page.locator("dialog[open] textarea")).toHaveValue(
        "请问在哪里集合？",
      );
      await page.keyboard.press("Escape");
      await closed();
      await visit(page, "/applications");
      await opened(page.locator(".withdrawTrigger").first());
      await page
        .getByRole("button", { name: t("确认撤回"), exact: true })
        .click();
      await closed();
      await expect(
        page.getByRole("link", { name: t("重新报名"), exact: true }),
      ).toBeVisible();
      assert.deepEqual(errors, []);
      console.log(
        language,
        reducedMotion,
        "route mode, question steps and withdrawal completion passed",
      );
      await page.close();
    }
} finally {
  await browser.close();
}
