import type {
  Job,
  UserWorkPreferences,
  EmployerAccount,
} from "../domain/types";
import { useState } from "react";
import { useI18n } from "./I18n";
import { BackLink, Icon, JobCard, PageTitle } from "./components";
import { Settlement } from "./Settlement";
import { conditions, formatDate } from "./labels";
import { payText } from "../domain/compensation";
import { employers } from "../data/mock";

const statuses = [
  ["all", "全部"],
  ["Draft", "草稿"],
  ["PendingReview", "审核中"],
  ["Published", "已发布"],
] as const;
export function EmployerHub({
  jobs,
  registered,
  preferences,
  jobId,
  account,
}: {
  jobs: Job[];
  registered: boolean;
  preferences: UserWorkPreferences;
  jobId?: string;
  account?: EmployerAccount;
}) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<string>("all");
  const mine = jobs.filter(
    (j) =>
      j.employerId === (account?.id ?? employers[0].id) &&
      j.status !== "Archived",
  );
  const selected = mine.find((j) => j.id === jobId);
  const visible = mine.filter((j) => filter === "all" || j.status === filter);
  const statusLabel = (j: Job) =>
    statuses.find(([value]) => value === j.status)?.[1] ?? "草稿";
  if (selected)
    return (
      <div className="narrow employerJobPreview">
        <BackLink href="#/employers">{t("返回雇主中心")}</BackLink>
        <PageTitle title={t("岗位预览")} />
        <span className="statusBadge">{t(statusLabel(selected))}</span>
        <JobCard job={selected} preferences={preferences} preview />
        <section className="panel">
          <h2>{t("工作内容")}</h2>
          <p>{t(selected.description)}</p>
        </section>
        <Settlement job={selected} />
        <section className="panel">
          <h2>{t("工作条件")}</h2>
          <dl className="conditionGrid">
            {conditions(selected.requirements).map(([label, value]) => (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>{t(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
        {selected.status === "Draft" && (
          <a className="primary fullWidth" href={`#/employer/${selected.id}`}>
            {t("继续填写")}
          </a>
        )}
      </div>
    );
  return (
    <div className="narrow wide employerHub">
      <BackLink href={registered ? "#/jobs" : "#/"}>{t("返回找工作")}</BackLink>
      <PageTitle title={t("雇主中心")} />
      <section className="employerHero">
        <div className="employerIdentity">
          <span className="entryIcon">
            <Icon name="community" size={32} />
          </span>
          <div>
            <h2>{t(account?.name ?? employers[0].name)}</h2>
            {account && <p>{account.location}</p>}
          </div>
        </div>
        {account && (
          <a className="textLink" href="#/become-employer">
            {t("编辑资料")}
          </a>
        )}
        <a className="primary" href="#/employer/new">
          <span aria-hidden="true">＋</span>
          {t("发布工作")}
        </a>
      </section>
      <section className="employerListings">
        <h2>{t("我的发布")}</h2>
        <div className="filterRow" aria-label={t("岗位状态")}>
          {statuses.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`filterChip ${filter === value ? "active" : ""}`}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {t(label)}{" "}
              <span>
                {value === "all"
                  ? mine.length
                  : mine.filter((j) => j.status === value).length}
              </span>
            </button>
          ))}
        </div>
        <div className="employerPostGrid" aria-live="polite">
          {visible.length ? (
            visible.map((j) => (
              <article className="employerPost" key={j.id}>
                <div className="employerPostHeading">
                  <span className="micro">{t(j.category)}</span>
                  <span className="statusBadge">{t(statusLabel(j))}</span>
                </div>
                <h3>{t(j.title || "未命名工作")}</h3>
                <p className="employerPostPay">{t(payText(j))}</p>
                <p className="employerPostMeta">
                  {t(formatDate(j.date))} · {j.startTime}–{j.endTime}
                </p>
                <p className="employerPostMeta">
                  {t(j.location || "地点待填写")}
                </p>
                <div className="employerPostActions">
                  <a
                    className={j.status === "Draft" ? "primary" : "secondary"}
                    href={
                      j.status === "Draft"
                        ? `#/employer/${j.id}`
                        : `#/employers/${j.id}`
                    }
                  >
                    {t(j.status === "Draft" ? "继续填写" : "查看岗位")}
                    <Icon name="arrow" size={18} />
                  </a>
                </div>
              </article>
            ))
          ) : (
            <div className="emptyState">
              <Icon name="bag" size={36} />
              <h3>{t("这里还没有工作")}</h3>
              <a className="primary" href="#/employer/new">
                {t("发布工作")}
              </a>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
