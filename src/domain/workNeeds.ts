import type { JobPhysicalRequirements } from "./types.ts";

// Optional, self-reported preferences. Missing values never imply an ability
// limitation; unknown employer conditions never imply support is available.
export const workNeeds = [
  {
    preference: "recognizesEnglishLetters",
    choiceLabel: "希望不用认英文字母",
    requirement: "requiresEnglishLetters",
    activeWhen: false,
    desired: false,
    question: "您认识 26 个英文字母吗？",
    hint: "只指认出 A–Z，不要求会说英语。",
    yes: "认识",
    no: "认不全，希望不用认字母",
    label: "英文字母",
    employerQuestion: "工作需要认出英文字母吗？",
    present: "需要认英文字母",
    absent: "不用认英文字母",
    unknown: "字母要求未说明",
  },
  {
    preference: "canUseWorkApps",
    choiceLabel: "希望不用手机扫码、录入",
    requirement: "requiresWorkApps",
    activeWhen: false,
    desired: false,
    question: "您能自己用手机扫码、录入吗？",
    hint: "指上班时的扫码、填数量等操作，不是打电话。",
    yes: "可以自己操作",
    no: "需要帮忙，希望不用操作",
    label: "手机操作",
    employerQuestion: "工作需要独立用手机扫码或录入吗？",
    present: "需要自己用手机操作",
    absent: "不用自己用手机操作",
    unknown: "手机操作要求未说明",
  },
  {
    preference: "wantsGuidance",
    choiceLabel: "希望有人当面教",
    requirement: "guidanceAvailable",
    activeWhen: true,
    desired: true,
    question: "第一次做，希望有人当面教吗？",
    hint: "有人先示范，也能在做的时候回答问题。",
    yes: "希望有人教",
    no: "不特别要求",
    label: "现场带教",
    employerQuestion: "有专人现场示范并答疑吗？",
    present: "有人当面教、可提问",
    absent: "没有专人带教",
    unknown: "带教安排未说明",
  },
  {
    preference: "wantsTakeHome",
    choiceLabel: "希望能带回家做",
    requirement: "takeHomeAvailable",
    activeWhen: true,
    desired: true,
    question: "希望把活带回家做吗？",
    hint: "如剪线头、手工装袋；具体能否带回家由岗位说明。",
    yes: "希望带回家做",
    no: "不特别要求",
    label: "带回家做",
    employerQuestion: "材料和工作允许带回家完成吗？",
    present: "可以带回家做",
    absent: "需要到现场做",
    unknown: "能否带回家做未说明",
  },
  {
    preference: "wantsQuiet",
    choiceLabel: "希望工作环境安静",
    requirement: "quietEnvironment",
    activeWhen: true,
    desired: true,
    question: "希望工作地方安静一些吗？",
    hint: "尽量避开持续的机器声或嘈杂人声。",
    yes: "希望安静一些",
    no: "不特别要求",
    label: "环境声音",
    employerQuestion: "工作环境是否较安静？",
    present: "环境较安静",
    absent: "有持续机器声或人声",
    unknown: "环境声音未说明",
  },
] as const;

// Retired preferences remain readable in old records and employer job facts.
export const preferenceWorkNeeds = workNeeds.filter(
  (need) => need.preference !== "canUseWorkApps" && need.preference !== "wantsGuidance",
);

export function workNeedConditions(
  r: JobPhysicalRequirements,
): [string, string][] {
  return workNeeds.map((n) => [
    n.label,
    r[n.requirement] == null
      ? n.unknown
      : r[n.requirement]
        ? n.present
        : n.absent,
  ]);
}
