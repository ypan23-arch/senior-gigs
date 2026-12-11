import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import { translate } from "../src/ui/translations.ts";
import jsQR from "jsqr";

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const t = (key) => translate(key, language);
    const repo = createRepository({ read: () => null, write: () => {}, clear: () => {} });
    const seed = repo.register("friend-demo", "QA worker", true);
    await page.goto("http://127.0.0.1:3100/");
    await page.evaluate(({ seed, language }) => {
      localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
      localStorage.setItem("senior-gigs.language", language);
    }, { seed, language });
    await page.reload();
    await page.locator(".brandButton").click();
    await page.locator('.sideMenu a[href="#/community"]').click();
    await page.locator(".communityInvite").waitFor();
    assert.equal(await page.locator('.communityTabs a').count(), 2);
    assert.equal(await page.getByText(t("没有找到这个页面"), { exact: true }).count(), 0);
    const checkLayout = async () => {
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${language} overflow ${width}`);
        const small = await page.locator('.communityPage button, .communityPage a, .communityPage input, .communityPage textarea').evaluateAll((els) => els.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width < 49.5 || r.height < 49.5);
        }).map((el) => el.textContent || el.tagName));
        assert.deepEqual(small, [], `${language} small target ${width}`);
      }
      await page.setViewportSize({ width: 390, height: 844 });
    };
    await checkLayout();
    await page.screenshot({ path: `../output/senior-gigs-${language}-community-invite.png` });
    await page.locator('input[name="memberName"]').fill("王阿姨");
    await page.locator('textarea[name="memberNote"]').fill("下午方便联系");
    await page.getByRole("button", { name: t("生成邀请二维码"), exact: true }).click();
    await page.locator('.communityCode img').waitFor();
    await page.locator('.communityCode img').evaluate((img) => img.decode());
    const pixels = await page.locator('.communityCode img').evaluate((img) => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return { data: Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data), width: canvas.width, height: canvas.height };
    });
    const decoded = jsQR(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height);
    assert.ok(decoded?.data.includes('#/invitation/community-local-'));
    await checkLayout();
    await page.screenshot({ path: `../output/senior-gigs-${language}-community-qr.png` });
    await page.getByRole('link', { name: t("预览邀请"), exact: true }).click();
    assert.equal(await page.getByText(t("这份邀请暂时无法使用"), { exact: true }).count(), 0);
    await page.goto('http://127.0.0.1:3100/#/community/members');
    await page.locator('.communityMemberList').waitFor();
    assert.equal(await page.locator('.communityMemberList li').count(), 1);
    await page.getByPlaceholder(t("搜索称呼或备注")).fill("无此人");
    assert.equal(await page.locator('.communityMemberList li').count(), 0);
    await page.getByPlaceholder(t("搜索称呼或备注")).fill("下午");
    await page.getByRole('button', { name: t("查看用户"), exact: true }).click();
    await page.getByLabel(t("用户称呼"), { exact: true }).fill("王女士");
    await page.getByLabel(t("备注（选填）"), { exact: true }).fill("周末联系");
    await page.getByRole('button', { name: t("保存修改"), exact: true }).click();
    await page.getByText(t("已保存"), { exact: true }).waitFor();
    await checkLayout();
    await page.getByRole('button', { name: t("归档用户"), exact: true }).click();
    await page.getByPlaceholder(t("搜索称呼或备注")).fill("");
    await page.getByRole('button', { name: t("已归档"), exact: true }).click();
    assert.equal(await page.locator('.communityMemberList li').count(), 1);
    await page.getByRole('button', { name: t("查看用户"), exact: true }).click();
    await page.getByRole('button', { name: t("恢复用户"), exact: true }).click();
    await page.getByRole('button', { name: t("全部"), exact: true }).click();
    await page.reload();
    await page.locator('.communityMemberList').waitFor();
    assert.match(await page.locator('.communityMemberList').innerText(), /王女士/);
    assert.match(await page.locator('.communityMemberList').innerText(), /周末联系/);
    await checkLayout();
    await page.screenshot({ path: `../output/senior-gigs-${language}-community-users.png` });
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('senior-gigs.demo.v1')));
    assert.deepEqual(state.user, seed.user);
    assert.equal(state.communityMembers[0].archived, false);
    assert.equal(state.invitations.find((i) => i.id === state.communityMembers[0].invitationId).active, true);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`${language}: invite, QR decode, preview, search, edit, archive, restore, persistence and four viewport sizes passed`);
  }
} finally { await browser.close(); }
