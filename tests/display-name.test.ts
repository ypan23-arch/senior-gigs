import { test } from "node:test";
import assert from "node:assert/strict";
import { displayName } from "../src/ui/displayName.ts";
test("legacy demo name suffixes are removed including mixed brackets", () => {
  for (const value of [
    "苏阿姨（演示）",
    "苏阿姨(演示)",
    "苏阿姨{演示)",
    "苏阿姨 ｛ 演示 ｝",
    "苏阿姨 (Demo)",
    "苏阿姨（演示）(模拟)",
  ])
    assert.equal(displayName(value), "苏阿姨");
});
test("display names retain meaningful brackets and non-suffix text", () => {
  for (const value of [
    "苏阿姨",
    "苏阿姨（社区）",
    "演示工作室",
    "苏阿姨（演示经验）",
    "（演示）",
  ])
    assert.equal(displayName(value), value);
});
