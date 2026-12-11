"use client";
import { flushSync } from "react-dom";

type Transition = {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition(): void;
};
let active: Transition | undefined;
let revision = 0;
const pending: Array<() => void> = [];

// Capture before updating React. Animating glass ancestors changes their
// backdrop compositing; snapshot crossfades leave the actual photo untouched.
export function transitionView(update: () => void, kind = "page") {
  pending.push(update);
  const version = ++revision;
  active?.skipTransition();
  const commit = () =>
    flushSync(() => pending.splice(0).forEach((action) => action()));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const api = document as Document & {
    startViewTransition?: (update: () => void) => Transition;
  };
  if (!api.startViewTransition || reduce.matches || document.hidden) {
    commit();
    delete document.documentElement.dataset.transition;
    if (!reduce.matches)
      for (const title of document.querySelectorAll<HTMLElement>(
        kind === "filter" ? ".jobGrid" : ".pageTitle h1,.homeHero h1",
      )) {
        title.animate?.([{ opacity: 0.5 }, { opacity: 1 }], { duration: 220 });
      }
    return;
  }
  document.documentElement.dataset.transition = kind;
  const current = api.startViewTransition(() => {
    if (version !== revision) return;
    commit();
    // Layout effects restore scroll/focus synchronously before the snapshot.
    // Never await animation frames here: rendering is suspended by this API.
  });
  active = current;
  const skip = () => current.skipTransition();
  reduce.addEventListener("change", skip);
  current.ready.catch(() => {});
  const finish = () => {
    reduce.removeEventListener("change", skip);
    if (active === current) {
      active = undefined;
      delete document.documentElement.dataset.transition;
    }
  };
  current.finished.then(finish, finish);
}
