import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { setup, settle } from "./motion-helpers.mjs";

const base = process.argv[2] || "http://127.0.0.1:3100";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const desktop = await browser.newPage({
    viewport: { width: 1100, height: 1000 },
    reducedMotion: "reduce",
  });
  const errors = await setup(desktop);
  await desktop.goto(`${base}/#/jobs`);
  await expect(desktop.locator(".devicePhone iframe")).toHaveCount(1);
  const app = desktop.frameLocator("iframe");
  await expect(app.locator(".jobCard")).toHaveCount(20);
  assert.equal(desktop.frames().length, 2);
  const child = desktop.frames().find((f) => f.parentFrame());
  assert.equal(await child.evaluate(() => innerWidth), 390);
  assert.equal(
    await child.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue(
        "--preview-top",
      ),
    ),
    "32px",
  );
  await app.locator('.mobileNav a[href="#/preferences"]').click();
  await expect(desktop).toHaveURL(/#\/preferences$/);
  await app.locator('.mobileNav a[href="#/invite"]').click();
  await expect(desktop).toHaveURL(/#\/invite$/);
  await desktop.goBack();
  await expect(app.locator(".preferencesPage")).toBeVisible();
  await expect(desktop).toHaveURL(/#\/preferences$/);
  await desktop.goForward();
  await expect(app.locator(".invitePage")).toBeVisible();
  await expect(desktop).toHaveURL(/#\/invite$/);
  await desktop.reload();
  await expect(app.locator(".invitePage")).toBeVisible();
  await app
    .getByRole("button", { name: "Switch to English", exact: true })
    .click();
  await expect(
    app.getByRole("button", { name: "切换为中文", exact: true }),
  ).toBeVisible();
  await desktop.setViewportSize({ width: 390, height: 844 });
  await expect(app.locator(".invitePage")).toBeVisible();
  assert.equal(
    await desktop
      .locator(".devicePhone")
      .evaluate((e) => getComputedStyle(e).borderTopWidth),
    "0px",
  );
  assert.equal(
    await desktop
      .frames()
      .find((f) => f.parentFrame())
      .evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue(
          "--preview-top",
        ),
      ),
    "0px",
  );
  await desktop.setViewportSize({ width: 1100, height: 1000 });
  await app.locator('.mobileNav a[href="#/jobs"]').click();
  await settle(desktop.frames().find((f) => f.parentFrame()));
  await desktop.screenshot({ path: "../output/desktop-phone-shell.png" });
  assert.deepEqual(errors, []);

  for (const standalone of [false, true]) {
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const mobileErrors = await setup(mobile);
    if (standalone)
      await mobile.addInitScript(() =>
        Object.defineProperty(navigator, "standalone", { value: true }),
      );
    await mobile.goto(`${base}/#/jobs`);
    await expect(mobile.locator(".jobCard")).toHaveCount(20);
    await expect(mobile.locator("iframe")).toHaveCount(0);
    assert.equal(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await mobile.locator('.mobileNav a[href="#/preferences"]').click();
    await expect(mobile.locator(".preferencesPage")).toBeVisible();
    assert.deepEqual(mobileErrors, []);
    await mobile.close();
  }
  const legacy = await browser.newPage({
    viewport: { width: 1100, height: 1000 },
  });
  await setup(legacy);
  await legacy.goto(
    `${base}/${base.includes("127.0.0.1") ? "app-preview.html" : "app-preview/"}`,
  );
  await expect(
    legacy.frameLocator("iframe").locator(".appShell"),
  ).toBeVisible();
  assert.equal(legacy.frames().length, 2);
  console.log(
    "PASS: desktop 390px shell, navigation/back/forward/reload, language, resize, direct mobile/standalone, legacy preview without nested shells.",
  );
} finally {
  await browser.close();
}
