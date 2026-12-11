import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { seedState, visit, settle } from "./motion-helpers.mjs";

const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"])
    for (const motion of ["no-preference", "reduce"]) {
      const p = await b.newPage({
        viewport: { width: 390, height: 844 },
        reducedMotion: motion,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const seed = seedState();
      seed.user.name = "苏阿姨{演示)";
      await p.addInitScript(
        ({ seed, language }) => {
          localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
          localStorage.setItem("senior-gigs.language", language);
        },
        { seed, language },
      );
      await p.goto("http://127.0.0.1:3100/#/jobs");
      await p.locator(".jobCard").first().waitFor();
      await p.locator(".homepageImage img").evaluate((i) => i.decode());
      await settle(p);
      if (motion === "reduce")
        await p.screenshot({
          path: `../output/menu-finish-${language}-home.png`,
        });
      await p.locator(".jobListEnd").scrollIntoViewIfNeeded();
      const last = await p.locator(".jobCard").last().boundingBox();
      const end = await p.locator(".jobListEnd").boundingBox();
      assert.ok(end.y > last.y + last.height);
      await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const line = await p.locator(".jobListEnd").boundingBox();
      const nav = await p.locator(".mobileNav").boundingBox();
      assert.ok(line.y >= 0 && line.y < nav.y);
      if (motion === "reduce")
        await p.screenshot({
          path: `../output/menu-finish-${language}-end.png`,
        });
      await p.locator(".brandButton").click();
      await p.locator(".sideMenu[open]").waitFor();
      const close = p.locator(".menuClose");
      const glass = await close.evaluate((n) => ({
        background: getComputedStyle(n).backgroundColor,
        blur: getComputedStyle(n).backdropFilter,
      }));
      assert.match(glass.blur, /blur\(18px\)/);
      assert.match(glass.background, /0\.48/);
      const employer = p.locator('.sideMenu a[href="#/become-employer"]');
      await expect(employer).toHaveText(
        language === "zh" ? "我是雇主" : "For employers",
      );
      assert.equal(
        await employer.evaluate((n) => getComputedStyle(n).backgroundColor),
        "rgba(0, 0, 0, 0)",
      );
      const toggle = p.locator(".aboutToggle"),
        panel = p.locator(".aboutReveal");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      assert.equal((await panel.boundingBox()).height, 0);
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      if (motion === "no-preference") {
        assert.ok(await panel.evaluate((n) => n.getAnimations().length > 0));
        await p.waitForTimeout(85);
        const mid = await panel.evaluate((n) => ({
          opacity: Number(getComputedStyle(n).opacity),
          height: n.getBoundingClientRect().height,
        }));
        assert.ok(
          mid.opacity > 0 && mid.opacity < 1 && mid.height > 0,
          JSON.stringify(mid),
        );
      }
      await p.waitForFunction(
        () =>
          getComputedStyle(document.querySelector(".aboutReveal")).opacity ===
          "1",
      );
      assert.equal(await panel.evaluate((n) => n.inert), false);
      if (motion === "reduce")
        await p
          .locator(".sideMenu")
          .screenshot({ path: `../output/menu-finish-${language}-menu.png` });
      await toggle.press("Enter");
      await p.waitForFunction(
        () =>
          document.querySelector(".aboutReveal").getBoundingClientRect()
            .height < 1,
      );
      assert.equal(await panel.evaluate((n) => n.inert), true);
      await p.evaluate(() => {
        const t = document.querySelector(".aboutToggle");
        t.click();
        t.click();
        t.click();
      });
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await close.click();
      await p.locator(".sideMenu[open]").waitFor({ state: "hidden" });
      await visit(p, "/invite");
      await expect(p.locator(".invitationHeading h2")).toContainText("苏阿姨");
      assert.ok(!(await p.locator("main").innerText()).includes("演示"));
      await visit(p, "/profile");
      await expect(p.locator("input[autocomplete=nickname]")).toHaveValue(
        "苏阿姨",
      );
      assert.equal(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).user.name,
        ),
        "苏阿姨{演示)",
      );
      await visit(
        p,
        "/invitation/" + encodeURIComponent("demo-friend-苏阿姨{演示)"),
      );
      assert.ok(!(await p.locator("main").innerText()).includes("演示"));
      assert.deepEqual(errors, []);
      await p.close();
      console.log(
        language,
        motion,
        "glass close, neutral employer, about animation, list ending and legacy name passed",
      );
    }
} finally {
  await b.close();
}
