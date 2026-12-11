import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { setup, visit, settle } from "./motion-helpers.mjs";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = [];
try {
  for (const language of ["zh", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(12000);
    const errors = await setup(page, language);
    await page.addInitScript(() => {
      window.spoken = 0;
      speechSynthesis.speak = (u) => {
        window.spoken++;
        queueMicrotask(() => u.onstart?.({}));
      };
    });
    await page.goto("http://127.0.0.1:3100/#/jobs");
    await page.locator(".jobCard").first().waitFor();
    await settle(page);
    const search = page.locator(".homeSearch .icon-search");
    await expect(search).toBeVisible();
    assert.equal(
      await search
        .locator(".s833Filled")
        .evaluate((e) => getComputedStyle(e).display),
      "none",
    );
    const hollow = await search
      .locator(".s833Line path")
      .first()
      .evaluate((e) => getComputedStyle(e).fill);
    assert.equal(hollow, "none");
    for (const name of ["bag", "applications", "preferences", "invite"])
      await expect(
        page.locator(`.mobileNav .icon-${name}.s833Icon`),
      ).toHaveCount(1);
    assert.equal(
      await page
        .locator(".mobileNav a[aria-current] .s833Filled")
        .evaluate((e) => getComputedStyle(e).display),
      "inline",
    );
    assert.equal(
      await page
        .locator(".mobileNav .icon-preferences .s833Filled")
        .evaluate((e) => getComputedStyle(e).display),
      "none",
    );
    for (const name of ["leaf", "scissors", "plate", "broom", "box"])
      assert.ok(
        (await page.locator(`.jobIcon .icon-${name}.s833Icon`).count()) > 0,
      );
    const first = page.locator(".jobCard").first();
    await expect(first.locator(".jobCardHeader .speechToggle")).toBeVisible();
    await expect(first.locator(".cardFooter .speechToggle")).toHaveCount(0);
    const cardBox = await first.boundingBox(),
      ctaBox = await first.locator(".cardFooter a").boundingBox();
    assert.ok(ctaBox.width > cardBox.width * 0.85);
    const before = page.url();
    await first.locator(".speechToggle").click();
    await expect
      .poll(() => page.evaluate(() => window.spoken))
      .toBeGreaterThan(0);
    assert.equal(page.url(), before);
    await first.locator(".speechToggle").click();
    await expect(first.locator(".speechToggle")).toHaveAttribute(
      "aria-label",
      /继续播报|Resume/,
    );
    for (const width of [320, 390, 768])
      for (const large of [false, true]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(
          (v) => document.documentElement.classList.toggle("largeText", v),
          large,
        );
        const metrics = await page.locator(".jobCard").evaluateAll((cards) =>
          cards.map((c) => {
            const h = c
                .querySelector(".jobHeadingLink")
                .getBoundingClientRect(),
              s = c.querySelector(".speechToggle").getBoundingClientRect(),
              a = c.querySelector(".cardFooter a").getBoundingClientRect();
            return {
              gap: s.left - h.right,
              sw: s.width,
              sh: s.height,
              cta: a.width,
              overflow: c.scrollWidth > c.clientWidth + 1,
            };
          }),
        );
        for (const m of metrics) {
          assert.ok(m.gap >= 9.5 && m.sw >= 50 && m.sh >= 50);
          assert.equal(m.overflow, false);
        }
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
          false,
        );
        report.push({ language, width, large, metrics });
      }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() =>
      document.documentElement.classList.remove("largeText"),
    );
    await page.locator(".jobListSection .filterChip").nth(3).click();
    await settle(page);
    await page
      .locator(".jobCard")
      .first()
      .screenshot({ path: `../output/cards-${language}-job.png` });
    await visit(page, "/applications");
    const booking = page.locator(".bookingCard").first();
    await expect(booking.locator(".bookingStatus")).toHaveCount(0);
    assert.doesNotMatch(
      await booking.locator(".bookingDate").innerText(),
      /20\d{2}/,
    );
    await expect(booking.locator(".bookingTime")).toBeVisible();
    await booking.screenshot({
      path: `../output/cards-${language}-accepted.png`,
    });
    const pending = page.locator(".applicationCard").first();
    await expect(pending.locator(".applicationPay")).toBeVisible();
    await expect(pending.locator(".applicationSchedule strong")).toHaveCount(2);
    await expect(pending.locator(".applicationLocation")).toBeVisible();
    await expect(
      pending.locator(
        '.hint,.applicationActions > .secondary',
      ),
    ).toHaveCount(0);
    await expect(pending.locator('.applicationProgress')).toHaveAttribute('href', /\/success\?from=applications$/);
    await pending.locator('.applicationProgress').click();
    await settle(page);
    await expect(page.locator('.mobileNav a[href="#/applications"]')).toHaveAttribute('aria-current', 'page');
    await visit(page, '/applications');
    await pending.screenshot({
      path: `../output/cards-${language}-pending.png`,
    });
    await pending.locator(".withdrawTrigger").click();
    await expect(page.locator(".actionDialog[open]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".actionDialog[open]")).toHaveCount(0);
    await booking.locator(".bookingBody > a").click();
    await settle(page);
    await expect(page.locator(".conciseJobDetail")).toBeVisible();
    await expect(
      page.locator('.mobileNav a[href="#/applications"]'),
    ).toHaveAttribute("aria-current", "page");
    await visit(page, "/invite");
    await page.locator(".inviteQR").waitFor();
    const avatar = await page.locator(".invitationPhoto").boundingBox(),
      name = await page.locator(".invitationHeading h2").boundingBox();
    assert.ok(avatar.x + avatar.width < name.x);
    assert.equal(
      await page
        .locator(".invitationPhoto")
        .evaluate((e) => getComputedStyle(e).borderRadius),
      "50%",
    );
    await expect(page.locator(".qrCard a[download]")).toHaveAttribute(
      "href",
      /^data:image\/png/,
    );
    await page
      .locator(".qrCard")
      .screenshot({ path: `../output/cards-${language}-invite.png` });
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Checked card/icons", language);
  }
  await writeFile(
    "../output/cards-icons-audit.json",
    JSON.stringify(report, null, 2),
  );
  console.log(
    "PASS: S833 outlines/selected fills, ten requested icons, card geometry/voice/actions, booking origin, QR, both languages.",
  );
} finally {
  await browser.close();
}

