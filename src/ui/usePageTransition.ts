"use client";
import { useLayoutEffect, useRef } from "react";
// First load only: never animate a glass ancestor's opacity or transform.
export function usePageTransition(
  _key: string | number,
  enabled = true,
  revealOnReady = false,
) {
  const previous = useRef(enabled);
  useLayoutEffect(() => {
    const first = revealOnReady && enabled && !previous.current;
    previous.current = enabled;
    if (!first || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const animations = [
      ...document.querySelectorAll<HTMLElement>(
        ".homeHero h1,.pageTitle h1,.welcomeHero h1",
      ),
    ].map((title) =>
      title.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 300 }),
    );
    return () => animations.forEach((animation) => animation?.cancel());
  }, [enabled, revealOnReady]);
}
