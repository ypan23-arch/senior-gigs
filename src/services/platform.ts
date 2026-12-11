export const platform = {
  route: () => window.location.hash.slice(1) || "/",
  navigate: (path: string) => {
    window.location.hash = path;
  },
  subscribe: (listener: () => void) => {
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  },
  focusPage: () => {
    window.scrollTo(0, 0);
    document
      .querySelector<HTMLElement>("main h1")
      ?.focus({ preventScroll: true });
  },
  focusMain: () => document.getElementById("main-content")?.focus(),
  makeInvitationLink: (name: string) =>
    `${window.location.origin}${window.location.pathname}#/invitation/${encodeURIComponent(`demo-friend-${name}`)}`,
  copy: async (text: string) => {
    if (!navigator.clipboard)
      throw new Error("请长按或选中上方链接，手动复制。");
    await navigator.clipboard.writeText(text);
  },
  share: async (url: string) => {
    if (navigator.share)
      await navigator.share({ title: "一起找一份合适的工作", url });
    else throw new Error("此浏览器不支持系统分享，请使用复制链接。");
  },
  id: () => crypto.randomUUID(),
};
