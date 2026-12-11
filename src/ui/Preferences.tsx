import { useI18n } from "./I18n";
import { useLayoutEffect, useRef, useState } from "react";
import { platform } from "../services/platform";
import type { Period, UserWorkPreferences } from "../domain/types";
import { dayLabels, periodLabels } from "./labels";
import { PageTitle } from "./components";
import { preferenceWorkNeeds } from "../domain/workNeeds";
import { useFormState } from "./useFormState";
import { transitionView } from "./viewTransition";
export function Preferences({
  initial,
  save,
}: {
  initial: UserWorkPreferences;
  save: (value: UserWorkPreferences) => boolean;
}) {
  const { t } = useI18n();
  const draft = useFormState({ p: initial, step: 1 });
  const { p, step } = draft.value;
  const setStep = (step: number) =>
    transitionView(() => draft.update((old) => ({ ...old, step })), "step");
  const [error, setError] = useState("");
  const daysField = useRef<HTMLFieldSetElement>(null);
  const periodsField = useRef<HTMLFieldSetElement>(null);
  useLayoutEffect(() => {
    platform.focusPage();
  }, [step]);
  const update = <K extends keyof UserWorkPreferences>(
    key: K,
    value: UserWorkPreferences[K],
  ) => draft.update((old) => ({ ...old, p: { ...old.p, [key]: value } }));
  const toggleDay = (day: number) =>
    update(
      "days",
      p.days.includes(day) ? p.days.filter((v) => v !== day) : [...p.days, day],
    );
  const togglePeriod = (period: Period) =>
    update(
      "periods",
      p.periods.includes(period)
        ? p.periods.filter((v) => v !== period)
        : [...p.periods, period],
    );
  return (
    <div className="narrow preferencesPage">
      <PageTitle
        eyebrow={t(`我的工作偏好 · ${step} / 2`)}
        title={t(step === 1 ? "什么时间，在哪里？" : "怎样工作更适合您？")}
      />
      <div className="steps" aria-hidden="true">
        <span />
        <span className={step === 2 ? "done" : ""} />
      </div>

      <form
        className="formPanel"
        onSubmit={(event) => {
          event.preventDefault();
          if (!p.days.length || !p.periods.length) {
            setError("请至少选择一天和一个时段。");
            const field = !p.days.length
              ? daysField.current
              : periodsField.current;
            field?.querySelector<HTMLInputElement>("input")?.focus();
            field?.scrollIntoView({ block: "center" });
            return;
          }
          setError("");
          if (step === 1) setStep(2);
          else save({ ...p, ignoresDistance: false });
        }}
      >
        {t(
          step === 1 ? (
            <>
              <div className="formGrid">
                <label>
                  {t("每次最多工作")}
                  <select
                    value={p.maxHours}
                    onChange={(e) => update("maxHours", Number(e.target.value))}
                  >
                    {t(
                      [2, 3, 4, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {t(n)}
                          {t("小时")}
                        </option>
                      )),
                    )}
                  </select>
                </label>
                <div className="distancePreference">
                  <label>
                    {t("可以接受的距离")}
                    <select
                      id="preferred-distance"

                      value={p.maxDistanceKm}
                      onChange={(e) =>
                        update("maxDistanceKm", Number(e.target.value))
                      }
                    >
                      {t(
                        [1, 3, 5, 10, 20].map((n) => (
                          <option key={n} value={n}>
                            {t(n)}
                            {t("公里以内")}
                          </option>
                        )),
                      )}
                    </select>
                  </label>
                </div>
              </div>
              <fieldset
                ref={daysField}
                aria-describedby={
                  error && !p.days.length ? "days-error" : undefined
                }
              >
                <legend>{t("一周里哪些天有空？")}</legend>
                <label className="checkRow allDaysChoice">
                  <input
                    type="checkbox"
                    checked={p.days.length === 7}
                    onChange={(e) =>
                      update(
                        "days",
                        e.target.checked ? [1, 2, 3, 4, 5, 6, 0] : [],
                      )
                    }
                  />
                  {t("每天都可以")}
                </label>
                <div className="choiceGrid days">
                  {t(
                    [1, 2, 3, 4, 5, 6, 0].map((day) => (
                      <label
                        className={`choice ${p.days.includes(day) ? "selected" : ""}`}
                        key={day}
                      >
                        <input
                          type="checkbox"
                          checked={p.days.includes(day)}
                          onChange={() => toggleDay(day)}
                        />
                        <span>{t(dayLabels[day])}</span>
                      </label>
                    )),
                  )}
                </div>
                {error && !p.days.length && (
                  <p className="errorText" id="days-error" role="alert">
                    {t("请选您有空的日期。")}
                  </p>
                )}
              </fieldset>
              <fieldset
                ref={periodsField}
                aria-describedby={
                  error && !p.periods.length ? "periods-error" : undefined
                }
              >
                <legend>{t("方便的时段")}</legend>
                <div className="choiceGrid periods">
                  {t(
                    (["morning", "afternoon", "evening"] as Period[]).map(
                      (period) => (
                        <label
                          className={`choice ${p.periods.includes(period) ? "selected" : ""}`}
                          key={period}
                        >
                          <input
                            type="checkbox"
                            checked={p.periods.includes(period)}
                            onChange={() => togglePeriod(period)}
                          />
                          <span>{t(periodLabels[period])}</span>
                        </label>
                      ),
                    ),
                  )}
                </div>
                {error && !p.periods.length && (
                  <p className="errorText" id="periods-error" role="alert">
                    {t("请选您方便的时段。")}
                  </p>
                )}
              </fieldset>
              <label className="checkRow">
                <input
                  type="checkbox"
                  checked={p.acceptsTemporary}
                  onChange={(e) => update("acceptsTemporary", e.target.checked)}
                />
                <span>{t("我也接受不固定的临时工作")}</span>
              </label>
            </>
          ) : (
            <>
              <div className="preferenceChecks">
                {t(
                  (
                    [
                      [
                        "wantsSeated",
                        "希望可以坐着工作",
                        "可以坐着完成部分或全部工作",
                      ],
                      [
                        "avoidsStairs",
                        "希望尽量不爬楼梯",
                        "有电梯时，也会提示您确认通行路线",
                      ],
                      [
                        "avoidsFinePrint",
                        "尽量不需要辨认小字",
                        "包括阅读小标签或做精细操作",
                      ],
                    ] as const
                  ).map(([key, label]) => (
                    <label className="checkRow" key={key}>
                      <input
                        type="checkbox"
                        checked={p[key]}
                        onChange={(e) => update(key, e.target.checked)}
                      />
                      <span>
                        <strong>{t(label)}</strong>
                      </span>
                    </label>
                  )),
                )}
                {preferenceWorkNeeds.map((need) => (
                  <label className="checkRow" key={need.preference}>
                    <input
                      id={need.preference}
                      type="checkbox"
                      checked={p[need.preference] === need.activeWhen}
                      onChange={(e) =>
                        update(
                          need.preference,
                          e.target.checked ? need.activeWhen : null,
                        )
                      }
                    />
                    <span>
                      <strong>{t(need.choiceLabel)}</strong>
                    </span>
                  </label>
                ))}
              </div>
              <div className="formGrid">
                <label>
                  {t("连续站立希望不超过")}
                  <select
                    value={p.maxStandingMinutes}
                    onChange={(e) =>
                      update("maxStandingMinutes", Number(e.target.value))
                    }
                  >
                    {t(
                      [0, 15, 30, 60, 120].map((n) => (
                        <option key={n} value={n}>
                          {t(n === 0 ? "不连续站立" : `${n} 分钟`)}
                        </option>
                      )),
                    )}
                  </select>
                </label>
                <label>
                  {t("搬运重量希望不超过")}
                  <select
                    value={p.maxLiftKg}
                    onChange={(e) =>
                      update("maxLiftKg", Number(e.target.value))
                    }
                  >
                    {t(
                      [0, 1, 3, 5, 10, 20].map((n) => (
                        <option key={n} value={n}>
                          {t(n === 0 ? "不搬运物品" : `${n} 公斤`)}
                        </option>
                      )),
                    )}
                  </select>
                </label>
              </div>
            </>
          ),
        )}
        {t(
          error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          ),
        )}
        <div className="formActions">
          {t(
            step === 2 && (
              <button
                type="button"
                className="secondary"
                onClick={() => setStep(1)}
              >
                {t("上一步")}
              </button>
            ),
          )}
          <button className="primary" type="submit">
            {t(step === 1 ? "下一步：工作方式 →" : "保存偏好，看看工作 →")}
          </button>
        </div>
      </form>
    </div>
  );
}
