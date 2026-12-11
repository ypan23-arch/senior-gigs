import { useEffect, useRef, useState } from "react";
import { AnimatedDialog } from "./AnimatedDialog";
import { transitionView } from "./viewTransition";
import type { Job } from "../domain/types";
import { useI18n } from "./I18n";
import { Icon } from "./components";
import { jobLink } from "../domain/navigation";
import { payText } from "../domain/compensation";
import { arrivalPhase } from "../domain/arrival";
import { JobMap, MapCredits } from "./JobMap";
import { directionsUrl } from "../config/maps";

export function ArrivalCard({
  job,
  compact = false,
  booking = false,
  example = false,
}: {
  job: Job;
  compact?: boolean;
  booking?: boolean;
  example?: boolean;
}) {
  const { language, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("walk");
  const [now, setNow] = useState(() => Date.now());
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const close = () => setOpen(false);
  const phase = arrivalPhase(job, now);
  const date = new Date(
    `${job.date}T${job.startTime}:00+08:00`,
  ).toLocaleDateString(language === "zh" ? "zh-CN" : "en-GB", {
    timeZone: "Asia/Shanghai",
    year: booking ? undefined : "numeric",
    month: "short",
    day: "numeric",
    weekday: "short",
  });
  return (
    <section
      className={`arrivalCard ${compact ? "compactArrival" : ""} ${booking ? "bookingCard" : ""}`}
      aria-label={t(booking && !example ? "老板已同意" : "到岗提醒")}
    >
      {booking ? (
        <>
          <JobMap
            key={job.id}
            jobId={job.id}
            location={job.location}
            showCredits={false}
          />
          <div className="bookingBody">
            <p className="bookingDate">{date}</p>
            <p className="bookingTime">
              {job.startTime}
              <span>–{job.endTime}</span>
            </p>
            <h2>{t(job.title)}</h2>
            <p className="bookingLocation">
              <Icon name="pin" size={20} />
              {t(job.location)}
            </p>
            <p className="bookingPay">{t(payText(job))}</p>
            <a className="primary fullWidth" href={jobLink(job.id, "", true)}>
              {t("查看工作")}
              <Icon name="arrow" size={20} />
            </a>
            <MapCredits jobId={job.id} />
          </div>
        </>
      ) : (
        <>
          <div className="arrivalHeading">
            <span className="statusBadge accepted">{t("已通过 · 模拟")}</span>
            <strong>
              {t(
                phase === "past"
                  ? "工作时段已过"
                  : phase === "started"
                    ? "已到开工时间"
                    : "到岗提醒",
              )}
            </strong>
          </div>
          <h2>{t(job.title)}</h2>
          <div className="arrivalTime">
            <Icon name="clock" size={28} />
            <div>
              <p>{date}</p>
              <strong>
                {job.startTime} {t("到场")}
              </strong>
              <p>
                {t("工作时段")} {job.startTime}–{job.endTime} · {t("北京时间")}
              </p>
            </div>
          </div>
          <dl className="arrivalFacts">
            <div>
              <dt>{t("去哪里")}</dt>
              <dd>
                {t(job.location)}
                <small>{t("具体门牌和集合点待雇主确认")}</small>
              </dd>
            </div>
            <div>
              <dt>{t("做什么")}</dt>
              <dd>{t(job.description)}</dd>
            </div>
          </dl>
          {!compact && (
            <details className="arrivalPreparation">
              <summary>{t("出发前确认")}</summary>
              <p>
                {t(job.requirements.other ?? "其他条件未说明，请先问雇主。")}
              </p>
              <p>{t("确认集合点、现场联系人和携带物品。")}</p>
            </details>
          )}
          <div className="arrivalActions">
            <button
              ref={trigger}
              type="button"
              className="primary"
              onClick={() => setOpen(true)}
            >
              <Icon name="pin" size={20} />
              {t("查看路线")}
            </button>
            <a className="textLink" href={`#/jobs/${job.id}/success`}>
              {t("查看到岗详情")}
            </a>
          </div>
        </>
      )}
      <AnimatedDialog
        open={open}
        onRequestClose={close}
        className="routeDialog"
        aria-label={t("路线预览")}
      >
        <div className="drawerHeading">
          <h2>{t("路线预览")}</h2>
          <button
            type="button"
            className="secondary"
            aria-label={t("关闭路线预览")}
            onClick={close}
          >
            ×
          </button>
        </div>

        {open && (
          <JobMap
            key={job.id}
            jobId={job.id}
            location={job.location}
            mode={mode}
          />
        )}
        <div className="routeModes" role="group" aria-label={t("出行方式")}>
          {[
            ["walk", "步行"],
            ["transit", "公交"],
            ["drive", "驾车"],
          ].map(([key, label]) => (
            <button
              type="button"
              className={`filterChip ${mode === key ? "active" : ""}`}
              aria-pressed={mode === key}
              onClick={() => transitionView(() => setMode(key), "step")}
              key={key}
            >
              {t(label)}
            </button>
          ))}
        </div>
        <dl className="arrivalFacts">
          <div>
            <dt>{t("出发地")}</dt>
            <dd>{t("住处")}</dd>
          </div>
          <div>
            <dt>{t("目的地")}</dt>
            <dd>{t(job.location)}</dd>
          </div>
        </dl>
        <a
          className="primary fullWidth"
          href={directionsUrl(job.id, job.location, mode)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("打开地图路线")}
          <Icon name="arrow" size={20} />
        </a>

        <button type="button" className="secondary fullWidth" onClick={close}>
          {t("返回到岗提醒")}
        </button>
      </AnimatedDialog>
    </section>
  );
}
