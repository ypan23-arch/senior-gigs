import { Settlement } from "./Settlement";
import { useI18n } from "./I18n";
import { jobCategories } from "../data/categories";
import { useLayoutEffect, useState } from "react";
import { transitionView } from "./viewTransition";
import type {
  Job,
  JobPhysicalRequirements,
  Period,
  UserWorkPreferences,
  EmployerAccount,
} from "../domain/types";
import { platform } from "../services/platform";
import { BackLink, JobCard, PageTitle } from "./components";
import { conditions } from "./labels";
import { PieceworkCalculator } from "./PieceworkCalculator";
import { workNeeds } from "../domain/workNeeds";
import { useFormState } from "./useFormState";
const emptyRequirements: JobPhysicalRequirements = {
  seated: null,
  standingMinutes: null,
  maxLiftKg: null,
  stairs: null,
  elevator: null,
  finePrint: null,
  breaksAvailable: null,
  breaks: null,
  setting: null,
  lighting: null,
  other: null,
};
export function Employer({
  draftId,
  account,
  jobs,
  preferences,
  save,
  submit,
}: {
  draftId?: string;
  account?: EmployerAccount;
  jobs: Job[];
  preferences: UserWorkPreferences;
  save: (job: Job) => boolean;
  submit: (id: string) => boolean;
}) {
  const { t } = useI18n();
  const [initialDraft] = useState<Job>(
    () =>
      jobs.find(
        (j) =>
          j.status === "Draft" &&
          j.employerId === (account?.id ?? "e1") &&
          (!draftId || j.id === draftId),
      ) ?? {
        id: platform.id(),
        employerId: account?.id ?? "e1",
        employerName: account?.name,
        title: "",
        category: "纺织手工",
        location: account?.location ?? "",
        distanceKm: 1,
        date: "2026-12-30",
        startTime: "09:00",
        endTime: "12:00",
        hours: 3,
        day: 3,
        periods: ["morning"],
        temporary: true,
        pay: 45,
        settlement: t("当日结束后结算（模拟）"),
        headcount: 2,
        description: "",
        requirements: { ...emptyRequirements },
        status: "Draft",
        demo: true,
      },
  );
  const form = useFormState({ job: initialDraft, step: 1 });
  const { job: draft, step } = form.value;
  const setStep = (step: number) =>
    transitionView(() => form.update((old) => ({ ...old, step })), "step");
  const setDraft = (value: Job | ((old: Job) => Job)) =>
    form.update((old) => ({
      ...old,
      job: typeof value === "function" ? value(old.job) : value,
    }));
  useLayoutEffect(() => {
    platform.focusPage();
  }, [step]);
  const update = <K extends keyof Job>(key: K, value: Job[K]) =>
    setDraft((old) => ({ ...old, [key]: value }));
  const req = <K extends keyof JobPhysicalRequirements>(
    key: K,
    value: JobPhysicalRequirements[K],
  ) =>
    setDraft((old) => ({
      ...old,
      requirements: { ...old.requirements, [key]: value },
    }));
  const prepare = () => {
    const minutes = (time: string) =>
      Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const start = minutes(draft.startTime),
      end = minutes(draft.endTime);
    const periods: Period[] = [];
    if (start < 720) periods.push("morning");
    if (end > 720 && start < 1080) periods.push("afternoon");
    if (end > 1080) periods.push("evening");
    return {
      ...draft,
      hours: Math.round(((end - start) / 60) * 100) / 100,
      day: new Date(`${draft.date}T12:00:00+08:00`).getUTCDay(),
      periods,
    };
  };
  return (
    <div className="narrow wide">
      <BackLink href="#/employers">{t("返回雇主中心")}</BackLink>
      <PageTitle
        title={t(
          step === 1
            ? "说清楚这份工作"
            : step === 2
              ? "把工作条件讲明白"
              : "求职者会看到什么？",
        )}
      />
      <ol className="publishSteps" aria-label={t("发布进度")}>
        {["工作信息", "工作条件", "预览提交"].map((label, i) => (
          <li
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            className={step > i + 1 ? "complete" : ""}
          >
            <span>{i + 1}</span>
            {t(label)}
          </li>
        ))}
      </ol>

      {t(
        step < 3 ? (
          <form
            className="formPanel"
            onSubmit={(e) => {
              e.preventDefault();
              const prepared = prepare();
              if (save(prepared)) {
                setDraft(prepared);
                setStep(step + 1);
              }
            }}
          >
            {t(
              step === 1 ? (
                <>
                  <label>
                    {t("工作名称")}
                    <input
                      required
                      maxLength={40}
                      value={draft.title}
                      onChange={(e) => update("title", e.target.value)}
                      placeholder={t("例如：服装剪线头")}
                    />
                  </label>
                  <label>
                    {t("具体做什么？")}
                    <textarea
                      required
                      maxLength={500}
                      value={draft.description}
                      onChange={(e) => update("description", e.target.value)}
                      placeholder={t(
                        "说明每天的实际任务，无需填写“适合老人”等笼统描述。",
                      )}
                    />
                  </label>
                  <div className="formGrid">
                    <label>
                      {t("工作类别")}
                      <select
                        value={draft.category}
                        onChange={(e) => update("category", e.target.value)}
                      >
                        {t(
                          jobCategories.map((v) => (
                            <option key={v} value={v}>
                              {t(v)}
                            </option>
                          )),
                        )}
                      </select>
                    </label>
                    <label>
                      {t("工作日期")}
                      <input
                        type="date"
                        required
                        value={draft.date}
                        onChange={(e) => update("date", e.target.value)}
                      />
                    </label>
                    <label>
                      {t("开始时间")}
                      <input
                        type="time"
                        required
                        value={draft.startTime}
                        onChange={(e) => update("startTime", e.target.value)}
                      />
                    </label>
                    <label>
                      {t("结束时间")}
                      <input
                        type="time"
                        required
                        value={draft.endTime}
                        onChange={(e) => update("endTime", e.target.value)}
                      />
                    </label>
                  </div>
                  <label>
                    {t("苏州示例工作地点")}
                    <input
                      required
                      maxLength={80}
                      value={draft.location}
                      onChange={(e) => update("location", e.target.value)}
                      placeholder={t("姑苏区 · 示例街道")}
                    />
                  </label>
                  <label>
                    {t("工钱怎么算？")}
                    <select
                      value={draft.piecework ? "piece" : "session"}
                      onChange={(e) =>
                        setDraft((old) => ({
                          ...old,
                          pay: e.target.value === "piece" ? 0.3 : 45,
                          piecework:
                            e.target.value === "piece"
                              ? {
                                  unit: "件",
                                  exampleQuantity: 100,
                                  acceptance: "",
                                }
                              : undefined,
                        }))
                      }
                    >
                      <option value="session">{t("按次结算")}</option>
                      <option value="piece">{t("按合格数量计件")}</option>
                    </select>
                  </label>
                  {t(
                    draft.piecework && (
                      <>
                        <label>
                          {t("计件单位")}
                          <select
                            value={draft.piecework.unit}
                            onChange={(e) =>
                              update("piecework", {
                                ...draft.piecework!,
                                unit: e.target.value as "件" | "斤豆仁" | "袋",
                                exampleQuantity:
                                  e.target.value === "斤豆仁" ? 10 : 100,
                              })
                            }
                          >
                            <option value="件">{t("件")}</option>
                            <option value="斤豆仁">
                              {t("斤豆仁（净重 500 克）")}
                            </option>
                            <option value="袋">{t("袋")}</option>
                          </select>
                        </label>
                        <label>
                          {t("合格数量和返工如何确认？")}
                          <textarea
                            required
                            maxLength={300}
                            value={draft.piecework.acceptance}
                            onChange={(e) =>
                              update("piecework", {
                                ...draft.piecework!,
                                acceptance: e.target.value,
                              })
                            }
                            placeholder={t(
                              "说明验收标准、计数或称重方式、返工怎样计酬。",
                            )}
                          />
                        </label>
                        <p className="hint">
                          {t(
                            "本演示的计件岗位均无保底，不将单价当成每次或每日收入。",
                          )}
                        </p>
                      </>
                    ),
                  )}
                  <div className="formGrid">
                    <label>
                      {t("示例通勤距离（公里）")}
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        required
                        value={draft.distanceKm}
                        onChange={(e) =>
                          update("distanceKm", e.target.valueAsNumber)
                        }
                      />
                    </label>
                    <label>
                      {t(
                        draft.piecework ? "每单位工钱（元）" : "每次报酬（元）",
                      )}
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        max="10000"
                        required
                        value={draft.pay}
                        onChange={(e) => update("pay", e.target.valueAsNumber)}
                      />
                    </label>
                    <label>
                      {t("招聘人数")}
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={draft.headcount}
                        onChange={(e) =>
                          update("headcount", e.target.valueAsNumber)
                        }
                      />
                    </label>
                    <label>
                      {t("结算方式")}
                      <input
                        required
                        maxLength={100}
                        value={draft.settlement}
                        onChange={(e) => update("settlement", e.target.value)}
                      />
                    </label>
                  </div>
                  <label>
                    {t("怎么收钱")}
                    <input
                      maxLength={100}
                      value={draft.paymentMethod ?? ""}
                      onChange={(e) => update("paymentMethod", e.target.value)}
                      placeholder={t("例如：现金或微信转账；留空表示未说明")}
                    />
                  </label>
                  <label className="checkRow">
                    <input
                      type="checkbox"
                      checked={draft.temporary}
                      onChange={(e) => update("temporary", e.target.checked)}
                    />
                    {t("这是一次临时工作")}
                  </label>
                </>
              ) : (
                <>
                  <p className="hint">
                    {t("暂不确定的条件请保留“未说明”，求职者会看到这一提示。")}
                  </p>
                  <div className="formGrid">
                    {t(
                      (
                        [
                          ["seated", "允许坐着完成工作吗？"],
                          ["stairs", "需要上下楼梯吗？"],
                          ["elevator", "有可用电梯吗？"],
                          ["finePrint", "需要辨认小字或精细操作吗？"],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key}>
                          {t(label)}
                          <select
                            value={
                              draft.requirements[key] === null
                                ? ""
                                : String(draft.requirements[key])
                            }
                            onChange={(e) =>
                              req(
                                key,
                                e.target.value === ""
                                  ? null
                                  : e.target.value === "true",
                              )
                            }
                          >
                            <option value="">{t("未说明")}</option>
                            <option value="true">{t("是")}</option>
                            <option value="false">{t("否")}</option>
                          </select>
                        </label>
                      )),
                    )}
                    {workNeeds.map((need) => (
                      <label key={need.requirement}>
                        {t(need.employerQuestion)}
                        <select
                          aria-label={t(need.employerQuestion)}
                          value={
                            draft.requirements[need.requirement] == null
                              ? ""
                              : String(draft.requirements[need.requirement])
                          }
                          onChange={(e) =>
                            req(
                              need.requirement,
                              e.target.value === ""
                                ? null
                                : e.target.value === "true",
                            )
                          }
                        >
                          <option value="">{t("未说明")}</option>
                          <option value="true">{t("是")}</option>
                          <option value="false">{t("否")}</option>
                        </select>
                      </label>
                    ))}
                    <label>
                      {t("连续站立最长多久（分钟）")}
                      <input
                        type="number"
                        min="0"
                        max="720"
                        placeholder={t("未说明；0 表示不需要")}
                        value={draft.requirements.standingMinutes ?? ""}
                        onChange={(e) =>
                          req(
                            "standingMinutes",
                            e.target.value === ""
                              ? null
                              : e.target.valueAsNumber,
                          )
                        }
                      />
                    </label>
                    <label>
                      {t("最大搬运重量（公斤）")}
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        placeholder={t("未说明；0 表示不需要")}
                        value={draft.requirements.maxLiftKg ?? ""}
                        onChange={(e) =>
                          req(
                            "maxLiftKg",
                            e.target.value === ""
                              ? null
                              : e.target.valueAsNumber,
                          )
                        }
                      />
                    </label>
                  </div>
                  <label>
                    {t("是否安排休息？")}
                    <select
                      value={
                        draft.requirements.breaksAvailable == null
                          ? ""
                          : String(draft.requirements.breaksAvailable)
                      }
                      onChange={(e) =>
                        req(
                          "breaksAvailable",
                          e.target.value === ""
                            ? null
                            : e.target.value === "true",
                        )
                      }
                    >
                      <option value="">{t("未说明")}</option>
                      <option value="true">{t("有休息安排")}</option>
                      <option value="false">{t("没有休息安排")}</option>
                    </select>
                  </label>
                  <label>
                    {t("休息如何安排？")}
                    <input
                      required={draft.requirements.breaksAvailable === true}
                      disabled={draft.requirements.breaksAvailable !== true}
                      maxLength={160}
                      value={draft.requirements.breaks ?? ""}
                      onChange={(e) =>
                        req(
                          "breaks",
                          e.target.value.trim() ? e.target.value : null,
                        )
                      }
                      placeholder={t("例如：每小时休息 10 分钟")}
                    />
                  </label>
                  <label>
                    {t("工作在室内还是室外？")}
                    <select
                      value={draft.requirements.setting ?? ""}
                      onChange={(e) =>
                        req(
                          "setting",
                          (e.target.value ||
                            null) as JobPhysicalRequirements["setting"],
                        )
                      }
                    >
                      <option value="">{t("未说明")}</option>
                      <option value="indoor">{t("室内")}</option>
                      <option value="outdoor">{t("室外")}</option>
                    </select>
                  </label>
                  <label>
                    {t("照明怎么样？")}
                    <input
                      maxLength={160}
                      value={draft.requirements.lighting ?? ""}
                      onChange={(e) =>
                        req(
                          "lighting",
                          e.target.value.trim() ? e.target.value : null,
                        )
                      }
                      placeholder={t("例如：每个工位都有台灯")}
                    />
                  </label>
                  <label>
                    {t("其他必要工作条件")}
                    <input
                      maxLength={200}
                      value={draft.requirements.other ?? ""}
                      onChange={(e) =>
                        req(
                          "other",
                          e.target.value.trim() ? e.target.value : null,
                        )
                      }
                      placeholder={t("例如：室外可能改期，需穿包脚鞋")}
                    />
                  </label>
                </>
              ),
            )}
            <div className="formActions">
              {t(
                step === 2 && (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => setStep(1)}
                  >
                    {t("上一步")}
                  </button>
                ),
              )}
              <button className="primary">
                {t(
                  step === 1 ? "保存草稿，填写工作条件 →" : "保存并预览岗位 →",
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            <JobCard job={draft} preferences={preferences} preview />
            <Settlement job={draft} />
            <PieceworkCalculator job={draft} />
            <section className="panel">
              <h2>{t("工作条件")}</h2>
              <dl className="conditionGrid">
                {t(
                  conditions(draft.requirements).map(([label, value]) => (
                    <div key={label}>
                      <dt>{t(label)}</dt>
                      <dd>{t(value)}</dd>
                    </div>
                  )),
                )}
              </dl>
            </section>
            <div className="formActions">
              <button className="secondary" onClick={() => setStep(2)}>
                {t("返回修改")}
              </button>
              <button
                className="primary"
                onClick={() => {
                  submit(draft.id);
                }}
              >
                {t("确认提交平台审核")}
              </button>
            </div>
          </>
        ),
      )}
    </div>
  );
}
