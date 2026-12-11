import type { Job } from "./types.ts";
import { normalizeJobCategory } from "../data/categories.ts";

const synonyms = [
  ["剥豆", "剥毛豆", "毛豆剥壳", "豆仁", "shelling edamame"],
  ["理货", "整理货架", "货架整理", "货架", "补货", "商品整理", "stocking shelves"],
  ["剪线头", "修线头", "剪衣服线头", "thread trimming"],
  ["保洁", "打扫", "清洁", "cleaning"],
  ["包装", "装袋", "打包", "packing"],
];
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "").trim();
export function matchesJobSearch(job: Job, query: string, translated = "") {
  if (job.category === "理货分拣" && query.trim().toLowerCase() === "stock & pack") return true;
  if (
    query.trim() &&
    normalizeJobCategory(query.trim()) === normalizeJobCategory(job.category)
  )
    return true;
  const text = normalize(
    `${job.title} ${job.category === "理货分拣" ? "" : job.category} ${job.location} ${job.description} ${translated}`,
  );
  const phrase = normalize(query);
  if (
    synonyms.some(
      (group) =>
        group.some((s) => normalize(s) === phrase) &&
        group.some((s) => text.includes(normalize(s))),
    )
  )
    return true;
  return query
    .trim()
    .split(/\s+/)
    .every((word) => {
      const term = normalize(word);
      if (!term || text.includes(term)) return true;
      return synonyms.some(
        (group) =>
          group.some((s) => normalize(s) === term) &&
          group.some((s) => text.includes(normalize(s))),
      );
    });
}
