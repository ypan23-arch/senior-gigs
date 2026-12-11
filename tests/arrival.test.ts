import { test } from "node:test";
import assert from "node:assert/strict";
import { arrivalPhase } from "../src/domain/arrival.ts";
test("arrival reminders use China time and distinguish upcoming, started and past", () => {
  const job = { date: "2026-11-23", startTime: "08:00", endTime: "11:00" };
  assert.equal(
    arrivalPhase(job, Date.parse("2026-11-22T23:59:59Z")),
    "upcoming",
  );
  assert.equal(
    arrivalPhase(job, Date.parse("2026-11-23T00:00:00Z")),
    "started",
  );
  assert.equal(arrivalPhase(job, Date.parse("2026-11-23T03:00:00Z")), "past");
});
