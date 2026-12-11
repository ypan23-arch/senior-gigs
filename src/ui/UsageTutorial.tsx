import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Icon } from "./components";
import { useI18n } from "./I18n";

const storageKey = "senior-gigs.tutorial.v1";
type Step =
  "join" | "categories" | "listen" | "details" | "preferences" | "applications";
type Tour = { step: number; guest: boolean };
type Placement = {
  x: number;
  y: number;
  arrow: number;
  above: boolean;
  target: { x: number; y: number; width: number; height: number };
  visible: boolean;
};
function firstVisible(selector: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
    (node) => {
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    },
  );
}
const nav = (path: string) =>
  `.mobileNav a[href="#${path}"], .desktopNav a[href="#${path}"]`;

/** Non-modal coaching: real controls remain operable and only the user navigates. */
export function UsageTutorial({
  ready,
  request,
  registered,
  route,
}: {
  ready: boolean;
  request: number;
  registered: boolean;
  route: string;
}) {
  const { t, language } = useI18n();
  const checked = useRef(false);
  const previousPath = useRef(route.split("?")[0]);
  const panel = useRef<HTMLElement>(null);
  const anchor = useRef<HTMLElement | undefined>(undefined);
  const scrolledTarget = useRef<HTMLElement | undefined>(undefined);
  const scrollSettlesAt = useRef(0);
  const [tour, setTour] = useState<Tour | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [closing, setClosing] = useState(false);
  const [paused, setPaused] = useState(false);
  const steps: Step[] = tour?.guest
    ? ["join", "categories", "listen", "preferences", "applications"]
    : ["categories", "listen", "details", "preferences", "applications"];
  const step = tour ? steps[tour.step] : undefined;
  const path = route.split("?")[0];
  const jobs = path === "/jobs";
  const detail = /^\/jobs\/[^/]+$/.test(path);
  const getTarget = useCallback(() => {
    const jobLink =
      firstVisible(
        '.jobGrid .cardFooter a[href^="#/jobs/"]:not([href*="/success"])',
      ) ?? firstVisible(".jobGrid .jobHeadingLink");
    switch (step) {
      case "join":
        return (
          firstVisible(
            '.entryGrid a, main form input:not([type="checkbox"]), main .primary',
          ) ?? firstVisible("main h1")
        );
      case "categories":
        return jobs
          ? firstVisible(".jobListSection .filterChip:not(.active)")
          : (firstVisible(nav("/jobs")) ?? firstVisible("main h1"));
      case "listen":
        return (
          firstVisible(".conciseJobDetail .speechToggle") ??
          (jobs
            ? (jobLink
                ?.closest(".jobCard")
                ?.querySelector<HTMLElement>(".speechToggle") ??
              firstVisible(".resultHeading"))
            : firstVisible(nav("/jobs"))) ??
          firstVisible("main h1")
        );
      case "details":
        return detail
          ? firstVisible(".essentialFacts")
          : jobs
            ? (jobLink ?? firstVisible(".resultHeading"))
            : (firstVisible(nav("/jobs")) ?? firstVisible("main h1"));
      case "preferences":
        return path === "/preferences"
          ? firstVisible(".preferencesPage .distancePreference select")
          : (firstVisible(nav("/preferences")) ??
              firstVisible(nav("/jobs")) ??
              firstVisible("main h1"));
      case "applications":
        return path === "/applications"
          ? firstVisible(".applicationsPage .pageTitle, main .pageTitle")
          : (firstVisible(nav("/applications")) ??
              firstVisible(nav("/jobs")) ??
              firstVisible("main h1"));
    }
  }, [step, path, jobs, detail]);
  useEffect(() => {
    if (!ready || checked.current) return;
    checked.current = true;
    try {
      if (localStorage.getItem(storageKey)) return;
    } catch {
      /* Help remains available without storage. */
    }
    setTour({ step: 0, guest: !registered });
  }, [ready, registered]);
  useEffect(() => {
    if (!request) return;
    scrolledTarget.current = undefined;
    setClosing(false);
    setTour({ step: 0, guest: !registered });
    // A registration change must not restart a tour requested from the menu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);
  const move = useCallback((offset: number) => {
    setTour((current) =>
      current
        ? { ...current, step: Math.max(0, Math.min(4, current.step + offset)) }
        : current,
    );
  }, []);
  const dismiss = useCallback((completed = false) => {
    try {
      localStorage.setItem(storageKey, completed ? "completed" : "skipped");
    } catch {
      /* Session still works. */
    }
    if (panel.current?.contains(document.activeElement))
      anchor.current?.focus({ preventScroll: true });
    setClosing(true);
  }, []);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(
      () => {
        setTour(null);
        setClosing(false);
        setPlacement(null);
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180,
    );
    return () => clearTimeout(timer);
  }, [closing]);
  useEffect(() => {
    if (!tour || closing) return;
    // Observe real navigation; never click, submit or save for the user.
    if (step === "join" && registered) move(1);
  }, [tour, step, registered, closing, move]);
  useEffect(() => {
    const previous = previousPath.current;
    previousPath.current = path;
    if (
      !closing &&
      step === "preferences" &&
      previous === "/preferences" &&
      path === "/jobs"
    )
      move(1);
  }, [path, step, closing, move]);
  useEffect(() => {
    if (!tour || closing) return;
    let timer: number | undefined;
    const click = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest(".coachPanel")) return;
      if (
        (step === "categories" && target.closest(".filterChip")) ||
        (step === "listen" && target.closest(".speechToggle:not(:disabled)")) ||
        (step === "details" && target.closest('.jobGrid a[href^="#/jobs/"]'))
      )
        timer = window.setTimeout(() => move(1), 0);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]"))
        dismiss();
    };
    document.addEventListener("click", click, true);
    document.addEventListener("keydown", escape);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", click, true);
      document.removeEventListener("keydown", escape);
    };
  }, [tour, step, closing, move, dismiss]);
  useLayoutEffect(() => {
    if (!tour || closing) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const modal = !!document.querySelector("dialog[open]");
      setPaused(modal);
      if (modal) return;
      const target = getTarget();
      const bubble = panel.current;
      if (!target || !bubble) {
        setPlacement(null);
        return;
      }
      anchor.current = target;
      const rootStyle = getComputedStyle(document.documentElement);
      const viewport = window.visualViewport;
      const top =
        (viewport?.offsetTop ?? 0) +
        Math.max(
          12,
          parseFloat(rootStyle.getPropertyValue("--preview-top")) || 0,
        ) +
        8;
      const bottom =
        (viewport?.offsetTop ?? 0) +
        (viewport?.height ?? innerHeight) -
        Math.max(
          12,
          parseFloat(rootStyle.getPropertyValue("--preview-bottom")) || 0,
        ) -
        8;
      let r = target.getBoundingClientRect();
      const b = bubble.getBoundingClientRect();
      const navRect = firstVisible(".mobileNav")?.getBoundingClientRect();
      const targetBottom = target.closest(".mobileNav")
        ? bottom
        : Math.min(bottom, navRect?.top ?? bottom) - 8;
      const tooTight =
        r.top - top - 18 < b.height && targetBottom - r.bottom - 18 < b.height;
      if (
        !target.closest(".mobileNav,.desktopNav") &&
        (target !== scrolledTarget.current ||
          (tooTight && performance.now() > scrollSettlesAt.current))
      ) {
        scrolledTarget.current = target;
        if (r.top < top || r.bottom > targetBottom || tooTight) {
          scrollSettlesAt.current = performance.now() + 800;
          const desiredTop = Math.min(
            targetBottom - r.height,
            Math.max(top + b.height + 18, (top + targetBottom - r.height) / 2),
          );
          // Leave enough room for the tip as well as its actual target on short screens.
          window.scrollBy({
            top: r.top - desiredTop,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "instant"
              : "smooth",
          });
          r = target.getBoundingClientRect();
        }
      }
      const aboveSpace = r.top - top - 18;
      const belowSpace = targetBottom - r.bottom - 18;
      const above = aboveSpace >= b.height || aboveSpace > belowSpace;
      const y = Math.max(
        top,
        Math.min(
          bottom - b.height,
          above ? r.top - b.height - 18 : r.bottom + 18,
        ),
      );
      const x = Math.max(
        12,
        Math.min(innerWidth - b.width - 12, r.left + r.width / 2 - b.width / 2),
      );
      const value: Placement = {
        x,
        y,
        above,
        arrow: Math.max(20, Math.min(b.width - 20, r.left + r.width / 2 - x)),
        target: { x: r.x, y: r.y, width: r.width, height: r.height },
        visible: true,
      };
      setPlacement((old) =>
        JSON.stringify(old) === JSON.stringify(value) ? old : value,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new MutationObserver(schedule);
    const main = document.querySelector("main");
    if (main)
      observer.observe(main, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "open"],
      });
    const menu = document.querySelector(".sideMenu");
    if (menu)
      observer.observe(menu, { attributes: true, attributeFilter: ["open"] });
    const resize = new ResizeObserver(schedule);
    if (panel.current) resize.observe(panel.current);
    document.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
    };
  }, [tour, closing, getTarget, language]);
  if (!tour || !step) return null;
  const title: Record<Step, string> = {
    join: "从邀请开始",
    categories: "选一种工作",
    listen: "听一听工作",
    details: "看看工作详情",
    preferences: "按自己的情况选",
    applications: "在这里看回复",
  };
  let description = "";
  if (step === "join")
    description =
      path === "/"
        ? "点您的邀请入口，按页面提示加入。"
        : "按页面提示填写并确认，加入后继续认识各项功能。";
  if (step === "categories")
    description = jobs
      ? "直接点一个分类，下方就会换成这类工作。"
      : "点“找工作”，我们从工作列表开始。";
  if (step === "listen")
    description =
      jobs || detail
        ? "点这个喇叭，就能听这份工作的介绍。再点一次可以暂停。"
        : "先点“找工作”，再试试卡片上的喇叭。";
  if (step === "details")
    description = detail
      ? "这里是工作的时间和地点；看清详情，合适再报名。"
      : jobs
        ? "点“查看工作”，看看工钱、时间和地点；合适再报名。"
        : "点“找工作”，再打开一份工作的详情。";
  if (step === "preferences")
    description =
      path === "/preferences"
        ? "在这里选时间、距离和工作条件，填写后点页面底部保存。"
        : "点“想怎么干”，设置时间、距离和您关心的工作条件。";
  if (step === "applications")
    description =
      path === "/applications"
        ? "“待回复”是在等老板；“老板已同意”后，再查看工作安排。"
        : "点“我的报名”，查看老板有没有回复。";
  if (
    (step === "listen" || step === "details") &&
    jobs &&
    anchor.current?.matches(".resultHeading")
  )
    description = "先换个分类，或清空搜索，再看看工作。";
  return (
    <div
      className="coachLayer"
      data-closing={closing}
      data-paused={paused}
      data-step={step}
      style={{
        visibility: placement?.visible && !paused ? "visible" : "hidden",
      }}
    >
      {placement && (
        <div
          className="coachHighlight"
          aria-hidden="true"
          style={{
            left: placement.target.x - 4,
            top: placement.target.y - 4,
            width: placement.target.width + 8,
            height: placement.target.height + 8,
          }}
        />
      )}
      <aside
        key={`${step}-${path}`}
        ref={panel}
        className="coachPanel"
        role="region"
        aria-label={t("使用教程")}
        data-above={placement?.above}
        style={
          {
            left: placement?.x ?? 12,
            top: placement?.y ?? 12,
            "--coach-arrow": `${placement?.arrow ?? 32}px`,
          } as CSSProperties
        }
      >
        <div className="coachHeading">
          <h2>
            <span>{tour.step + 1} / 5</span>
            {t(title[step])}
          </h2>
          <button type="button" className="coachSkip" onClick={() => dismiss()}>
            {t("跳过")}
          </button>
        </div>
        <p aria-live="polite" aria-atomic="true" key={step}>
          {t(description)}
        </p>
        {step !== "join" && (
          <div className="coachActions">
            {tour.step > 0 && (
              <button
                type="button"
                className="secondary coachPrevious"
                aria-label={t("上一步")}
                onClick={() => move(-1)}
              >
                <Icon name="arrow" />
              </button>
            )}
            <button
              type="button"
              className="primary"
              onClick={() => (tour.step === 4 ? dismiss(true) : move(1))}
            >
              {t(tour.step === 4 ? "我都明白了，开始使用" : "下一步")}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
