import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { createRepository } from "../src/services/repository.ts";
import { translate } from "../src/ui/translations.ts";
import { defaultPreferences } from "../src/data/mock.ts";

const browser = await chromium.launch({ channel: "msedge", headless: true });
const reports = [];
try {
  for (const language of ["zh", "en"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const t = (k) => translate(k, language);
    const repo = createRepository({
      read: () => null,
      write: () => {},
      clear: () => {},
    });
    const seed = repo.register("friend-demo", "QA", true);
    seed.preferences = structuredClone(defaultPreferences);
    seed.preferences.maxStandingMinutes = 60;
    const unknown = structuredClone(seed.jobs.find((j) => j.id === "shop"));
    unknown.id = "ux-unknown";
    unknown.requirements.seated = null;
    unknown.requirements.standingMinutes = null;
    seed.jobs.push(unknown);
    await page.goto("http://127.0.0.1:3100/");
    await page.evaluate(
      ({ seed, language }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
        localStorage.setItem("senior-gigs.language", language);
      },
      { seed, language },
    );
    await page.goto("http://127.0.0.1:3100/#/jobs");
    await page.reload();
    await page.locator(".jobCard").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const visit = async (path) => {
      await page.goto("http://127.0.0.1:3100/#" + path);
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
    };
    const record = { language };
    record.firstCard = await page
      .locator(".jobCard")
      .first()
      .evaluate((el) => el.getBoundingClientRect().top);
    assert.ok(record.firstCard < 550, `first card at ${record.firstCard}`);
    const pay = await page.locator(".jobCard .pay").first().boundingBox();
    const footer = await page.locator(".mobileNav").boundingBox();
    assert.ok(pay.y + pay.height < footer.y, "First pay visible above footer");
    await page.screenshot({
      path: `../output/ux-improved-${language}-jobs.png`,
    });
    await page.locator(".listingOptions summary").click();
    await page
      .getByLabel(t("工作排序"), { exact: true })
      .selectOption("distance");
    await page.locator(".listingOptions summary").click();
    await page
      .locator(".jobCard.jobHeadingLink")
      .nth(5)
      .scrollIntoViewIfNeeded();
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    const before = await page.evaluate(() => scrollY);
    await page.locator(".jobCard.jobHeadingLink").nth(5).click();
    await page.locator(".detailLayout").waitFor();
    await page.locator("main .backLink").first().click();
    await page.locator(".jobCard").first().waitFor();
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    record.scroll = [before, await page.evaluate(() => scrollY)];
    assert.ok(
      Math.abs(record.scroll[0] - record.scroll[1]) < 3,
      JSON.stringify(record.scroll),
    );
    assert.equal(
      await page.locator(".sortField select").inputValue(),
      "distance",
    );

    await visit("/preferences");
    await page.locator("form select").first().selectOption("8");
    await page.locator("form button[type=submit]").click();
    await visit("/jobs");
    await visit("/preferences");
    assert.equal(await page.locator(".preferenceChecks input").count(), 6);
    assert.equal(await page.locator(".draftNotice").count(), 1);
    assert.equal(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).preferences
            .maxHours,
      ),
      4,
    );
    await page.reload();
    await page.locator(".preferenceChecks").waitFor();
    await page.getByRole("button", { name: t("上一步"), exact: true }).click();
    assert.equal(await page.locator("form select").first().inputValue(), "8");
    await page.locator("form button[type=submit]").click();
    await page.locator("form button[type=submit]").click();
    await page.locator(".jobCard").first().waitFor();
    assert.equal(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).preferences
            .maxHours,
      ),
      8,
    );
    await visit("/preferences");
    assert.equal(await page.locator(".draftNotice").count(), 0);
    await page.locator("form select").first().selectOption("6");
    await visit("/jobs");
    await visit("/preferences");
    await page
      .getByRole("button", { name: t("撤销这些修改"), exact: true })
      .click();
    assert.equal(await page.locator("form select").first().inputValue(), "8");

    await visit("/jobs/shop/confirm");
    assert.equal(
      await page
        .locator(".confirmationConditions [data-condition=seated].caution")
        .count(),
      1,
    );
    assert.equal(
      await page.locator(".jobCard [data-condition=seated]").count(),
      0,
    );
    assert.equal(
      await page.locator("[data-condition=quietEnvironment]").count(),
      0,
    );
    await page.screenshot({
      path: `../output/ux-improved-${language}-confirm.png`,
      fullPage: true,
    });
    await visit("/jobs/ux-unknown/confirm");
    assert.equal(
      await page
        .locator(".confirmationConditions [data-condition=seated].unknown")
        .count(),
      1,
    );
    assert.equal(
      await page
        .locator(".confirmationConditions [data-condition=seated].caution")
        .count(),
      0,
    );

    await visit("/community");
    assert.equal(await page.locator(".mobileNav a").count(), 3);
    assert.equal(
      await page.locator('.mobileNav a[href="#/preferences"]').count(),
      0,
    );
    await page.locator("input[name=memberName]").fill("林阿姨");
    await page.locator("textarea[name=memberNote]").fill("下午方便");
    await page.locator('.mobileNav a[href="#/community/members"]').click();
    await page.locator('.mobileNav a[href="#/community"]').click();
    assert.equal(
      await page.locator("input[name=memberName]").inputValue(),
      "林阿姨",
    );
    await page.reload();
    await page.locator(".communityInvite").waitFor();
    assert.equal(
      await page.locator("textarea[name=memberNote]").inputValue(),
      "下午方便",
    );
    await page.locator(".communityInvite button[type=submit]").click();
    await page.locator(".communityCode img").waitFor();
    await visit("/jobs");
    await visit("/community");
    assert.equal(await page.locator("input[name=memberName]").inputValue(), "");
    await page.screenshot({
      path: `../output/ux-improved-${language}-community.png`,
      fullPage: true,
    });
    await visit("/become-employer");
    assert.equal(await page.locator(".mobileNav a").count(), 3);
    await page.locator("input[name=businessName]").fill("邻里小店");
    await visit("/jobs");
    await visit("/become-employer");
    assert.equal(
      await page.locator("input[name=businessName]").inputValue(),
      "邻里小店",
    );

    await visit("/employer/new");
    await page.locator("form input").first().fill("手工装袋");
    await visit("/jobs");
    await visit("/employer/new");
    assert.equal(
      await page.locator("form input").first().inputValue(),
      "手工装袋",
    );
    await page.reload();
    await page.locator("form").waitFor();
    assert.equal(
      await page.locator("form input").first().inputValue(),
      "手工装袋",
    );
    await visit("/profile");
    assert.equal(
      await page.getByLabel(t("年龄（选填）")).getAttribute("required"),
      null,
    );
    await page.locator("form button[type=submit]").click();
    await page.locator(".jobCard").first().waitFor();
    assert.equal(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).user.profile
            .age,
      ),
      null,
    );

    const geometry = [];
    for (const path of [
      "/jobs",
      "/preferences",
      "/jobs/shop/confirm",
      "/jobs/ux-unknown/confirm",
      "/community",
      "/community/members",
      "/employers",
      "/become-employer",
    ]) {
      await visit(path);
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        const check = await page.evaluate(() => {
          const small = [];
          for (let el of document.querySelectorAll(
            "button,a[href],input,select,textarea,summary",
          )) {
            if (el.matches(".skipLink,input[type=hidden]")) continue;
            if (el.matches("input[type=checkbox],input[type=file]"))
              el = el.closest("label") ?? el;
            if (el.closest("details:not([open])") && !el.matches("summary"))
              continue;
            const r = el.getBoundingClientRect();
            if (r.width && r.height && (r.width < 49.5 || r.height < 49.5))
              small.push({
                text: el.textContent?.trim().slice(0, 40),
                width: r.width,
                height: r.height,
              });
          }
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            small,
          };
        });
        assert.equal(
          check.overflow,
          false,
          `${language} ${path} ${width} overflow`,
        );
        assert.deepEqual(
          check.small,
          [],
          `${language} ${path} ${width} small targets`,
        );
        geometry.push({ path, width });
      }
    }
    record.geometry = geometry.length;
    assert.deepEqual(errors, []);
    await page.evaluate(
      (id) =>
        localStorage.setItem(
          `senior-gigs.draft.v1.preferences.${id}`,
          "broken draft",
        ),
      seed.user.id,
    );
    await visit("/preferences");
    await page.reload();
    assert.equal(await page.locator("form select").first().inputValue(), "8");
    // A failed draft write must show a warning instead of claiming it was saved.
    await visit("/preferences");
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.startsWith("senior-gigs.draft"))
          throw new Error("test storage full");
        return original.call(this, k, v);
      };
    });
    await page.locator("form select").first().selectOption("6");
    assert.equal(
      await page
        .getByText(t("暂时无法保存草稿，离开前请完成保存。"), { exact: true })
        .count(),
      1,
    );
    reports.push(record);
    console.log(JSON.stringify(record));
    await context.close();
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3100/#/register/friend-demo");
  await page.locator("form input:not([type=checkbox])").fill("新用户");
  await page.locator("form input[type=checkbox]").check();
  await page.locator("form button.primary").click();
  await page.waitForURL("**/#/preferences");
  await context.close();
  await writeFile(
    "../output/ux-improvements-results.json",
    JSON.stringify(reports, null, 2),
  );
  console.log(
    "Draft recovery, unchanged active preferences, discard, confirmation polarity, role navigation, optional profile, registration, geometry and storage failure checks passed.",
  );
} finally {
  await browser.close();
}
