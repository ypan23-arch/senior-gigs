import type { Job } from "../domain/types";
import { useI18n } from "./I18n";
export function Settlement({ job }: { job: Job }) {
  const { t } = useI18n();
  return (
    <section className="settlementPanel panel" aria-label={t("工钱怎么结")}>
      <h2>{t("工钱怎么结")}</h2>
      <dl className="conditionGrid">
        <div>
          <dt>{t("怎么算")}</dt>
          <dd>
            {job.piecework ? (
              <>
                {t("合格数量")} × ¥{job.pay} / {t(job.piecework.unit)}
                {t("，无保底")}
              </>
            ) : (
              <>
                {t("完成约定班次")}：¥{job.pay} / {t("次")}
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>{t("什么时候结")}</dt>
          <dd>{t(job.settlement || "未说明，请先问雇主")}</dd>
        </div>
        <div>
          <dt>{t("谁来付")}</dt>
          <dd>{t("雇主直接支付，平台不代收")}</dd>
        </div>
        <div>
          <dt>{t("怎么收钱")}</dt>
          <dd>{t(job.paymentMethod || "未说明，请先问雇主")}</dd>
        </div>
      </dl>
      <p className="hint">
        {t(
          job.piecework
            ? "收工时一起核对合格数量和金额，再确认到账。"
            : "收工时一起核对班次和金额，再确认到账。",
        )}
      </p>
    </section>
  );
}
