// Group by the task people do, not by age, payment method or ability.
export const jobCategories = [
  "农产加工",
  "纺织手工",
  "餐饮帮工",
  "保洁家政",
  "理货分拣",
] as const;
export const legacyCategories: Record<string, string> = {
  净菜加工: "农产加工",
  纺织辅助: "纺织手工",
  门店整理: "理货分拣",
  仓储分拣: "理货分拣",
  活动协助: "理货分拣",
  门店理货: "理货分拣",
  包装分拣: "理货分拣",
};
export const normalizeJobCategory = (category: string): string =>
  Object.hasOwn(legacyCategories, category)
    ? legacyCategories[category]
    : category;
