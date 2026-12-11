"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Desktop visitors use the same mobile viewport as the working phone preview. */
export function AppViewport({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"pending" | "app" | "phone">("pending");
  const [appUrl, setAppUrl] = useState("/");
  const frame = useRef<HTMLIFrameElement>(null);
  const detachFrame = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const embedded = window.self !== window.top;
    const standalone =
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone;
    const desktop = matchMedia(
      "(min-width: 431px) and (hover: hover) and (pointer: fine)",
    ).matches;
    if (embedded && window.frameElement?.hasAttribute("data-phone-preview")) {
      const framed = window.parent.innerWidth > 430;
      document.documentElement.style.setProperty(
        "--preview-top",
        framed ? "32px" : "0px",
      );
      document.documentElement.style.setProperty(
        "--preview-bottom",
        framed ? "18px" : "0px",
      );
    }
    setAppUrl(`/${window.location.search}${window.location.hash}`);
    setMode(!embedded && !standalone && desktop ? "phone" : "app");
    return () => detachFrame.current();
  }, []);

  function connectFrame() {
    detachFrame.current();
    const appWindow = frame.current?.contentWindow;
    if (!appWindow) return;
    const syncInsets = () => {
      const root = appWindow.document.documentElement;
      const framed = window.innerWidth > 430;
      root.style.setProperty("--preview-top", framed ? "32px" : "0px");
      root.style.setProperty("--preview-bottom", framed ? "18px" : "0px");
    };
    const syncAddress = () => {
      if (window.location.hash !== appWindow.location.hash)
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}${appWindow.location.hash}`,
        );
    };
    const syncRoute = () => {
      if (appWindow.location.hash !== window.location.hash)
        appWindow.location.hash = window.location.hash;
    };
    syncInsets();
    syncAddress();
    appWindow.addEventListener("hashchange", syncAddress);
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("resize", syncInsets);
    detachFrame.current = () => {
      appWindow.removeEventListener("hashchange", syncAddress);
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("resize", syncInsets);
    };
  }

  if (mode === "pending") return null;
  if (mode === "app") return children;
  return (
    <main className="devicePreview">
      <div className="devicePhone">
        <iframe
          ref={frame}
          title="Senior Gigs App"
          src={appUrl}
          data-phone-preview
          onLoad={connectFrame}
        />
        <div className="deviceStatus" aria-hidden="true">
          <span>9:41</span>
          <span>{"▮▮▮\u3000▰"}</span>
        </div>
        <div className="deviceHome" aria-hidden="true" />
      </div>
    </main>
  );
}
