import { useI18n } from "./I18n";
import { useState } from "react";
import type { Job } from "../domain/types";
import { calculatePiecePay } from "../domain/compensation";
export function PieceworkCalculator({ job }: { job: Job }) {
  const { t } = useI18n();
  const [quantity, setQuantity] = useState(
    String(job.piecework?.exampleQuantity ?? 0),
  );
  if (!job.piecework) return null;
  const amount =
    quantity === "" ||
    Number(quantity) > 10000 ||
    (job.piecework.unit !== "斤豆仁" && !Number.isInteger(Number(quantity)))
      ? null
      : calculatePiecePay(job.pay, Number(quantity));
  return (
    <section className="pieceworkPanel" aria-label={t("计件报酬说明")}>
      <p className="eyebrow">{t("按合格数量结算 · 无保底")}</p>
      <h2>{t("算算工钱")}</h2>
      <p className="pieceRate">
        {t("单价")}
        {t(" ")}
        <strong>
          ¥{t(job.pay)} / {t(job.piecework.unit)}
        </strong>
      </p>
      <p>{t(job.piecework.acceptance)}</p>
      <label>
        {t("试算数量（")}
        {t(job.piecework.unit)}）
        <input
          type="number"
          min="0"
          max="10000"
          step={job.piecework.unit === "斤豆仁" ? "0.1" : "1"}
          inputMode="decimal"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          aria-describedby="piecework-note"
        />
      </label>
      <p className="calculation" role="status">
        {t(
          amount === null ? (
            "请输入有效的非负数量"
          ) : (
            <>
              ¥{t(job.pay)} × {t(Number(quantity))} {t(job.piecework.unit)} =
              {t(" ")}
              <strong>¥{t(amount.toFixed(2))}</strong>
            </>
          ),
        )}
      </p>
      <p id="piecework-note" className="hint">
        {t("仅供试算，不代表实际产量。单价待核实，无保底。")}
      </p>
      <p className="hint">{t(job.settlement)}</p>
    </section>
  );
}
