import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { setup, visit, settle } from "./motion-helpers.mjs";
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = await setup(p, language);
    await p.goto("http://127.0.0.1:3100/#/jobs");
    await p.locator(".jobCard").first().waitFor();
    await p.locator(".homepageImage img").evaluate((i) => i.decode());
    await p.screenshot({ path: `../output/flat-${language}-home.png` });
    const family = await p
      .locator("body")
      .evaluate((n) => getComputedStyle(n).fontFamily);
    const families = await p
      .locator("h1,h2,button,input,select,.mobileNav a")
      .evaluateAll((ns) => ns.map((n) => getComputedStyle(n).fontFamily));
    assert.ok(
      families.every((f) => f === family),
      JSON.stringify({ family, families }),
    );
    if (language === "en")
      await expect(p.locator(".workLine")).toHaveText("Work");
    assert.ok(
      parseFloat(
        await p
          .locator(".homeHero h1")
          .evaluate((n) => getComputedStyle(n).letterSpacing),
      ) > 0,
    );
    assert.equal(
      await p
        .locator(".mobileNav")
        .evaluate((n) => getComputedStyle(n).borderTopWidth),
      "0px",
    );
    const card = p.locator(".jobHeadingLink").first();
    await card.hover();
    assert.equal(
      await card.evaluate((n) => getComputedStyle(n).boxShadow),
      "none",
    );
    const chip = p.locator(".jobListSection .filterChip");
    await chip.first().click();
    assert.equal(
      await chip.first().evaluate((n) => getComputedStyle(n).fontWeight),
      "700",
    );
    await chip.nth(1).click();
    assert.equal(
      await chip.nth(1).evaluate((n) => getComputedStyle(n).fontWeight),
      "700",
    );
    await visit(p, "/preferences");
    await p.locator("#preferred-distance").selectOption("5");
    await p.locator(".languageToggle").click();
    await settle(p);
    await expect(p.locator("#preferred-distance")).toHaveValue("5");
    await p.locator(".languageToggle").click();
    await settle(p);
    const heights = await p
      .locator(".days .choice,.periods .choice")
      .evaluateAll((ns) => ns.map((n) => n.getBoundingClientRect().height));
    assert.ok(
      heights.every((h) => h >= 50 && h <= 60),
      JSON.stringify(heights),
    );
    if (language === "en") {
      const lines = await p
        .locator(".periods .choice span")
        .evaluateAll((ns) => ns.map((n) => n.getBoundingClientRect().height));
      assert.ok(
        lines.every((h) => h < 30),
        JSON.stringify(lines),
      );
    }
    await p
      .locator(".days")
      .screenshot({ path: `../output/flat-${language}-days.png` });
    await p
      .locator(".periods")
      .screenshot({ path: `../output/flat-${language}-periods.png` });
    await visit(p, "/jobs");
    await visit(p, "/preferences");
    assert.notEqual(await p.locator("#preferred-distance").inputValue(), "5");
    await visit(p, "/profile");
    await expect(p.locator(".draftNotice")).toHaveCount(0);
    assert.ok(
      !(await p.locator("main").innerText()).includes(
        language === "zh"
          ? "资料仅保存在此浏览器"
          : "stored only in this browser",
      ),
    );
    await p.locator("input[autocomplete=nickname]").fill("Unsaved name");
    await visit(p, "/jobs");
    await visit(p, "/profile");
    await expect(p.locator("input[autocomplete=nickname]")).toHaveValue("QA");
    assert.equal(
      await p.evaluate(
        () =>
          Object.keys(localStorage).filter((k) =>
            k.startsWith("senior-gigs.draft.v1."),
          ).length,
      ),
      0,
    );
    await p.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("senior-gigs.demo.v1"));
      localStorage.setItem(
        "senior-gigs.draft.v1.profile." + state.user.id,
        JSON.stringify({
          base: JSON.stringify({
            name: state.user.name,
            profile: state.user.profile,
          }),
          value: { name: "Old draft", profile: state.user.profile },
        }),
      );
    });
    await p.reload();
    await expect(p.locator("input[autocomplete=nickname]")).toHaveValue("QA");
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      language,
      "fonts, title, nav edge, hover, selected weight, flat options, unsaved edits and old drafts passed",
    );
  }
} finally {
  await b.close();
}
