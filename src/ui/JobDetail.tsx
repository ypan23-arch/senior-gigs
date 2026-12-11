import type { Job, JobApplication, UserWorkPreferences } from "../domain/types";
import { jobLink } from "../domain/navigation";
import { payUnit } from "../domain/compensation";
import { matchJob } from "../domain/matching";
import { displayConditions } from "../domain/displayConditions";
import { employers } from "../data/mock";
import { BackLink, Icon, MatchList, PageTitle } from "./components";
import { conditions, dayLabels, formatDate } from "./labels";
import { JobSpeech } from "./JobSpeech";
import { WorkQuestion } from "./JobActions";
import { PieceworkCalculator } from "./PieceworkCalculator";
import { useI18n } from "./I18n";

export function JobDetail({
  job,
  preferences,
  application,
  fromApplications,
}: {
  job: Job;
  preferences: UserWorkPreferences;
  application?: JobApplication;
  fromApplications: boolean;
}) {
  const { t, language } = useI18n();
  const description = t(job.description);
  const brief =
    description.match(/^.*?[。！？]|^.*?[.!?](?:\s|$)/)?.[0].trim() ??
    description;
  const active = application && application.status !== "Withdrawn";
  const reasons = matchJob(job, preferences);
  return (
    <div className="narrow conciseJobDetail">
      <BackLink href={fromApplications ? "#/applications" : "#/jobs"}>
        {t(fromApplications ? "返回我的报名" : "返回工作列表")}
      </BackLink>
      <PageTitle eyebrow={t(job.category)} title={t(job.title)}>
        {t(
          job.employerName ??
            employers.find((e) => e.id === job.employerId)?.name,
        )}
      </PageTitle>
      <div className="detailPayRow">
        <div className="pay">
          <strong>¥{job.pay}</strong>
          <span> / {t(payUnit(job))}</span>
        </div>
        <JobSpeech
          key={`${job.id}-${language}`}
          job={job}
          preferences={preferences}
          compact
        />
      </div>
      <p className="detailPayment">
        {t(job.settlement)}
        {job.piecework && <span>{t("按合格数量结算 · 无保底")}</span>}
      </p>
      <div className="essentialFacts">
        <p>
          <Icon name="clock" size={22} />
          <span>
            <strong>
              {t(formatDate(job.date))} {t(dayLabels[job.day])}
            </strong>
            <span>
              {job.startTime}–{job.endTime} · {job.hours}
              {t("小时")}
            </span>
          </span>
        </p>
        <p>
          <Icon name="pin" size={22} />
          <span>
            {t(job.location)}
            <small>
              {job.distanceKm}
              {t("公里")}
            </small>
          </span>
        </p>
      </div>
      <section className="briefSection">
        <h2>{t("工作内容")}</h2>
        <p>{brief}</p>
      </section>
      {displayConditions(reasons).length > 0 && (
        <section className="briefSection">
          <h2>{t("您关心的条件")}</h2>
          <MatchList reasons={reasons} />
        </section>
      )}
      <div className="detailSecondary">
        <details className="detailDisclosure">
          <summary>{t("更多工作说明")}</summary>
          <p>{description}</p>
          <dl className="conditionGrid">
            {conditions(job.requirements).map(([label, value]) => (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>{t(value)}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details className="detailDisclosure">
          <summary>
            {t(job.piecework ? "计件规则与工钱试算" : "结算方式")}
          </summary>
          <p>{t(job.paymentMethod || "未说明，请先问雇主")}</p>
          {job.piecework ? (
            <PieceworkCalculator job={job} />
          ) : (
            <p>{t("收工时一起核对班次和金额，再确认到账。")}</p>
          )}
        </details>
      </div>
      <div className="detailActions">
        <a
          className="primary fullWidth"
          href={jobLink(
            job.id,
            active ? "success" : "confirm",
            fromApplications,
          )}
        >
          {t(
            active
              ? "查看报名进度"
              : application?.status === "Withdrawn"
                ? "重新报名"
                : "我想申请 →",
          )}
        </a>
        <WorkQuestion job={job} accepted={application?.status === "Accepted"} />
      </div>
    </div>
  );
}
