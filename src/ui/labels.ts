import type {
  ApplicationStatus,
  JobPhysicalRequirements,
  Period,
} from "../domain/types.ts";
import { workNeedConditions } from "../domain/workNeeds.ts";
export const periodLabels: Record<Period, string> = {
  morning: "上午",
  afternoon: "下午",
  evening: "晚上",
};
export const applicationLabels: Record<ApplicationStatus, string> = {
  Submitted: "已提交申请",
  Waiting: "等待雇主确认",
  Accepted: "已接受（模拟）",
  Withdrawn: "已撤回报名",
};
export const dayLabels = [
  "周日",
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
];
export const formatDate = (date: string) =>
  `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
export function conditions(r: JobPhysicalRequirements): [string, string][] {
  const yesNo = (value: boolean | null, yes: string, no: string) =>
    value === null ? "未说明" : value ? yes : no;
  return [
    ["坐着工作", yesNo(r.seated, "允许坐着完成工作", "需要站着工作")],
    [
      "连续站立",
      r.standingMinutes === null
        ? "未说明"
        : r.standingMinutes === 0
          ? "不需要连续站立"
          : `每次最长 ${r.standingMinutes} 分钟`,
    ],
    [
      "搬运重量",
      r.maxLiftKg === null
        ? "未说明"
        : r.maxLiftKg === 0
          ? "不需要搬运"
          : `最大 ${r.maxLiftKg} 公斤`,
    ],
    ["楼梯", yesNo(r.stairs, "需要上下楼梯", "不需要爬楼梯")],
    ["电梯", yesNo(r.elevator, "有可用电梯", "无电梯")],
    [
      "小字与精细操作",
      yesNo(r.finePrint, "需要辨认小字或精细操作", "无需频繁辨认小字"),
    ],
    [
      "休息安排",
      r.breaksAvailable === false
        ? "没有休息安排"
        : r.breaksAvailable === true
          ? (r.breaks ?? "具体安排未说明")
          : "未说明",
    ],
    [
      "工作环境",
      r.setting === null ? "未说明" : r.setting === "indoor" ? "室内" : "室外",
    ],
    ["照明", r.lighting ?? "未说明"],
    ...workNeedConditions(r),
    ...(r.takeHomeAvailable === true
      ? [
          [
            "领取与交回",
            "带回家前，先确认材料领取、交回时间和验收方式。环境说明指现场情况。",
          ] as [string, string],
        ]
      : []),
    ["其他条件", r.other ?? "未说明"],
  ];
}
