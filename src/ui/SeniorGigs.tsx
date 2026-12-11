"use client";
import { parseAppRoute, activeNavPath, jobLink } from "../domain/navigation";
import { useInputModality } from "./useInputModality";
import { displayName } from "./displayName";
import { JobDetail } from "./JobDetail";
import { Settlement } from "./Settlement";
import { ArrivalCard } from "./ArrivalCard";
import { Profile } from "./Profile";
import { EmployerHub } from "./EmployerHub";
import { BecomeEmployer } from "./BecomeEmployer";
import { Community } from "./Community";
import { ApplicationActions } from "./JobActions";
import { matchesJobSearch } from "../domain/search";
import { LanguageToggle, useI18n } from "./I18n";
import { usePageTransition } from "./usePageTransition";
import { transitionView } from "./viewTransition";
import { jobCategories } from "../data/categories";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { brand } from "../config/brand";
import { community } from "../data/mock";
import type { DemoState, Job } from "../domain/types";
import { matchJob, rankJobs } from "../domain/matching";
import { payText, sortByHourlyPay } from "../domain/compensation";
import { PieceworkCalculator } from "./PieceworkCalculator";
import {
  createRepository,
  initialState,
  resolveInvitation,
} from "../services/repository";
import { browserStorage } from "../services/storage";
import { platform } from "../services/platform";
import { applicationLabels, conditions, formatDate } from "./labels";
import { BackLink, Icon, JobCard, MatchList, PageTitle } from "./components";
import { Preferences } from "./Preferences";
import { SideMenu } from "./SideMenu";
import { UsageTutorial } from "./UsageTutorial";
import { InviteQR } from "./InviteQR";
import { Employer } from "./Employer";
import { ImageSlot } from "./ImageSlot";
import { homepageImage } from "../config/imagery";
export function SeniorGigs() {
  useInputModality();
  const { t, language } = useI18n();
  const [repository] = useState(() => createRepository(browserStorage));
  const [state, setState] = useState<DemoState>(initialState);
  const [ready, setReady] = useState(false);
  const [tutorialRequest, setTutorialRequest] = useState(0);
  const [route, setRoute] = useState("/");
  usePageTransition(route, ready, true);
  const [message, setMessage] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("全部工作");
  const [fitOnly, setFitOnly] = useState(false);
  const [sort, setSort] = useState("match");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [resetConfirmed, setResetConfirmed] = useState(false);
  const previousRoute = useRef("/");
  const requestedRoute = useRef("/");
  const listScroll = useRef(0);
  const feedback = useRef<HTMLDivElement>(null);
  const [errorAttempt, setErrorAttempt] = useState(0);
  useEffect(() => {
    if (!errorAttempt) return;
    feedback.current?.focus();
    feedback.current?.scrollIntoView({ block: "center" });
  }, [errorAttempt]);
  useEffect(() => {
    const saved = repository.load();
    setState(saved);
    setStorageWarning(repository.warning());
    const current = platform.route();
    if (current === "/" && saved.user) platform.navigate("/jobs");
    requestedRoute.current = current === "/" && saved.user ? "/jobs" : current;
    setRoute(requestedRoute.current);
    setReady(true);
    return platform.subscribe(() => {
      const next = platform.route();
      if (next === requestedRoute.current) return;
      requestedRoute.current = next;
      transitionView(() => {
        setRoute(next);
        setMessage("");
        setConfirmed(false);
      });
    });
  }, [repository]);
  useLayoutEffect(() => {
    if (!ready) return;
    const previous = previousRoute.current;
    previousRoute.current = route;
    if (route === "/jobs" && previous.startsWith("/jobs/")) {
      const id = parseAppRoute(previous).parts[2];
      window.scrollTo(0, listScroll.current);
      document
        .querySelector<HTMLElement>(
          `.jobHeadingLink[href="#/jobs/${CSS.escape(id)}"]`,
        )
        ?.focus({ preventScroll: true });
      return;
    }
    platform.focusPage();
  }, [route, ready]);
  useEffect(() => {
    if (!ready || route !== "/jobs") return;
    const remember = () => {
      listScroll.current = window.scrollY;
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [route, ready]);
  const run = (action: () => DemoState, destination?: string) => {
    try {
      setState(action());
      setStorageWarning(repository.warning());
      setMessage("");
      if (destination) platform.navigate(destination);
      return true;
    } catch (error) {
      setErrorAttempt((n) => n + 1);
      setMessage(
        error instanceof Error ? error.message : "操作没有完成，请重试。",
      );
      return false;
    }
  };
  const { parts, fromApplications } = parseAppRoute(route);
  const screen = parts[1] || "welcome";
  let routeId = "";
  try {
    routeId = decodeURIComponent(parts[2] ?? "");
  } catch {
    /* Invalid links get a visible error below. */
  }
  const resolvedInvitation = resolveInvitation(routeId, state.invitations);
  const invitation = resolvedInvitation
    ? {
        ...resolvedInvitation,
        inviterName: displayName(resolvedInvitation.inviterName),
      }
    : null;
  const job = state.jobs.find(
    (j) => j.id === routeId && j.status === "Published",
  );
  const application = state.applications.find(
    (a) => a.jobId === routeId && a.userId === state.user?.id,
  );
  const isProtected = [
    "jobs",
    "preferences",
    "applications",
    "invite",
    "profile",
  ].includes(screen);
  const userApplications = state.applications.filter(
    (a) => a.userId === state.user?.id,
  );
  const acceptedJobs = userApplications
    .filter((a) => a.status === "Accepted")
    .map((a) => state.jobs.find((j) => j.id === a.jobId))
    .filter((j): j is Job => !!j)
    .sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
    );
  const bookingExampleJob = [...state.jobs]
    .sort((a, b) => Number(b.id === "shop") - Number(a.id === "shop"))
    .find(
      (j) =>
        j.status === "Published" &&
        !userApplications.some((a) => a.jobId === j.id),
    );
  let jobs = rankJobs(state.jobs, state.preferences).filter(
    (j) =>
      (category === "全部工作" || category === j.category) &&
      matchesJobSearch(
        j,
        search,
        `${t(j.title)} ${j.category === "理货分拣" ? "" : t(j.category)} ${t(j.location)} ${t(j.description)}`,
      ) &&
      (!fitOnly ||
        matchJob(j, state.preferences).every((r) => r.kind === "fit")),
  );
  if (sort === "distance")
    jobs = [...jobs].sort((a, b) => a.distanceKm - b.distanceKm);
  if (sort === "pay") jobs = sortByHourlyPay(jobs);
  const communityMode = screen === "community";
  const employerMode = ["employers", "employer", "become-employer"].includes(
    screen,
  );
  const roleMode = communityMode || employerMode;
  const navItems = communityMode
    ? [
        {
          path: "/community",
          text: "邀请用户",
          shortEnglish: "Invite users",
          icon: "person",
        },
        {
          path: "/community/members",
          text: "用户管理",
          shortEnglish: "Members",
          icon: "applications",
        },
        {
          path: "/jobs",
          text: "返回找工作",
          shortEnglish: "Find work",
          icon: "bag",
        },
      ]
    : employerMode
      ? [
          {
            path: "/employers",
            text: "工作管理",
            shortEnglish: "Manage jobs",
            icon: "applications",
          },
          {
            path: "/employer",
            text: "发布工作",
            shortEnglish: "Post a job",
            icon: "bag",
          },
          {
            path: "/jobs",
            text: "返回找工作",
            shortEnglish: "Find work",
            icon: "person",
          },
        ]
      : [
          { path: "/jobs", text: "找工作", shortEnglish: "Jobs", icon: "bag" },
          {
            path: "/applications",
            text: "我的申请",
            shortEnglish: "Applied",
            icon: "applications",
          },
          {
            path: "/preferences",
            text: "工作偏好",
            shortEnglish: "My needs",
            icon: "preferences",
          },
          {
            path: "/invite",
            text: "邀请朋友",
            shortEnglish: "Invite",
            icon: "invite",
          },
        ];
  const isCurrentNav = (path: string) => activeNavPath(route) === path;
  const applied = (id: string) =>
    userApplications.some((a) => a.jobId === id && a.status !== "Withdrawn");
  const withdraw = (id: string) =>
    run(() => repository.withdrawApplication(id));
  return (
    <div
      className={`appShell ${screen === "jobs" && !routeId ? "listingHome" : ""}`}
    >
      <a
        className="skipLink"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          platform.focusMain();
        }}
      >
        {t("跳到主要内容")}
      </a>
      <header className="siteHeader">
        <SideMenu
          registered={!!state.user}
          onOpenTutorial={() => setTutorialRequest((value) => value + 1)}
        />
        <LanguageToggle />
        {t(
          state.user || roleMode ? (
            <nav className="desktopNav" aria-label={t("主要导航")}>
              {t(
                navItems.map((item) => (
                  <a
                    key={item.path}
                    href={`#${item.path}`}
                    aria-current={isCurrentNav(item.path) ? "page" : undefined}
                  >
                    {t(item.text)}
                  </a>
                )),
              )}
            </nav>
          ) : (
            <span className="headerCaption">
              {t("从熟悉的人，走向新的可能")}
            </span>
          ),
        )}
        <div className="city">
          <Icon name="pin" size={19} />
          {t(brand.city)}
        </div>
      </header>
      {t(
        storageWarning && (
          <p className="storageWarning" role="status">
            {t(storageWarning)}
          </p>
        ),
      )}
      <UsageTutorial
        ready={ready}
        request={tutorialRequest}
        registered={!!state.user}
        route={route}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className={`mainContent ${screen === "welcome" ? "welcomeMain" : ""} ${screen === "jobs" && !routeId ? "jobsMain" : ""}`}
      >
        {t(
          message && (
            <div ref={feedback} tabIndex={-1} className="feedback" role="alert">
              <p>{t(message)}</p>
              <button onClick={() => setMessage("")} aria-label={t("关闭提示")}>
                ×
              </button>
            </div>
          ),
        )}
        {t(
          !ready ? (
            <div className="loading" role="status">
              {t("正在准备您的演示…")}
            </div>
          ) : isProtected && !state.user ? (
            <div className="narrow">
              <PageTitle title={t("先从一份邀请开始")}>
                {t("通过熟人或社区邀请加入后，就能浏览全部演示岗位。")}
              </PageTitle>
              <a className="primary" href="#/">
                {t("查看两种邀请入口 →")}
              </a>
            </div>
          ) : (
            <>
              {t(
                screen === "welcome" && (
                  <>
                    <section className="welcomeHero">
                      <div>
                        <h1 tabIndex={-1}>
                          {t("生活有自己的节奏，")}
                          <br />
                          {t("工作也可以。")}
                        </h1>
                        <p className="heroCopy">
                          {t("从一份熟人的邀请开始，")}
                          {language === "zh" ? <br /> : " "}
                          {t("找到时间、距离和工作方式都合适的零工。")}
                        </p>
                      </div>
                      <ImageSlot
                        asset={homepageImage}
                        className="welcomePhoto"
                        wide
                      />
                    </section>
                    <section className="entrySection">
                      <div className="sectionHeading">
                        <div>
                          <h2>{t("是谁邀请您来的？")}</h2>
                        </div>
                      </div>
                      <div className="entryGrid">
                        <a
                          className="entryCard"
                          href="#/invitation/friend-demo"
                        >
                          <span className="entryIcon">
                            <Icon name="person" size={32} />
                          </span>
                          <div>
                            <h3>{t("朋友或熟人邀请")}</h3>
                            <p>{t("王阿姨想邀请您，一起看看附近的工作。")}</p>
                            <span className="textLink">
                              <Icon name="arrow" size={20} />
                            </span>
                          </div>
                        </a>
                        <a
                          className="entryCard"
                          href="#/invitation/community-demo"
                        >
                          <span className="entryIcon clay">
                            <Icon name="community" size={32} />
                          </span>
                          <div>
                            <h3>{t("社区工作人员邀请")}</h3>
                            <p>{t("由邻里桥社区服务站，陪您迈出第一步。")}</p>
                            <span className="textLink">
                              <Icon name="arrow" size={20} />
                            </span>
                          </div>
                        </a>
                      </div>
                      <p className="hint">
                        {t(
                          "仅通过熟人或授权社区邀请加入。以上邀请人与社区均为虚构演示。",
                        )}
                      </p>
                      <div className="employerEntry">
                        <div>
                          <strong>{t("我是雇主，想找人帮忙")}</strong>
                        </div>
                        <a href="#/employers" className="secondary">
                          {t("进入雇主渠道")}
                        </a>
                      </div>
                    </section>
                  </>
                ),
              )}
              {t(
                (screen === "invitation" || screen === "register") && (
                  <div className="narrow">
                    <BackLink href="#/">{t("返回邀请入口")}</BackLink>
                    {t(
                      !invitation ? (
                        <>
                          <PageTitle title={t("这份邀请暂时无法使用")}>
                            {t(
                              "链接可能不完整。请返回选择熟人或社区演示邀请。",
                            )}
                          </PageTitle>
                          <a className="primary" href="#/">
                            {t("重新选择邀请")}
                          </a>
                        </>
                      ) : screen === "register" && state.user ? (
                        <>
                          <PageTitle title={t("您已经加入了")}>
                            {t("当前演示用户为")}
                            {t(displayName(state.user.name))}
                            {t("。两种邀请方式拥有相同的求职权限。")}
                          </PageTitle>
                          <a className="primary" href="#/jobs">
                            {t("继续找工作")}
                          </a>
                        </>
                      ) : (
                        <>
                          <PageTitle
                            eyebrow={t(
                              screen === "register"
                                ? "加入平台"
                                : "一份给您的邀请",
                            )}
                            title={t(
                              screen === "register"
                                ? "我们该怎么称呼您？"
                                : invitation.kind === "person"
                                  ? `${invitation.inviterName} 邀请您加入`
                                  : "社区陪您一起开始",
                            )}
                          >
                            {t(
                              invitation.kind === "person"
                                ? "熟人介绍，让第一步更熟悉。"
                                : `${community.name} · ${invitation.inviterName} 协助邀请`,
                            )}
                          </PageTitle>
                          {t(
                            screen === "invitation" ? (
                              <>
                                <section className="invitationPanel">
                                  <span className="largeIcon">
                                    <Icon
                                      name={
                                        invitation.kind === "person"
                                          ? "person"
                                          : "community"
                                      }
                                      size={40}
                                    />
                                  </span>
                                  <p className="quote">
                                    {t("“有空的时候，找一份合适的工作。")}
                                    <br />
                                    {t("我们一起看看吧。”")}
                                  </p>
                                  <p>
                                    {t(invitation.inviterName)} ·{t(" ")}
                                    {t(
                                      invitation.kind === "person"
                                        ? "虚构熟人"
                                        : "虚构社区工作人员",
                                    )}
                                  </p>
                                </section>
                                <section className="panel">
                                  <h2>{t("加入后，您可以")}</h2>
                                  <ul className="plainList">
                                    <li>{t("浏览全部公开可申请的演示工作")}</li>
                                    <li>
                                      {t("按自己的时间和工作条件寻找机会")}
                                    </li>
                                    <li>
                                      {t("先看清工作要求，再决定是否申请")}
                                    </li>
                                  </ul>
                                </section>

                                <a
                                  className="primary fullWidth"
                                  href={`#/register/${encodeURIComponent(routeId)}`}
                                >
                                  {t("接受邀请，开始登记 →")}
                                </a>
                              </>
                            ) : (
                              <form
                                className="formPanel"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  run(
                                    () =>
                                      repository.register(
                                        routeId,
                                        name,
                                        consent,
                                      ),
                                    "/preferences",
                                  );
                                }}
                              >
                                <p className="invitedBy">
                                  <Icon name="person" size={20} />
                                  {t("邀请来自：")}
                                  {t(invitation.inviterName)}
                                  {t(
                                    invitation.kind === "community"
                                      ? " · 邻里桥社区"
                                      : "",
                                  )}
                                </p>
                                <label>
                                  {t("您的称呼")}
                                  <input
                                    autoComplete="nickname"
                                    required
                                    maxLength={24}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder={t("例如：林阿姨（可用化名）")}
                                  />
                                </label>

                                <label className="checkRow consent">
                                  <input
                                    type="checkbox"
                                    required
                                    checked={consent}
                                    onChange={(e) =>
                                      setConsent(e.target.checked)
                                    }
                                  />
                                  <span>
                                    {t("我同意参加演示，知道岗位均为虚构。")}
                                    <small>
                                      {t(
                                        "如由亲友或社区人员协助，请先取得本人同意。",
                                      )}
                                    </small>
                                  </span>
                                </label>
                                <button className="primary fullWidth">
                                  {t("继续 →")}
                                </button>
                              </form>
                            ),
                          )}
                        </>
                      ),
                    )}
                  </div>
                ),
              )}
              {screen === "profile" && state.user && (
                <Profile
                  key={state.user.id}
                  user={state.user}
                  onboarding={routeId === "setup"}
                  save={(profileName, profile) =>
                    run(
                      () => repository.saveProfile(profileName, profile),
                      routeId === "setup" ? "/preferences" : "/jobs",
                    )
                  }
                />
              )}
              {screen === "community" && (
                <Community
                  key={routeId}
                  members={state.communityMembers ?? []}
                  section={routeId}
                  registered={!!state.user}
                  create={(memberName, note) => {
                    let id: string | null = null;
                    run(() => {
                      const next = repository.createCommunityInvite(
                        memberName,
                        note,
                      );
                      id = next.communityMembers![0].id;
                      return next;
                    });
                    return id;
                  }}
                  update={(id, memberName, note) =>
                    run(() =>
                      repository.updateCommunityMember(id, memberName, note),
                    )
                  }
                  archive={(id, archived) =>
                    run(() => repository.archiveCommunityMember(id, archived))
                  }
                />
              )}
              {screen === "employers" && (
                <EmployerHub
                  jobs={state.jobs}
                  registered={!!state.user}
                  preferences={state.preferences}
                  jobId={routeId}
                  account={state.employerAccount}
                />
              )}
              {screen === "become-employer" && (
                <BecomeEmployer
                  account={state.employerAccount}
                  save={(value) =>
                    run(
                      () => repository.saveEmployerAccount(value),
                      "/employers",
                    )
                  }
                />
              )}
              {t(
                screen === "preferences" && (
                  <Preferences
                    key={state.user?.id}
                    initial={state.preferences}
                    save={(p) =>
                      run(() => repository.savePreferences(p), "/jobs")
                    }
                  />
                ),
              )}
              {t(
                screen === "jobs" && !routeId && (
                  <>
                    <section
                      className="homeHero"
                      aria-labelledby="job-home-title"
                    >
                      <h1 id="job-home-title">
                        {language === "en" ? (
                          <>
                            <span className="findLine">Find</span>
                            <span className="workLine">Work</span>
                          </>
                        ) : (
                          t("找工作")
                        )}
                      </h1>
                      <ImageSlot
                        asset={homepageImage}
                        className="homepageImage"
                        wide
                      />
                      <label className="searchField homeSearch">
                        <span className="srOnly">{t("搜索工作或地点")}</span>
                        <Icon name="search" size={24} />
                        <input
                          type="search"
                          placeholder={t("搜索工作")}
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                      </label>
                    </section>
                    {acceptedJobs.length > 0 && (
                      <div className="upcomingWork">
                        <h2>{t("已确认的工作")}</h2>
                        {acceptedJobs.map((j) => (
                          <ArrivalCard key={j.id} job={j} compact />
                        ))}
                      </div>
                    )}
                    <div className="listingLayout">
                      <aside className="preferenceSidebar">
                        <div className="asideHeading">
                          <Icon name="preferences" />
                          <h2>{t("按您的节奏")}</h2>
                        </div>
                        <ul>
                          <li>
                            <span>{t("每次时长")}</span>
                            <strong>
                              ≤ {t(state.preferences.maxHours)}
                              {t("小时")}
                            </strong>
                          </li>
                          <li>
                            <span>{t("通勤距离")}</span>
                            <strong>
                              <>
                                ≤ {t(state.preferences.maxDistanceKm)}
                                {t("公里")}
                              </>
                            </strong>
                          </li>
                          <li>
                            <span>{t("连续站立")}</span>
                            <strong>
                              ≤ {t(state.preferences.maxStandingMinutes)}
                              {t("分钟")}
                            </strong>
                          </li>
                          <li>
                            <span>{t("搬运重量")}</span>
                            <strong>
                              ≤ {t(state.preferences.maxLiftKg)}
                              {t("公斤")}
                            </strong>
                          </li>
                        </ul>
                        <div className="tags">
                          {t(
                            state.preferences.wantsSeated && (
                              <span>{t("希望能坐着")}</span>
                            ),
                          )}
                          {t(
                            state.preferences.avoidsStairs && (
                              <span>{t("尽量不爬楼梯")}</span>
                            ),
                          )}
                        </div>
                        <a className="secondary fullWidth" href="#/preferences">
                          {t("调整我的偏好")}
                        </a>
                      </aside>
                      <section
                        aria-label={t("工作列表")}
                        className="jobListSection"
                      >
                        <div className="filterRow" aria-label={t("工作类别")}>
                          {t(
                            ["全部工作", ...jobCategories].map((value) => (
                              <button
                                className={`filterChip ${category === value ? "active" : ""}`}
                                aria-pressed={category === value}
                                onClick={() => {
                                  if (value !== category)
                                    transitionView(
                                      () => setCategory(value),
                                      "filter",
                                    );
                                }}
                                key={value}
                              >
                                <span className="categoryLabel">
                                  {t(value)}
                                </span>
                              </button>
                            )),
                          )}
                        </div>
                        {t(
                          sort === "pay" && (
                            <p className="hint">
                              {t(
                                "计件工作的收入随数量变化，不参与时薪比较，列在按次工作之后。",
                              )}
                            </p>
                          ),
                        )}
                        <div className="resultHeading">
                          <p role="status">
                            {t("找到")}
                            <strong>{t(jobs.length)}</strong>
                            {t("份工作")}
                          </p>
                          <details className="listingOptions">
                            <summary>
                              {t("排序与筛选")}
                              {(fitOnly || sort !== "match") && (
                                <span className="filterApplied">
                                  {t(
                                    sort === "distance"
                                      ? "离家近的在前"
                                      : sort === "pay"
                                        ? "按次时薪高的在前"
                                        : "符合想法的在前",
                                  )}
                                  {fitOnly && (
                                    <span>{t("只看全部符合的")}</span>
                                  )}
                                </span>
                              )}
                            </summary>
                            <label className="sortField">
                              <span>{t("工作排序")}</span>
                              <select
                                aria-label={t("工作排序")}
                                value={sort}
                                onChange={(e) => setSort(e.target.value)}
                              >
                                <option value="match">
                                  {t("符合偏好优先")}
                                </option>
                                <option value="distance">
                                  {t("距离由近到远")}
                                </option>
                                <option value="pay">
                                  {t("按次折算时薪优先")}
                                </option>
                              </select>
                            </label>
                            <label className="compareCheck">
                              <input
                                type="checkbox"
                                checked={fitOnly}
                                onChange={(e) => setFitOnly(e.target.checked)}
                              />
                              {t("只看全部符合的")}
                            </label>
                            {(fitOnly || sort !== "match") && (
                              <button
                                className="textLink resetSort"
                                onClick={() => {
                                  setSort("match");
                                  setFitOnly(false);
                                }}
                              >
                                {t("恢复默认排序与筛选")}
                              </button>
                            )}
                          </details>
                          {fitOnly && <span>{t("只看全部符合的")}</span>}
                        </div>
                        {t(
                          jobs.length ? (
                            <div className="jobGrid">
                              {t(
                                jobs.map((j) => (
                                  <JobCard
                                    key={j.id}
                                    job={j}
                                    preferences={state.preferences}
                                    applied={applied(j.id)}
                                    accepted={userApplications.some(
                                      (a) =>
                                        a.jobId === j.id &&
                                        a.status === "Accepted",
                                    )}
                                  />
                                )),
                              )}
                            </div>
                          ) : (
                            <div className="emptyState">
                              <Icon name="leaf" size={40} />
                              <h2>{t("这次没有找到相应工作")}</h2>
                              <p>
                                {t(
                                  "试试其他关键词，或放宽筛选。您的偏好不会被改变。",
                                )}
                              </p>
                              <button
                                className="secondary"
                                onClick={() => {
                                  setSearch("");
                                  setCategory("全部工作");
                                  setFitOnly(false);
                                }}
                              >
                                {t("清除筛选，查看全部")}
                              </button>
                            </div>
                          ),
                        )}
                        {jobs.length > 0 && (
                          <hr
                            className="jobListEnd"
                            aria-label={t("工作列表结束")}
                          />
                        )}
                      </section>
                    </div>
                  </>
                ),
              )}
              {t(
                screen === "jobs" &&
                  routeId &&
                  (!job ? (
                    <div className="narrow">
                      <BackLink />
                      <PageTitle title={t("这份工作暂不可查看")}>
                        {t("岗位不存在，或尚未完成模拟平台审核。")}
                      </PageTitle>
                    </div>
                  ) : parts[3] === "confirm" ? (
                    <div className="narrow">
                      <BackLink href={jobLink(job.id, "", fromApplications)}>
                        {t("返回工作详情")}
                      </BackLink>
                      <PageTitle
                        eyebrow={t("申请工作 · 最后确认")}
                        title={t("这份工作，您想试一试吗？")}
                      >
                        {t("提交只是表达申请意愿，还需要等待雇主确认。")}
                      </PageTitle>
                      <JobCard
                        job={job}
                        preferences={state.preferences}
                        preview
                        confirmation
                      />
                      {matchJob(job, state.preferences).some(
                        (r) => r.kind !== "fit",
                      ) && (
                        <section className="panel confirmationConditions">
                          <h2>{t("这些条件，请再确认")}</h2>
                          <MatchList
                            complete
                            reasons={matchJob(job, state.preferences).filter(
                              (r) => r.kind === "caution",
                            )}
                          />
                          {matchJob(job, state.preferences).some(
                            (r) => r.kind === "unknown",
                          ) && (
                            <>
                              <h3>{t("还没有说明")}</h3>
                              <MatchList
                                complete
                                reasons={matchJob(
                                  job,
                                  state.preferences,
                                ).filter((r) => r.kind === "unknown")}
                              />
                              <p className="hint">
                                {t("这些条件尚未确认，不能当作已经符合。")}
                              </p>
                            </>
                          )}
                        </section>
                      )}
                      <Settlement job={job} />
                      <PieceworkCalculator key={job.id} job={job} />
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          run(
                            () => repository.apply(job.id, confirmed),
                            `/jobs/${job.id}/success`,
                          );
                        }}
                      >
                        <label className="checkRow consent">
                          <input
                            type="checkbox"
                            required
                            checked={confirmed}
                            onChange={(e) => setConfirmed(e.target.checked)}
                          />
                          <span>
                            {t(
                              "我已查看工作时间、报酬及条件，愿意提交模拟申请。",
                            )}
                          </span>
                        </label>
                        <button className="primary fullWidth">
                          {t("确认提交模拟申请")}
                        </button>
                      </form>
                    </div>
                  ) : parts[3] === "success" && application ? (
                    <div className="narrow successPage">
                      <span className="successIcon">
                        <Icon name="check" size={40} />
                      </span>
                      <PageTitle
                        eyebrow={t("申请进度")}
                        title={t(applicationLabels[application.status])}
                      >
                        {t("您的申请已记录在此浏览器中。")}
                        <br />
                        {t(
                          application.status === "Accepted"
                            ? "雇主已接受模拟申请，请查看到岗安排。"
                            : application.status === "Withdrawn"
                              ? "已撤回，不用去上工。"
                              : "提交申请不等于已经获得工作。",
                        )}
                      </PageTitle>
                      {application.status === "Accepted" && (
                        <ArrivalCard job={job} />
                      )}
                      <section className="panel">
                        <h2>{t(job.title)}</h2>
                        <p>
                          {t(formatDate(job.date))} · {t(job.startTime)}–
                          {t(job.endTime)} ·{t(" ")}
                          {t(payText(job))}
                        </p>
                        {application.status !== "Withdrawn" && (
                          <ol className="timeline">
                            {t(
                              (
                                ["Submitted", "Waiting", "Accepted"] as const
                              ).map((status, i) => (
                                <li
                                  className={
                                    [
                                      "Submitted",
                                      "Waiting",
                                      "Accepted",
                                    ].indexOf(application.status) >= i
                                      ? "complete"
                                      : ""
                                  }
                                  key={status}
                                >
                                  <span>{t(i + 1)}</span>
                                  {t(applicationLabels[status])}
                                </li>
                              )),
                            )}
                          </ol>
                        )}
                        <ApplicationActions
                          job={job}
                          application={application}
                          withdraw={withdraw}
                        />
                      </section>
                      <a className="primary fullWidth" href="#/applications">
                        {t("查看我的申请")}
                      </a>
                      <a className="backLink" href="#/jobs">
                        {t("继续看看其他工作 →")}
                      </a>
                    </div>
                  ) : (
                    <JobDetail
                      key={job.id}
                      job={job}
                      preferences={state.preferences}
                      application={application}
                      fromApplications={fromApplications}
                    />
                  )),
              )}
              {t(
                screen === "applications" && (
                  <div className="narrow wide applicationsPage">
                    <PageTitle title={t("我的申请")} />
                    {!acceptedJobs.length && bookingExampleJob && (
                      <ArrivalCard job={bookingExampleJob} booking example />
                    )}
                    {t(
                      userApplications.length ? (
                        <div className="applicationList">
                          {t(
                            [...userApplications]
                              .sort(
                                (a, b) =>
                                  Number(b.status === "Accepted") -
                                  Number(a.status === "Accepted"),
                              )
                              .map((a) => {
                                const j = state.jobs.find(
                                  (j) => j.id === a.jobId,
                                );
                                if (j && a.status === "Accepted")
                                  return (
                                    <div key={a.id}>
                                      <ArrivalCard job={j} booking />
                                      <ApplicationActions
                                        job={j}
                                        application={a}
                                        withdraw={withdraw}
                                      />
                                    </div>
                                  );
                                return j ? (
                                  <article
                                    className="applicationCard"
                                    key={a.id}
                                  >
                                    <div className="row">
                                      <span
                                        className={`statusBadge ${a.status === "Accepted" ? "accepted" : ""}`}
                                      >
                                        {t(applicationLabels[a.status])}
                                      </span>
                                    </div>
                                    <h2>
                                      <a href={jobLink(j.id, "", true)}>
                                        {t(j.title)}
                                      </a>
                                    </h2>
                                    <p className="applicationPay">
                                      {t(payText(j))}
                                    </p>
                                    <p className="applicationSchedule">
                                      <strong>{t(formatDate(j.date))}</strong>
                                      <strong>
                                        {t(j.startTime)}–{t(j.endTime)}
                                      </strong>
                                    </p>
                                    <p className="applicationLocation">
                                      <Icon name="pin" size={19} />
                                      {t(j.location)}
                                    </p>
                                    {(a.status === "Submitted" ||
                                      a.status === "Waiting") && (
                                      <a
                                        className="textLink applicationProgress"
                                        href={jobLink(j.id, "success", true)}
                                      >
                                        {t("查看报名进度")}
                                        <Icon name="arrow" size={18} />
                                      </a>
                                    )}
                                    <ApplicationActions
                                      job={j}
                                      application={a}
                                      withdraw={withdraw}
                                      compact
                                    />
                                  </article>
                                ) : null;
                              }),
                          )}
                        </div>
                      ) : (
                        <div className="emptyState">
                          <Icon name="bag" size={44} />
                          <h2>{t("还没有申请记录")}</h2>
                          <p>{t("先看看工作条件，遇到合适的再申请。")}</p>
                          <a className="primary" href="#/jobs">
                            {t("去看看工作 →")}
                          </a>
                        </div>
                      ),
                    )}
                  </div>
                ),
              )}
              {t(
                screen === "invite" && state.user && (
                  <InviteQR
                    name={displayName(state.user.name)}
                    photo={state.user.profile?.photo}
                  />
                ),
              )}
              {t(
                screen === "employer" && (
                  <Employer
                    account={state.employerAccount}
                    key={routeId || "continue"}
                    draftId={routeId}
                    jobs={state.jobs}
                    preferences={state.preferences}
                    save={(j) => run(() => repository.saveDraft(j))}
                    submit={(id) => {
                      const success = run(
                        () => repository.submitJob(id),
                        "/employers",
                      );
                      if (success)
                        setMessage("岗位已提交，正在等待模拟平台审核。");
                      return success;
                    }}
                  />
                ),
              )}
              {t(
                screen === "demo" && (
                  <div className="narrow wide">
                    <BackLink href={state.user ? "#/jobs" : "#/"}>
                      {t("返回产品体验")}
                    </BackLink>
                    <PageTitle
                      eyebrow={t("Demo only · 课堂演示工具")}
                      title={t("换一个角色，看看机制")}
                    ></PageTitle>
                    <div className="demoGrid">
                      <a className="entryCard" href="#/invitation/friend-demo">
                        <Icon name="person" />
                        <div>
                          <h2>{t("熟人邀请流程")}</h2>
                          <p>{t("王阿姨的邀请 → 本人同意 → 工作偏好")}</p>
                        </div>
                      </a>
                      <a
                        className="entryCard"
                        href="#/invitation/community-demo"
                      >
                        <Icon name="community" />
                        <div>
                          <h2>{t("社区邀请流程")}</h2>
                          <p>{t("社区工作人员协助 → 本人同意 → 同等权限")}</p>
                        </div>
                      </a>
                      <a className="entryCard" href="#/jobs">
                        <Icon name="bag" />
                        <div>
                          <h2>{t("求职者体验")}</h2>
                          <p>
                            {t(
                              state.user
                                ? `您好，${displayName(state.user.name)}`
                                : "需要先完成一条邀请注册流程",
                            )}
                          </p>
                        </div>
                      </a>
                      <a className="entryCard" href="#/employer">
                        <Icon name="box" />
                        <div>
                          <h2>{t("雇主发布流程")}</h2>
                          <p>
                            {t("已模拟审核的虚构企业 → 结构化条件 → 待审核")}
                          </p>
                        </div>
                      </a>
                    </div>
                    <section className="panel">
                      <h2>{t("模拟平台审核")}</h2>
                      <p className="hint">
                        {t("只有审核后，岗位才会出现在求职列表中。")}
                      </p>
                      {t(
                        state.jobs.filter((j) => j.status === "PendingReview")
                          .length ? (
                          state.jobs
                            .filter((j) => j.status === "PendingReview")
                            .map((j) => (
                              <div className="reviewRow" key={j.id}>
                                <div>
                                  <strong>{t(j.title)}</strong>
                                  <p>
                                    {t("待平台审核 ·")}
                                    {t(payText(j))} · {t(j.hours)}
                                    {t("小时")}
                                  </p>
                                  <details>
                                    <summary>
                                      {t("检查提交的工作信息与条件")}
                                    </summary>
                                    <p>{t(j.description)}</p>
                                    <p>
                                      {t(j.location)} · {t(j.date)} ·{" "}
                                      {t(j.startTime)}–{t(j.endTime)}
                                    </p>
                                    <dl className="conditionGrid">
                                      {conditions(j.requirements).map(
                                        ([label, value]) => (
                                          <div key={label}>
                                            <dt>{t(label)}</dt>
                                            <dd>{t(value)}</dd>
                                          </div>
                                        ),
                                      )}
                                    </dl>
                                  </details>
                                </div>
                                <button
                                  className="secondary"
                                  onClick={() =>
                                    run(() => repository.approveJob(j.id))
                                  }
                                >
                                  {t("模拟通过并发布")}
                                </button>
                              </div>
                            ))
                        ) : (
                          <p>{t("目前没有待审核岗位。")}</p>
                        ),
                      )}
                    </section>
                    <section className="panel">
                      <h2>{t("模拟雇主回复")}</h2>

                      {t(
                        userApplications.length ? (
                          userApplications.map((a) => (
                            <div className="reviewRow" key={a.id}>
                              <div>
                                <strong>
                                  {t(
                                    state.jobs.find((j) => j.id === a.jobId)
                                      ?.title,
                                  )}
                                </strong>
                                <p>{t(applicationLabels[a.status])}</p>
                              </div>
                              {t(
                                (a.status === "Submitted" ||
                                  a.status === "Waiting") && (
                                  <button
                                    className="secondary"
                                    onClick={() =>
                                      run(() =>
                                        repository.advanceApplication(a.id),
                                      )
                                    }
                                  >
                                    {t(
                                      a.status === "Submitted"
                                        ? "模拟进入等待确认"
                                        : "模拟雇主接受",
                                    )}
                                  </button>
                                ),
                              )}
                            </div>
                          ))
                        ) : (
                          <p>{t("当前用户还没有提交申请。")}</p>
                        ),
                      )}
                    </section>
                    <section className="panel resetPanel">
                      <h2>{t("从头演示")}</h2>
                      <p>
                        {t(
                          "清空本 Demo 的称呼、偏好、申请和新增岗位，恢复 20 条初始示例。不会影响其他网站。",
                        )}
                      </p>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (
                            resetConfirmed &&
                            run(() => repository.reset(), "/")
                          ) {
                            setName("");
                            setConsent(false);
                            setResetConfirmed(false);
                            setSearch("");
                            setCategory("全部工作");
                            setFitOnly(false);
                          }
                        }}
                      >
                        <label className="checkRow">
                          <input
                            type="checkbox"
                            required
                            checked={resetConfirmed}
                            onChange={(e) =>
                              setResetConfirmed(e.target.checked)
                            }
                          />
                          {t("我确认清空本浏览器中的 Demo 记录")}
                        </label>
                        <button className="secondary danger">
                          {t("确认重置演示")}
                        </button>
                      </form>
                    </section>
                  </div>
                ),
              )}
              {t(
                ![
                  "welcome",
                  "invitation",
                  "register",
                  "preferences",
                  "profile",
                  "employers",
                  "become-employer",
                  "community",
                  "jobs",
                  "applications",
                  "invite",
                  "employer",
                  "demo",
                ].includes(screen) && (
                  <div className="narrow">
                    <PageTitle title={t("没有找到这个页面")} />
                    <a className="primary" href={state.user ? "#/jobs" : "#/"}>
                      {t("回到首页")}
                    </a>
                  </div>
                ),
              )}
            </>
          ),
        )}
      </main>

      {t(
        (state.user || roleMode) && (
          <nav
            className={`mobileNav ${roleMode ? "roleNav" : ""}`}
            aria-label={t("手机主要导航")}
          >
            {t(
              navItems.map((item) => (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  aria-current={isCurrentNav(item.path) ? "page" : undefined}
                >
                  <Icon name={item.icon} size={23} />
                  <span>
                    {language === "en" ? item.shortEnglish : t(item.text)}
                  </span>
                </a>
              )),
            )}
          </nav>
        ),
      )}
    </div>
  );
}
