import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { setup, visit, settle } from "./motion-helpers.mjs";

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(20000);
  const errors = await setup(page);
  await page.addInitScript(() => {
    const state = JSON.parse(localStorage.getItem("senior-gigs.demo.v1"));
    state.applications = [];
    localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(state));
  });
  const responses = [];
  page.on("response", async (response) => {
    if (response.url().includes("routing.openstreetmap.de"))
      responses.push({
        url: response.url(),
        status: response.status(),
        data: await response.json(),
      });
  });
  await page.goto("http://127.0.0.1:3100/#/applications");
  await expect(page.locator(".bookingBody h2")).toHaveText("社区小店商品整理");
  await expect(page.locator('.realJobMap')).toHaveAttribute('data-map-status', 'ready');
  await expect(page.locator('.realMapCanvas canvas')).toBeVisible();
  assert.equal((await page.locator('.realJobMap').boundingBox()).height, 180);
  const creditBox = await page.locator('.mapCredits').boundingBox();
  const bookingAction = await page.locator('.bookingBody > a').boundingBox();
  assert.ok(creditBox.y >= bookingAction.y + bookingAction.height);
  await expect(page.locator(".mapRouteSummary")).toContainText("步行");
  assert.equal(responses.length, 1);
  assert.equal(responses[0].data.code, "Ok");
  assert.ok(responses[0].data.routes[0].geometry.coordinates.length > 2);
  await expect(page.locator(".realMapCanvas path")).toHaveCount(2);
  const external = new URL(
    await page.locator(".realMapOpen").getAttribute("href"),
  );
  assert.equal(external.hostname, "www.google.com");
  assert.equal(external.searchParams.get("origin"), "31.31944,120.6187");
  assert.equal(external.searchParams.get("destination"), "31.32236,120.6259");
  await page.screenshot({ path: "../output/map-api-zh.png" });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator(".mapRouteSummary")).toBeVisible();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Switch to English", exact: true })
    .click();
  await settle(page);
  await expect(page.locator(".mapPinLabel").first()).toHaveText("Home");
  await expect(page.locator(".mapRouteSummary")).toContainText("Walk");
  assert.equal(responses.length, 1, "Language switch must reuse the route");
  await page.screenshot({ path: "../output/map-api-en.png" });
  await visit(page, "/jobs");
  await expect(page.locator(".pieceworkBadge")).toHaveCount(0);
  await page
    .locator(".jobCard")
    .first()
    .screenshot({ path: "../output/refine-piecework.png" });
  const header = page.locator(".jobCardHeader").first();
  const titleBox = await header.locator("h2").boundingBox();
  const speakerBox = await header.locator(".speechToggle svg").boundingBox();
  assert.ok(Math.abs(titleBox.y - speakerBox.y) < 3, "Speaker SVG must align with the title box");
  assert.equal((await header.locator(".speechToggle").boundingBox()).height, 50);
  await visit(page, "/profile");
  await expect(page.locator(".profilePhoto")).toHaveAttribute(
    "src",
    "/images/auntie-su.jpg",
  );
  await page.locator(".profilePhoto").evaluate(async (e) => e.decode());
  await page.screenshot({ path: "../output/refine-default-profile.png" });
  await visit(page, "/invite");
  await expect(page.locator(".invitationPhoto img")).toHaveAttribute(
    "src",
    "/images/auntie-su.jpg",
  );
  await page.locator(".inviteQR").waitFor();
  await page
    .locator(".qrCard")
    .screenshot({ path: "../output/refine-default-invite.png" });
  await visit(page, "/profile");
  await page
    .locator('input[type="file"]')
    .setInputFiles("public/images/auntie-su.jpg");
  await expect(page.locator(".profilePhoto")).toHaveAttribute(
    "src",
    /^data:image\/jpeg/,
  );
  await page.locator('form button[type="submit"]').click();
  await visit(page, "/invite");
  await expect(page.locator(".invitationPhoto img")).toHaveAttribute(
    "src",
    /^data:image\/jpeg/,
  );
  assert.deepEqual(errors, []);
  const tutorial = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await setup(tutorial);
  await tutorial.addInitScript(() => localStorage.removeItem("senior-gigs.tutorial.v1"));
  await tutorial.goto("http://127.0.0.1:3100/#/jobs");
  await expect(tutorial.locator(".coachPanel")).toBeVisible();
  await tutorial.screenshot({ path: "../output/refine-coach-shadow.png" });
  await writeFile(
    "../output/map-api-response.json",
    JSON.stringify(responses, null, 2),
  );
  const route = responses[0].data.routes[0];
  console.log(
    JSON.stringify({
      result: "PASS",
      distance: route.distance,
      duration: route.duration,
      points: route.geometry.coordinates.length,
      requests: responses.length,
    }),
  );
  console.log(
    "PASS: live tiles, real JSON route and polyline, directions URL, bilingual no-refetch, responsive map, default/custom photos, no piecework subtitle.",
  );
} finally {
  await browser.close();
}
