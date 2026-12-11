import { useI18n } from "./I18n";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { brand } from "../config/brand";
import { Mark } from "./components";
import { platform } from "../services/platform";
import { AnimatedDialog } from "./AnimatedDialog";
export function SideMenu({
  registered,
  onOpenTutorial,
}: {
  registered: boolean;
  onOpenTutorial: () => void;
}) {
  const { t } = useI18n();
  const trigger = useRef<HTMLButtonElement>(null);
  const destination = useRef<string | undefined>(undefined);
  const tutorialPending = useRef(false);
  const [open, setOpen] = useState(false);
  const [large, setLarge] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  useEffect(() => {
    try {
      setLarge(localStorage.getItem("senior-gigs.large-text") === "true");
    } catch {
      /* The font preference remains optional. */
    }
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("largeText", large);
  }, [large]);
  const close = () => setOpen(false);
  const followLink = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    destination.current = event.currentTarget.hash.slice(1);
    close();
  };
  return (
    <>
      <button
        ref={trigger}
        className="brand brandButton"
        aria-label={t("打开菜单")}
        aria-expanded={open}
        aria-controls="side-menu"
        onClick={() => setOpen(true)}
      >
        <Mark />
        <span className="brandName">{t(brand.name)}</span>
        <span className="menuLabel">
          <span aria-hidden="true">☰</span> {t("菜单")}
        </span>
      </button>
      <AnimatedDialog
        open={open}
        onRequestClose={close}
        onExited={() => {
          if (tutorialPending.current) {
            tutorialPending.current = false;
            onOpenTutorial();
            return;
          }
          const next = destination.current;
          destination.current = undefined;
          if (next && platform.route() !== next) platform.navigate(next);
        }}
        id="side-menu"
        className="sideMenu"
        aria-labelledby="menu-title"
      >
        <div className="drawerHeading">
          <h2 id="menu-title">{t("菜单")}</h2>
          <button
            className="secondary menuClose"
            onClick={() => close()}
            aria-label={t("关闭菜单")}
          >
            ×
          </button>
        </div>
        {registered && (
          <>
            <a className="drawerLink" href="#/profile" onClick={followLink}>
              {t("我的资料")}
            </a>
          </>
        )}
        <button
          type="button"
          className="drawerLink tutorialMenuLink"
          onClick={() => {
            tutorialPending.current = true;
            close();
          }}
        >
          {t("使用教程")}
        </button>
        <a className="drawerLink" href="#/become-employer" onClick={followLink}>
          {t("我是雇主")}
        </a>
        <a className="drawerLink" href="#/community" onClick={followLink}>
          {t("我是社区")}
        </a>
        <section>
          <h3>{t("设置")}</h3>
          <label className="checkRow">
            <input
              type="checkbox"
              checked={large}
              onChange={(e) => {
                setLarge(e.target.checked);
                try {
                  localStorage.setItem(
                    "senior-gigs.large-text",
                    String(e.target.checked),
                  );
                } catch {
                  /* Works for this session. */
                }
              }}
            />
            {t("字大一点")}
          </label>
        </section>
        <section className="aboutSection">
          <button
            type="button"
            className="aboutToggle"
            id="about-toggle"
            aria-expanded={aboutOpen}
            aria-controls="about-content"
            onClick={() => setAboutOpen((value) => !value)}
          >
            {t("关于我们")}
          </button>
          <div
            id="about-content"
            className="aboutReveal"
            data-open={aboutOpen}
            inert={!aboutOpen}
            aria-labelledby="about-toggle"
          >
            <div className="aboutContent">
              <p>{t("Senior Gigs 帮助您通过熟人和社区，寻找合适的零工。")}</p>
            </div>
          </div>
        </section>
      </AnimatedDialog>
    </>
  );
}
