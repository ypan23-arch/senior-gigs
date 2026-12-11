import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { createRepository } from "../src/services/repository.ts";
import { translate } from "../src/ui/translations.ts";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const reports = [];
try {
  for (const language of ["zh", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const t = (key) => translate(key, language);
    const repo = createRepository({
      read: () => null,
      write: () => {},
      clear: () => {},
    });
    const seed = repo.register("friend-demo", "QA", true);
    // Test a pre-update account and unfinished employer form, without touching the user's browser.
    delete seed.jobDateRevision;
    const oldJob = {
      ...seed.jobs[0],
      id: "dated-custom",
      date: "2026-12-31",
      day: 4,
      status: "Draft",
    };
    seed.jobs.push(oldJob);
    await page.goto("http://127.0.0.1:3100/");
    await page.evaluate(
      ({ seed, language, oldJob }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
        localStorage.setItem("senior-gigs.language", language);
        localStorage.setItem("senior-gigs.tutorial.v1", "completed");
        localStorage.setItem(
          "senior-gigs.draft.v1.job.e1.new",
          JSON.stringify({ base: "new", value: { job: oldJob, step: 1 } }),
        );
      },
      { seed, language, oldJob },
    );
    await page.reload();
    await page.locator(".jobCard").first().waitFor();
    const visit = async (path) => {
      await page.goto("http://127.0.0.1:3100/#" + path);
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
    };
    const record = { language, geometry: [] };
    for (let n = 0; n < 2; n++) {
      const dates = await page.evaluate(() => ({
        job: JSON.parse(localStorage.getItem("senior-gigs.demo.v1")).jobs.find(
          (j) => j.id === "dated-custom",
        ).date,
        draft: JSON.parse(
          localStorage.getItem("senior-gigs.draft.v1.job.e1.new"),
        ).value.job.date,
      }));
      assert.deepEqual(dates, { job: "2027-01-31", draft: "2027-01-31" });
      await page.reload();
      await page.locator(".jobCard").first().waitFor();
    }
    record.dates =
      "Saved jobs and unfinished forms shifted once; reload unchanged";
    await page.evaluate(() => document.fonts.ready);
    record.fonts = await page.evaluate(() => ({
      metadata: getComputedStyle(document.querySelector(".jobMeta")).fontSize,
      navigation: getComputedStyle(document.querySelector(".mobileNav a")).fontSize,
    }));
    assert.ok(parseFloat(record.fonts.metadata) >= 18);
    assert.ok(parseFloat(record.fonts.navigation) >= 16);
    await page.screenshot({ path: `../output/senior-improved-${language}-listing.png` });
    await page.locator(".jobCard").first().screenshot({ path: `../output/senior-improved-${language}-card.png` });
    for (const term of language === "zh"
      ? ["理货", "剥豆", "修线头"]
      : ["stocking shelves", "shelling edamame", "thread trimming"]) {
      await page.locator('input[type="search"]').fill(term);
      assert.ok((await page.locator(".jobCard").count()) > 0, term);
    }
    await page.locator('input[type="search"]').fill("");
    await page.locator(".jobCard .pay").first().click();
    assert.match(page.url(), /#\/jobs\/[^/]+$/);
    await page.locator(".conciseJobDetail > .backLink").click();
    await page.locator(".listingOptions summary").click();
    await page.locator(".sortField select").selectOption("distance");
    await page.locator(".listingOptions summary").click();
    assert.ok(
      (await page.locator(".listingOptions summary").innerText()).includes(
        t("离家近的在前"),
      ),
    );
    await page.locator(".listingOptions summary").click();
    await page
      .getByRole("button", { name: t("恢复默认排序与筛选"), exact: true })
      .click();
    assert.equal(await page.locator(".sortField select").inputValue(), "match");
    await page.locator(".listingOptions summary").click();
    await visit("/preferences");
    assert.equal(await page.locator(".days input:checked").count(), 0);
    await page.locator("form button[type=submit]").click();
    await page.locator("#days-error").waitFor();
    await page.getByLabel(t("每天都可以"), { exact: true }).check();
    await page.getByLabel(t("上午"), { exact: true }).check();
    await page.locator("form button[type=submit]").click();
    await page.locator("#recognizesEnglishLetters").waitFor();
    await page.locator("form button[type=submit]").click();
    await page.locator(".jobCard").first().waitFor();
    await visit("/profile");
    await page.locator('input[autocomplete="nickname"]').fill("   ");
    await page.locator("form button[type=submit]").click();
    const rect = await page.locator("#profile-name-error").boundingBox();
    assert.ok(rect.y >= 0 && rect.y + rect.height < 740, JSON.stringify(rect));
    assert.equal(
      await page
        .locator('input[autocomplete="nickname"]')
        .evaluate((e) => e === document.activeElement),
      true,
    );
    await page.screenshot({
      path: `../output/senior-improved-${language}-error.png`,
    });
    await page.locator('input[autocomplete="nickname"]').fill("QA");
    await page.locator("form button[type=submit]").click();
    await visit("/jobs/shop/confirm");
    await page.locator("form input[type=checkbox]").check();
    await page.locator("form button.primary").click();
    await page.locator(".successPage").waitFor();
    await page
      .getByRole("button", { name: t("撤回报名"), exact: true })
      .click();
    assert.ok(
      (await page.locator("dialog[open]").innerText()).includes(
        t("社区小店商品整理"),
      ),
    );
    await page
      .getByRole("button", { name: t("保留报名"), exact: true })
      .click();
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page
      .getByRole("button", { name: t("撤回报名"), exact: true })
      .click();
    await page
      .getByRole("button", { name: t("确认撤回"), exact: true })
      .click();
    assert.equal(await page.locator(".timeline").count(), 0);
    await page.reload();
    await page.getByRole("link", { name: t("重新报名"), exact: true }).click();
    await page.locator("form input[type=checkbox]").check();
    await page.locator("form button.primary").click();
    await page.locator(".timeline").waitFor();
    await page
      .getByRole("button", { name: t("问问工作情况"), exact: true })
      .click();
    await page
      .getByRole("button", { name: t("能坐着做吗？"), exact: true })
      .click();
    await page
      .getByRole("button", { name: t("保存问题"), exact: true })
      .click();
    assert.ok(
      (await page.locator(".questionSaved").innerText()).includes(
        t("问题已保存在这台设备，尚未发送。"),
      ),
    );
    await page.getByRole("button", { name: t("完成"), exact: true }).click();
    await page.reload();
    await page
      .getByRole("button", { name: t("问问工作情况"), exact: true })
      .click();
    assert.equal(
      await page.locator("dialog textarea").inputValue(),
      t("能坐着做吗？"),
    );
    await page.keyboard.press("Escape");
    await visit("/demo");
    await page
      .getByRole("button", { name: t("模拟进入等待确认"), exact: true })
      .click();
    await page
      .getByRole("button", { name: t("模拟雇主接受"), exact: true })
      .click();
    await visit("/applications");
    assert.equal(
      await page
        .getByRole("button", { name: t("撤回报名"), exact: true })
        .count(),
      0,
    );
    await page
      .getByRole("button", { name: t("有事想商量"), exact: true })
      .click();
    await page
      .getByRole("button", { name: t("临时有事，想商量取消"), exact: true })
      .click();
    await page.keyboard.press("Escape");
    await visit("/invite");
    await page.locator(".inviteQR").waitFor();
    assert.equal(
      (await page.locator(".qrCard").innerText()).includes(
        t("本机预览，暂不能用另一台手机扫码。"),
      ),
      false,
    );
    assert.equal(await page.locator(".qrCard a:not([download])").count(), 0);
    assert.ok(await page.locator(".qrCard a.primary[download]").count());

    const audit = async (name) => {
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        const result = await page.evaluate(() => {
          const root = document.querySelector("dialog[open]") ?? document;
          const small = [
            ...root.querySelectorAll("button, a[href], summary, textarea"),
          ]
            .filter((e) => {
              if (e.closest("details:not([open])") && !e.matches("summary"))
                return false;
              const r = e.getBoundingClientRect();
              return (
                r.width > 0 &&
                r.height > 0 &&
                !e.matches(".skipLink") &&
                (r.width < 49.5 || r.height < 49.5)
              );
            })
            .map((e) => e.textContent.trim().slice(0, 30));
          return {
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            small,
          };
        });
        record.geometry.push({ name, width, ...result });
        assert.equal(result.overflow, false, `${language} ${name} ${width}`);
        assert.deepEqual(result.small, [], `${language} ${name} ${width}`);
      }
    };
    for (const large of [false, true]) {
      await visit("/jobs");
      await page.locator(".brandButton").click();
      await page.locator(".sideMenu input[type=checkbox]").setChecked(large);
      await page.keyboard.press("Escape");
      for (const path of [
        "/jobs",
        "/applications",
        "/invite",
        "/preferences",
      ]) {
        await visit(path);
        await audit(`${large ? "large" : "normal"}${path}`);
      }
      await visit("/jobs/shop");
      await page
        .getByRole("button", { name: t("有事想商量"), exact: true })
        .click();
      await audit(`${large ? "large" : "normal"}-question`);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({
        path: `../output/senior-improved-${language}-${large ? "large" : "normal"}-question.png`,
      });
      await page.keyboard.press("Escape");
    }
    await page.locator(".brandButton").click();
    await page.locator(".sideMenu input[type=checkbox]").uncheck();
    await page.keyboard.press("Escape");
    await visit("/jobs");
    await page.screenshot({
      path: `../output/senior-improved-${language}-jobs.png`,
    });
    assert.deepEqual(errors, []);
    reports.push(record);
    await page.close();
  }
  await writeFile(
    "../output/senior-improvements-results.json",
    JSON.stringify(reports, null, 2),
  );
  console.log(
    "Both languages: search, card taps, filters, date migration, availability, error focus, withdrawal/reapply, questions and 80 layouts passed.",
  );
} finally {
  await browser.close();
}
