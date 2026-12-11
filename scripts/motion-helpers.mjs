import { createRepository } from "../src/services/repository.ts";
import { defaultPreferences } from "../src/data/mock.ts";
import { expect } from "@playwright/test";
export function seedState() {
  const repo = createRepository({
    read: () => null,
    write: () => {},
    clear: () => {},
  });
  repo.register("friend-demo", "QA", true);
  repo.savePreferences(defaultPreferences);
  repo.saveProfile("QA", {
    photo: null,
    age: 65,
    gender: "female",
    experience: "",
    certificates: [],
    otherCertificates: "",
  });
  let state = repo.apply("beans", true);
  const id = state.applications[0].id;
  repo.advanceApplication(id);
  repo.advanceApplication(id);
  state = repo.apply("threads", true);
  state.jobs.push({
    ...structuredClone(state.jobs[1]),
    id: "motion-draft",
    employerId: "e1",
    status: "Draft",
  });
  return state;
}
export async function setup(page, language = "zh", fallback = false) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (
      ["error", "warning"].includes(m.type()) &&
      !m.text().includes("Failed to load resource")
    )
      errors.push(m.text());
  });
  await page.addInitScript(
    ({ seed, language, fallback }) => {
      localStorage.setItem("senior-gigs.demo.v1", JSON.stringify(seed));
      localStorage.setItem("senior-gigs.language", language);
      localStorage.setItem("senior-gigs.tutorial.v1", "completed");
      window.transitions = [];
      if (fallback) document.startViewTransition = undefined;
      const start = document.startViewTransition?.bind(document);
      if (start)
        document.startViewTransition = (cb) => {
          const record = {
            kind: document.documentElement.dataset.transition,
            start: performance.now(),
          };
          window.transitions.push(record);
          const t = start(async () => {
            if (window.delayUpdates)
              await new Promise((r) => setTimeout(r, window.delayUpdates));
            return cb();
          });
          t.ready.then(
            () => {
              record.ready = true;
              record.latency = performance.now() - record.start;
              if (window.pauseTransitions)
                document
                  .getAnimations()
                  .filter((a) => a.animationName === "viewCrossfade")
                  .forEach((a) => {
                    a.pause();
                    a.currentTime = 130;
                  });
            },
            (e) => (record.error = String(e)),
          );
          t.finished.then(() => (record.done = true));
          return t;
        };
    },
    { seed: seedState(), language, fallback },
  );
  return errors;
}
export async function settle(frame) {
  await frame.waitForFunction(
    () => !document.documentElement.dataset.transition,
  );
}
export async function visit(frame, path) {
  await frame.evaluate((path) => (location.hash = path), path);
  await frame.waitForFunction(
    (path) => location.hash === "#" + path && document.querySelector("main h1"),
    path,
  );
  // hashchange is a separate task; wait for its visual update.
  await frame.evaluate(() => new Promise((r) => setTimeout(r, 30)));
  await settle(frame);
}
export async function expectTransition(frame, action, animated = true) {
  const count = await frame.evaluate(() => window.transitions.length);
  await action();
  if (animated) {
    await frame.waitForFunction((n) => window.transitions.length > n, count);
    await settle(frame);
    const record = await frame.evaluate(() => window.transitions.at(-1));
    expect(record.error).toBeUndefined();
    expect(record.ready).toBe(true);
    expect(record.done).toBe(true);
  } else await frame.evaluate(() => new Promise((r) => setTimeout(r, 30)));
}
