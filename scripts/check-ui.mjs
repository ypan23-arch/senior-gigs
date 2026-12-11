import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import sharp from "sharp";
import jsQR from "jsqr";
import { createRepository } from "../src/services/repository.ts";
import { jobCategories } from "../src/data/categories.ts";
import { mockJobs } from "../src/data/mock.ts";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const repo = createRepository({
    read: () => null,
    write: () => {},
    clear: () => {},
  });
  const seed = repo.register("friend-demo", "测试阿姨", true);
  await page.goto("http://127.0.0.1:3100/");
  await page.evaluate(
    (state) =>
      localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(state)),
    seed,
  );
  await page.reload();
  await page.getByRole("heading", { name: "找工作", exact: true }).waitFor();
  assert.equal(await page.getByText("对比条件", { exact: true }).count(), 0);
  assert.equal(await page.locator(".jobCard").count(), 20);
  for (const category of jobCategories) {
    await page.getByRole("button", { name: category, exact: true }).click();
    assert.equal(
      await page.locator(".jobCard").count(),
      mockJobs.filter((j) => j.category === category).length,
    );
  }
  await page.getByRole("button", { name: "全部工作", exact: true }).click();
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
      true,
    );
  }
  await page.screenshot({ path: "../output/senior-gigs-20-jobs.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "打开菜单" }).click();
  await page.getByRole("dialog").waitFor({ state: "visible" });
  await page.getByRole("checkbox", { name: "更大字体" }).check();
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    ),
    "22px",
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").isVisible(), false);
  assert.equal(
    await page
      .getByRole("button", { name: "打开菜单" })
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await page.reload();
  await page.getByRole("heading", { name: "找工作", exact: true }).waitFor();
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    ),
    "22px",
  );
  await page.getByRole("button", { name: "打开菜单" }).click();
  await page.screenshot({ path: "../output/senior-gigs-menu.png" });
  await page.getByRole("checkbox", { name: "更大字体" }).uncheck();
  await page.mouse.click(385, 400);
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page
    .getByRole("link", { name: "邀请朋友", exact: true })
    .filter({ visible: true })
    .click();
  const image = page.getByAltText("朋友邀请二维码");
  await image.waitFor();
  const src = await image.getAttribute("src");
  const pixels = await sharp(Buffer.from(src.split(",")[1], "base64"))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const decoded = jsQR(
    new Uint8ClampedArray(pixels.data),
    pixels.info.width,
    pixels.info.height,
  );
  assert.ok(decoded?.data.endsWith(encodeURIComponent("demo-friend-测试阿姨")));
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "保存二维码", exact: true }).click();
  const download = await downloadPromise;
  assert.ok(download.suggestedFilename().endsWith(".png"));
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
      true,
      `overflow at ${width}`,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("heading", { name: "邀请朋友", exact: true }).focus();
  await page.screenshot({
    path: "../output/senior-gigs-qr.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "预览朋友看到的页面 →" }).click();
  await page.getByRole("heading", { name: "测试阿姨 邀请您加入" }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS: drawer, Escape/backdrop/focus, persisted font setting, no compare, QR decode/download/invitation, 4 viewport widths, no runtime errors.",
  );
} finally {
  await browser.close();
}
