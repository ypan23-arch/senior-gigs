import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import { defaultPreferences } from "../src/data/mock.ts";
const repo = createRepository({
  read: () => null,
  write: () => {},
  clear: () => {},
});
repo.register("friend-demo", "QA", true);
const seed = repo.savePreferences(defaultPreferences);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["zh", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(
      ({ seed, language }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
        localStorage.setItem("senior-gigs.language", language);
        window.speechCalls = [];
        window.speechCancels = 0;
        window.testVoices = [];
        Object.defineProperty(window, "SpeechSynthesisUtterance", {
          configurable: true,
          value: class {
            constructor(text) {
              this.text = text;
            }
          },
        });
        Object.defineProperty(window, "speechSynthesis", {
          configurable: true,
          value: {
            getVoices: () => window.testVoices,
            cancel: () => {
              window.speechCancels++;
            },
            resume: () => {},
            speak: (utterance) => {
              window.speechCalls.push(utterance);
              setTimeout(() => utterance.onstart?.(), 5);
            },
          },
        });
      },
      { seed, language },
    );
    await page.goto("http://127.0.0.1:3100/#/jobs/beans");
    const main = page.locator(".speechToggle");
    await main.waitFor();
    await page.waitForFunction(
      (lang) => document.documentElement.lang === lang,
      language === "zh" ? "zh-CN" : "en",
    );
    assert.equal(
      await page.evaluate(() => window.speechCalls.length),
      0,
      "never autoplay",
    );
    await main.click();
    await page.waitForFunction(() => window.speechCalls.length === 1);
    await page
      .getByRole("button", {
        name: language === "zh" ? "暂停播报" : "Pause",
        exact: true,
      })
      .waitFor();
    const first = await page.evaluate(() => ({
      text: window.speechCalls[0].text,
      lang: window.speechCalls[0].lang,
      rate: window.speechCalls[0].rate,
    }));
    assert.equal(first.lang, language === "zh" ? "zh-CN" : "en-US");
    assert.equal(first.rate, 0.9);
    await main.click();
    await page
      .getByRole("button", {
        name: language === "zh" ? "继续播报" : "Resume",
        exact: true,
      })
      .waitFor();
    await page.evaluate(() => window.speechCalls[0].onend());
    assert.equal(
      await page.evaluate(() => window.speechCalls.length),
      1,
      "stale cancellation cannot advance playback",
    );
    await main.click();
    await page.waitForFunction(() => window.speechCalls.length === 2);
    assert.equal(
      await page.evaluate(() => window.speechCalls[1].text),
      first.text,
      "resume repeats current short sentence",
    );
    await page.evaluate(() => {
      window.testVoices = [
        { lang: "zh-CN", localService: true },
        { lang: "en-US", localService: true },
      ];
      window.speechCalls.at(-1).onend();
    });
    await page.waitForFunction(() => window.speechCalls.length === 3);
    assert.equal(
      await page.evaluate(() => window.speechCalls.at(-1).voice.lang),
      first.lang,
    );
    const speechPay = await page.evaluate(() => window.speechCalls.at(-1).text);
    assert.match(
      speechPay,
      language === "zh" ? /没有保底/ : /no guaranteed minimum/,
    );
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      const boxes = await page
        .locator(".speechControls button")
        .evaluateAll((buttons) =>
          buttons.map((b) => {
            const r = b.getBoundingClientRect();
            return {
              x: r.x,
              y: r.y,
              right: r.right,
              bottom: r.bottom,
              width: r.width,
              height: r.height,
            };
          }),
        );
      assert.ok(boxes.every((box) => box.width >= 50 && box.height >= 50));
      assert.ok(
        boxes[1].x - boxes[0].right >= 9.9 ||
          boxes[1].y - boxes[0].bottom >= 9.9,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `../output/speech-${language}.png` });
    await page
      .getByRole("button", {
        name: language === "zh" ? "停止播报" : "Stop",
        exact: true,
      })
      .click();
    await page.evaluate(() => window.speechCalls.at(-1).onend());
    assert.equal(await page.evaluate(() => window.speechCalls.length), 3);
    await main.click();
    await page.waitForFunction(() => window.speechCalls.length === 4);
    await page.evaluate(() =>
      window.speechCalls.at(-1).onerror({ error: "voice-unavailable" }),
    );
    await page.locator(".speechError").waitFor();
    await main.click();
    await page.waitForFunction(() => window.speechCalls.length === 5);
    await page.evaluate(() => {
      let count = 0;
      while (window.speechCalls.at(-1)?.onend && count++ < 100) {
        const previous = window.speechCalls.length;
        window.speechCalls.at(-1).onend();
        if (window.speechCalls.length === previous) break;
      }
    });
    await page
      .getByRole("button", {
        name: language === "zh" ? "再听一遍" : "Listen again",
        exact: true,
      })
      .waitFor();
    // Delayed start events from completed chunks must not restore playing state.
    await main.click();
    const beforeLanguage = await page.evaluate(() => window.speechCancels);
    await page.locator(".languageToggle").click();
    await page.waitForFunction(
      (count) => window.speechCancels > count,
      beforeLanguage,
    );
    assert.equal(await page.locator(".speechControls button").count(), 1);
    await main.click();
    const beforeNavigation = await page.evaluate(() => window.speechCancels);
    await page.goto("http://127.0.0.1:3100/#/jobs");
    await page.waitForFunction(
      (count) => window.speechCancels > count,
      beforeNavigation,
    );
    assert.equal(await page.locator(".jobSpeech:not(.compactSpeech)").count(), 0);
    assert.equal(await page.locator(".jobCard .speechToggle").count(), 20);
    assert.equal(await page.locator(".jobCard a button").count(), 0, "no buttons nested in links");
    const cards = page.locator(".jobCard");
    await cards.nth(0).locator(".speechToggle").click();
    await cards.nth(0).getByRole("button", { name: /^(Pause|暂停播报)/ }).waitFor();
    assert.ok(page.url().endsWith("#/jobs"), "listening does not navigate");
    await page.evaluate(() => { window.previousCardSpeech = window.speechCalls.at(-1); });
    await cards.nth(1).locator(".speechToggle").click();
    await cards.nth(1).getByRole("button", { name: /^(Pause|暂停播报)/ }).waitFor();
    assert.equal(await cards.nth(0).locator(".speechControls button").count(), 1, "previous card resets");
    const callsBeforeStale = await page.evaluate(() => window.speechCalls.length);
    await page.evaluate(() => window.previousCardSpeech.onend());
    assert.equal(await page.evaluate(() => window.speechCalls.length), callsBeforeStale);
    assert.equal(await page.getByRole("button", { name: /^(Pause|暂停播报)/ }).count(), 1);
    await cards.nth(1).screenshot({ path: `../output/card-speech-${language}.png` });
    const playingTitle = await cards.nth(1).locator("h2").innerText();
    const beforeFilter = await page.evaluate(() => window.speechCancels);
    await page.locator('input[type="search"]').fill(playingTitle);
    await page.waitForFunction(() => document.querySelectorAll(".jobCard").length === 1);
    assert.equal(await page.evaluate(() => window.speechCancels), beforeFilter, "removing inactive cards must not cancel the active one");
    await page.locator('input[type="search"]').fill("");
    await page.waitForFunction(() => document.querySelectorAll(".jobCard").length === 20);
    await cards.nth(0).locator(".pay").click();
    await page.locator(".jobSpeech:not(.compactSpeech)").waitFor();
    assert.ok(page.url().includes("#/jobs/"), "job information still opens details");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      language,
      "no autoplay, pause/resume/stop, language, late voices, errors, completion and navigation passed",
    );
  }
  const unsupported = await browser.newPage();
  await unsupported.addInitScript(
    ({ seed }) => {
      localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
      delete window.speechSynthesis;
      delete window.SpeechSynthesisUtterance;
    },
    { seed },
  );
  await unsupported.goto("http://127.0.0.1:3100/#/jobs/beans");
  await unsupported.locator(".speechError").waitFor();
  assert.equal(await unsupported.locator(".speechToggle").isDisabled(), true);
  console.log(
    "Unsupported browser fallback passed. Speech engine mocked; audible output requires device verification.",
  );
} finally {
  await browser.close();
}
