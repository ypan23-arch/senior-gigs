import { useI18n } from "./I18n";
import type { Job, MatchReason, UserWorkPreferences } from "../domain/types";
import { employers } from "../data/mock";
import { matchJob } from "../domain/matching";
import { displayConditions } from "../domain/displayConditions";
import { formatDate, dayLabels } from "./labels";
import { payUnit } from "../domain/compensation";
import { JobSpeech } from "./JobSpeech";
import { logoPaths } from "../brand/logo";
import { S833Icon, hasS833Icon } from "./S833Icon";
export function Mark() {
  return (
    <svg viewBox="120 60 760 864" fill="#000000" aria-hidden="true">
      {logoPaths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
function CategoryArtwork({ category }: { category: string }) {
  const icons: Record<string, string> = {
    农产加工: "leaf",
    纺织手工: "scissors",
    餐饮帮工: "plate",
    保洁家政: "broom",
    门店理货: "shelves",
    包装分拣: "box",
    理货分拣: "box",
  };
  return (
    <span className="jobIcon">
      <Icon name={icons[category] ?? "bag"} size={27} />
    </span>
  );
}
export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const { t } = useI18n();
  if (hasS833Icon(name)) return <S833Icon name={name} size={size} />;
  const paths: Record<string, React.ReactNode> = {
    speaker: (
      <>
        <path d="M11 4 6 8H3v8h3l5 4V4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
      </>
    ),
    pause: (
      <>
        <path d="M8 5v14M16 5v14" strokeWidth="3" />
      </>
    ),
    scissors: (
      <>
        <circle cx="6" cy="17" r="3" />
        <circle cx="17" cy="17" r="3" />
        <path d="m8 15 10-12M15 15 5 3" />
      </>
    ),
    plate: (
      <>
        <circle cx="15" cy="12" r="7" />
        <path d="M3 3v18M1 3v5c0 3 4 3 4 0V3" />
      </>
    ),
    broom: (
      <>
        <path d="m17 3-6 10M8 12l8 5-5 5-8-5 5-5ZM7 16l-1 3m5-1-2 3" />
      </>
    ),
    shelves: (
      <>
        <path d="M3 3v18M21 3v18M3 12h18M3 21h18" />
        <rect x="6" y="4" width="5" height="8" rx="1" />
        <rect x="14" y="6" width="4" height="6" rx="1" />
        <path d="M7 16h4v5m4-6h3v6" />
      </>
    ),
    bag: (
      <>
        <rect x="4" y="7" width="16" height="14" rx="2" />
        <path d="M8 7V5a4 4 0 0 1 8 0v2M4 12h16M10 12v3h4v-3" />
      </>
    ),
    person: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    community: (
      <>
        <path d="m3 9 9-6 9 6M5 10v10h14V10M9 20v-6h6v6M9 10h.01M15 10h.01" />
      </>
    ),
    applications: (
      <>
        <path d="M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="m8 12 2 2 5-5M8 18h8" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </>
    ),
    pin: (
      <>
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z" />
        <circle cx="12" cy="10" r="2" />
      </>
    ),
    preferences: (
      <>
        <path d="M4 6h2m4 0h10M4 12h10m4 0h2M4 18h4m4 0h8" />
        <circle cx="8" cy="6" r="2" />
        <circle cx="16" cy="12" r="2" />
        <circle cx="10" cy="18" r="2" />
      </>
    ),
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    book: (
      <>
        <path d="M12 5v16M12 5C8 2 4 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-2-1-6-2-10 1Z" />
      </>
    ),
    box: (
      <>
        <path d="m3 7 9-4 9 4v11l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v11M7 5l9 4" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C6 3 2 7 5 15s15 5 15-12ZM4 21 15 10" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    heart: <path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-6 6 8 15 8 15s14-9 8-15Z" />,
  };
  return (
    <svg
      className={`icon-${name}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {t(paths[name] ?? paths.bag)}
    </svg>
  );
}
export function Neighborhood() {
  const { t } = useI18n();
  return (
    <svg
      className="neighborhood"
      viewBox="0 0 580 390"
      role="img"
      aria-label={t("连接邻里、书屋和手作坊的小路插画")}
    >
      <rect
        x="8"
        y="8"
        width="564"
        height="374"
        rx="180"
        fill="var(--primary-soft)"
      />
      <path
        d="M80 300c-10-90 160-60 165-125S410 78 460 116c80 61-50 110-80 144s-19 79 49 70"
        fill="none"
        stroke="#fcfaf4"
        strokeWidth="45"
      />
      <path
        d="M80 300c-10-90 160-60 165-125S410 78 460 116c80 61-50 110-80 144s-19 79 49 70"
        fill="none"
        stroke="#b7c6ac"
        strokeWidth="2"
        strokeDasharray="6 8"
      />
      <g stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round">
        <path d="M71 210v-81l66-42 66 42v81Z" fill="#f9f7ee" />
        <path d="m60 133 77-50 77 50M123 210v-48h29v48" fill="none" />
        <path d="M90 142h18v23H90zM164 142h18v23h-18z" fill="var(--primary)" />
        <path d="M350 289v-91h123v91Z" fill="#f9f7ee" />
        <path d="m340 198 15-33h113l15 33Z" fill="var(--primary)" />
        <path
          d="M368 216h28v36h-28zM417 289v-73h34v73"
          fill="var(--primary-soft)"
        />
        <path d="M353 198v10m22-10v10m22-10v10m22-10v10m22-10v10m22-10v10" />
        <path d="M270 310v-51m-17 20 17 13 17-20" fill="none" />
        <path
          d="M270 222c-30 0-48 54-12 54 11 0 13-9 13-9 12 16 38 5 28-17-7-15-16-28-29-28Z"
          fill="#a8b98f"
        />
        <path d="M494 122V74m-13 19 13 11 12-15" />
        <path
          d="M495 48c-25 0-38 41-10 41l11-6c9 12 31 4 24-14-6-12-13-21-25-21Z"
          fill="#a8b98f"
        />
        <path d="M170 314h38v-29h-38m0-19v65m38-17v17" fill="none" />
        <path d="M163 285h51" />
      </g>
      <circle cx="296" cy="80" r="24" fill="var(--primary)" />
      <g fill="var(--ink)">
        <circle cx="242" cy="171" r="7" />
        <circle cx="365" cy="270" r="7" />
      </g>
      <g fontFamily="sans-serif" fontSize="16" fill="var(--ink)">
        <text x="113" y="241">
          {t("邻里")}
        </text>
        <text x="390" y="320">
          {t("机会")}
        </text>
      </g>
    </svg>
  );
}
export function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <header className="pageTitle">
      {t(eyebrow && <p className="eyebrow">{t(eyebrow)}</p>)}
      <h1 tabIndex={-1}>{t(title)}</h1>
      {t(children && <div className="subtitle">{t(children)}</div>)}
    </header>
  );
}
export function MatchList({
  reasons,
  compact = false,
  complete = false,
}: {
  reasons: MatchReason[];
  compact?: boolean;
  complete?: boolean;
}) {
  const { t } = useI18n();
  const selected = complete ? reasons : displayConditions(reasons);
  if (!selected.length) return null;
  return (
    <ul className={compact ? "matchList compact" : "matchList"}>
      {t(
        selected.map((r) => (
          <li key={r.key} className={r.kind} data-condition={r.key}>
            <span aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {r.kind === "unknown" ? (
                  <>
                    <path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4" />
                    <path d="M12 17h.01" />
                  </>
                ) : (
                  <path
                    d={
                      r.kind === "fit"
                        ? "m5 12 4 4L19 6"
                        : "m6 6 12 12M18 6 6 18"
                    }
                  />
                )}
              </svg>
            </span>
            <span>
              <b className="srOnly">
                {t(
                  r.kind === "fit"
                    ? "符合偏好："
                    : r.kind === "caution"
                      ? "需留意："
                      : "信息缺失：",
                )}
              </b>
              {t(r.label)}
            </span>
          </li>
        )),
      )}
    </ul>
  );
}
export function JobCard({
  job,
  preferences,
  preview = false,
  applied = false,
  accepted = false,
  confirmation = false,
}: {
  job: Job;
  preferences: UserWorkPreferences;
  preview?: boolean;
  applied?: boolean;
  accepted?: boolean;
  confirmation?: boolean;
}) {
  const { t, language } = useI18n();
  const reasons = matchJob(job, preferences).filter(
    (r) => !confirmation || r.kind === "fit",
  );
  const CardBody = preview ? "div" : "a";
  return (
    <article className="jobCard">
      <div className="jobCardHeader">
        <CardBody
          className="jobHeadingLink"
          href={preview ? undefined : `#/jobs/${job.id}`}
          aria-label={preview ? undefined : `${t("查看工作")}：${t(job.title)}`}
        >
          <div className="cardTop">
            <CategoryArtwork category={job.category} />
            <div className="jobTitleGroup">
              <h2>{t(job.title)}</h2>
              <p className="micro">
                {t(job.category)}
                <span aria-hidden="true"> · </span>
                <span className="employerName">
                  {t(
                    job.employerName ??
                      employers.find((e) => e.id === job.employerId)?.name ??
                      "虚构雇主",
                  )}
                </span>
              </p>
            </div>
          </div>
        </CardBody>
        {!preview && (
          <JobSpeech
            key={`${job.id}-${language}`}
            job={job}
            preferences={preferences}
            compact
            iconOnly
          />
        )}
      </div>
      <CardBody
        className={preview ? "jobCardBody" : "jobCardBody jobCardLink"}
        href={preview ? undefined : `#/jobs/${job.id}`}
        aria-label={preview ? undefined : `${t("查看工作")}：${t(job.title)}`}
      >
        <div className="pay">
          <strong>¥{t(job.pay)}</strong>
          <span>
            {t(" ")}/ {t(payUnit(job))} ·{" "}
            {t(job.piecework ? "计件" : `${job.hours} 小时`)}
          </span>
        </div>
        <div className="jobMeta">
          <p className="jobTime">
            <Icon name="clock" size={19} />
            <span className="jobTimeText">
              <span>
                {t(formatDate(job.date))} {t(dayLabels[job.day])}
              </span>
              <span className="timeRange">
                {t(job.startTime)}–{t(job.endTime)}
              </span>
            </span>
          </p>
          <p className="jobLocation">
            <Icon name="pin" size={19} />
            <span>
              {t(job.location)} · {t(job.distanceKm)}
              {t("公里")}
            </span>
          </p>
        </div>

        {displayConditions(reasons).length > 0 && (
          <div className="matchSummary">
            <MatchList reasons={reasons} compact />
          </div>
        )}
      </CardBody>
      <div className="cardFooter">
        {t(
          !preview && (
            <a
              className="primary fullWidth"
              href={applied ? `#/jobs/${job.id}/success` : `#/jobs/${job.id}`}
              aria-label={`${t(applied ? "查看报名进度" : "查看工作")}：${t(job.title)}`}
            >
              {t(accepted ? "老板已同意" : applied ? "待回复" : "查看工作")}
              <Icon name="arrow" size={18} />
            </a>
          ),
        )}
      </div>
    </article>
  );
}
export function BackLink({
  href = "#/jobs",
  children = "返回工作列表",
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <a className="backLink" href={href}>
      <span aria-hidden="true">←</span> {t(children)}
    </a>
  );
}
