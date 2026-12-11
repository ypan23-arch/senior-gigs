import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { createRepository } from "../src/services/repository.ts";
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
    const repo = createRepository({
      read: () => null,
      write: () => {},
      clear: () => {},
    });
    let state = repo.register("friend-demo", "QA", true);
    repo.savePreferences(defaultPreferences);
    state = repo.saveProfile("QA", {
      photo: null,
      age: 65,
      gender: "female",
      experience: "",
      certificates: [],
      otherCertificates: "",
    });
    state = repo.apply("beans", true);
    const aid = state.applications[0].id;
    repo.advanceApplication(aid);
    repo.advanceApplication(aid);
    state = repo.apply("threads", true);
    state.jobs.push({
      ...structuredClone(state.jobs[1]),
      id: "touch-draft",
      employerId: "e1",
      status: "Draft",
    });
    await page.goto("http://127.0.0.1:3100/");
    await page.evaluate(
      ({ state, language }) => {
        localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(state));
        localStorage.setItem("senior-gigs.language", language);
        localStorage.setItem("senior-gigs.tutorial.v1", "completed");
      },
      { state, language },
    );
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
    async function audit(name, width) {
      await page.setViewportSize({ width, height: 844 });
      const report = await page.evaluate(() => {
        const dialog = document.querySelector("dialog[open]");
        const root = dialog ?? document;
        const nodes = [
          ...root.querySelectorAll(
            "button,a[href],input,select,textarea,summary",
          ),
        ];
        const targets = [];
        const seen = new Set();
        for (let el of nodes) {
          if (el.matches(".skipLink,input[type=hidden]")) continue;
          if (el.closest("details:not([open])") && !el.closest("summary"))
            continue;
          if (el.matches("input[type=checkbox],input[type=file]"))
            el = el.closest("label") ?? el;
          if (seen.has(el)) continue;
          seen.add(el);
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (
            !r.width ||
            !r.height ||
            s.visibility === "hidden" ||
            s.display === "none"
          )
            continue;
          const label = (
            el.getAttribute("aria-label") ||
            el.textContent ||
            el.getAttribute("placeholder") ||
            el.getAttribute("name") ||
            el.tagName
          )
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 55);
          targets.push({
            el,
            label,
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
            right: r.right,
            bottom: r.bottom,
            fixed: !!el.closest(".mobileNav"),
          });
        }
        const small = targets
          .filter((t) => t.w < 49.5 || t.h < 49.5)
          .map((t) => ({ label: t.label, width: t.w, height: t.h }));
        const close = [];
        for (let i = 0; i < targets.length; i++)
          for (let j = i + 1; j < targets.length; j++) {
            const a = targets[i],
              b = targets[j];
            if (
              a.el.contains(b.el) ||
              b.el.contains(a.el) ||
              a.fixed !== b.fixed
            )
              continue;
            const dx = Math.max(0, a.x - b.right, b.x - a.right),
              dy = Math.max(0, a.y - b.bottom, b.y - a.bottom);
            if (dx < 9.5 && dy < 9.5)
              close.push({ a: a.label, b: b.label, dx, dy });
          }
        return {
          count: targets.length,
          small,
          close,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      reports.push({ language, name, width, ...report });
    }
    for (const path of [
      "/",
      "/invitation/friend-demo",
      "/invitation/community-demo",
      "/register/friend-demo",
      "/jobs",
      "/jobs/threads",
      "/jobs/shop/confirm",
      "/jobs/beans/success",
      "/applications",
      "/invite",
      "/profile",
      "/profile/setup",
      "/employers",
      "/employers/threads",
      "/become-employer",
      "/demo",
    ]) {
      await visit(path);
      for (const width of [320, 390, 768, 1280]) await audit(path, width);
    }
    await visit("/preferences");
    await visit("/jobs");
    await page.locator(".listingOptions summary").click();
    for (const w of [320, 390, 768, 1280])
      await audit("jobs-expanded-filters", w);
    await page.locator(".sortField select").selectOption("distance");
    await page.locator(".listingOptions summary").click();
    for (const w of [320, 390, 768, 1280]) await audit("jobs-applied-filter-summary", w);
    await visit("/applications");
    await page.locator(".withdrawTrigger").first().click();
    for (const w of [320, 390, 768, 1280]) await audit("withdraw-confirmation", w);
    await page.keyboard.press("Escape");
    await page.locator(".applicationActions > button.secondary").first().click();
    for (const w of [320, 390, 768, 1280]) await audit("work-question", w);
    await page.keyboard.press("Escape");
    for (const path of ["/community", "/community/members"]) {
      await visit(path);
      for (const w of [320, 390, 768, 1280]) await audit(path, w);
    }
    await visit("/preferences");
    for (const w of [320, 390, 768, 1280]) await audit("preferences-1", w);
    await page.locator("form .primary").click();
    await page.locator("#recognizesEnglishLetters").waitFor();
    for (const w of [320, 390, 768, 1280]) await audit("preferences-2", w);
    await visit("/employer/touch-draft");
    await page.locator("form").waitFor();
    for (const w of [320, 390, 768, 1280]) await audit("employer-1", w);
    await page.locator("form .primary").click();
    await page.locator("select[aria-label]").first().waitFor();
    for (const w of [320, 390, 768, 1280]) await audit("employer-2", w);
    await page.locator("form .primary").click();
    await page.locator(".jobCard").waitFor();
    for (const w of [320, 390, 768, 1280]) await audit("employer-preview", w);
    await visit("/jobs");
    await page.locator(".brandButton").click();
    await page.locator(".sideMenu[open]").waitFor();
    for (const w of [320, 390, 768, 1280]) await audit("menu", w);
    await page.keyboard.press("Escape");
    await page.locator(".arrivalActions button").first().click();
    await page.locator(".routeDialog[open]").waitFor();
    for (const w of [320, 390, 768, 1280]) await audit("route-dialog", w);
    await page.keyboard.press("Escape");
    await page.locator(".brandButton").click();
    await page.locator(".sideMenu input[type=checkbox]").check();
    await page.keyboard.press("Escape");
    for (const path of [
      "/jobs",
      "/preferences",
      "/become-employer",
      "/employers",
    ]) {
      await visit(path);
      for (const w of [320, 390]) await audit("large-text" + path, w);
    }
    await page.locator(".brandButton").click();
    await page.locator(".sideMenu input[type=checkbox]").uncheck();
    await page.keyboard.press("Escape");
    // Registration with no saved account, plus empty application state.
    await page.evaluate(() => localStorage.removeItem("senior-gigs.demo.v1"));
    await page.reload();
    await visit("/register/friend-demo");
    for (const w of [320, 390, 768, 1280]) await audit("new-registration", w);
    console.log(
      language,
      "checked",
      reports.filter((r) => r.language === language).length,
      "layouts; runtime errors",
      JSON.stringify(errors),
    );
    if (errors.length) throw new Error(errors.join("\n"));
    await context.close();
  }
  const failures = reports.filter(
    (r) => r.small.length || r.close.length || r.overflow,
  );
  writeFileSync(
    "../output/senior-gigs-touch-audit.json",
    JSON.stringify({ reports, failures }, null, 2),
  );
  console.log(
    JSON.stringify(
      {
        layouts: reports.length,
        failures: failures.length,
        examples: failures.slice(0, 18),
      },
      null,
      2,
    ),
  );
  process.exitCode = failures.length ? 1 : 0;
} finally {
  await browser.close();
}
