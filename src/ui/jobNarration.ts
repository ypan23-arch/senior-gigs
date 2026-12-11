import type { Job, UserWorkPreferences } from "../domain/types.ts";
import { displayConditions } from "../domain/displayConditions.ts";
import { matchJob } from "../domain/matching.ts";
import { translate, type Language } from "./translations.ts";

// Short chunks also let pause/resume work on engines without reliable native pause.
export function speechChunks(paragraphs: string[]): string[] {
  return paragraphs.flatMap((paragraph) => {
    const chunks: string[] = [];
    let rest = paragraph.trim();
    while (rest.length > 150) {
      const head = rest.slice(0, 150);
      const boundary = Math.max(
        head.lastIndexOf(" "),
        head.lastIndexOf("，"),
        head.lastIndexOf("。"),
      );
      const end = boundary > 50 ? boundary + 1 : 150;
      chunks.push(rest.slice(0, end).trim());
      rest = rest.slice(end).trim();
    }
    if (rest) chunks.push(rest);
    return chunks;
  });
}

export function jobNarration(
  job: Job,
  preferences: UserWorkPreferences,
  language: Language,
): string[] {
  const t = (value: string) => translate(value, language);
  const zh = language === "zh";
  const date = new Date(`${job.date}T12:00:00+08:00`);
  const dateText = new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    timeZone: "Asia/Shanghai",
  }).format(date);
  const time = (value: string) => {
    const [h, m] = value.split(":").map(Number);
    return zh
      ? `${h}点${m ? `${m}分` : "整"}`
      : `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h >= 12 ? "PM" : "AM"}`;
  };
  const lines = [
    t(job.title),
    job.piecework
      ? zh
        ? `工钱：每${job.piecework.unit}${job.pay}元。按合格数量计件，没有保底。`
        : `Pay: ${job.pay} yuan per ${t(job.piecework.unit)}. Paid by accepted quantity, with no guaranteed minimum.`
      : zh
        ? `工钱：完成约定班次，每次${job.pay}元。`
        : `Pay: ${job.pay} yuan for the agreed shift.`,
    zh
      ? `时间：${dateText}，${time(job.startTime)}到${time(job.endTime)}，共${job.hours}小时。`
      : `Time: ${dateText}, from ${time(job.startTime)} to ${time(job.endTime)}. ${job.hours} hours.`,
    zh
      ? `地点：${t(job.location)}。距离${job.distanceKm}公里。`
      : `Location: ${t(job.location)}. Distance: ${job.distanceKm} kilometres.`,
    `${zh ? "工作内容：" : "Work: "}${t(job.description)}`,
    `${zh ? "结算：" : "Payment: "}${t(job.settlement || "未说明，请先问雇主")}`,
  ];
  if (job.piecework)
    lines.push(
      `${zh ? "验收要求：" : "Acceptance requirements: "}${t(job.piecework.acceptance)}`,
    );
  const conditions = displayConditions(matchJob(job, preferences));
  for (const condition of conditions) {
    lines.push(
      `${zh ? (condition.kind === "fit" ? "符合您的需要：" : "需要留意：") : condition.kind === "fit" ? "Fits your needs: " : "Please note: "}${t(condition.label)}`,
    );
  }

  return speechChunks(lines);
}
