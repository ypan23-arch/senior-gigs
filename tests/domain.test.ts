import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultPreferences, mockJobs } from "../src/data/mock.ts";
import { jobCategories } from "../src/data/categories.ts";
import { matchJob, rankJobs } from "../src/domain/matching.ts";
import {
  createRepository,
  initialState,
  resolveInvitation,
} from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";
import {
  calculatePiecePay,
  hourlyEquivalent,
  payText,
  sortByHourlyPay,
} from "../src/domain/compensation.ts";
const memory = () => {
  let value: string | null = null;
  return {
    read: () => value,
    write: (next: string) => {
      value = next;
    },
    clear: () => {
      value = null;
    },
  };
};
test("catalog has 20 distinct jobs across exactly five shared categories", () => {
  assert.equal(mockJobs.length, 20);
  assert.equal(new Set(mockJobs.map((j) => j.id)).size, 20);
  assert.equal(new Set(mockJobs.map((j) => j.title)).size, 20);
  assert.equal(jobCategories.length, 5);
  for (const category of jobCategories)
    assert.ok(mockJobs.some((j) => j.category === category));
  assert.ok(
    mockJobs.every((j) =>
      (jobCategories as readonly string[]).includes(j.category),
    ),
  );
});
test("retired seed jobs retain application history without staying in search", () => {
  const storage = memory();
  const repo = createRepository(storage);
  const old = repo.register("friend-demo", "测试", true);
  old.jobs.push({
    ...mockJobs[0],
    id: "event",
    title: "原活动签到",
    category: "活动协助",
  });
  old.applications.push({
    id: "old-application",
    userId: old.user!.id,
    jobId: "event",
    status: "Submitted",
    submittedAt: new Date().toISOString(),
  });
  storage.write(JSON.stringify(old));
  const next = createRepository(storage).load();
  assert.equal(rankJobs(next.jobs, next.preferences).length, 20);
  assert.equal(next.jobs.find((j) => j.id === "event")?.status, "Archived");
  assert.equal(next.jobs.find((j) => j.id === "event")?.title, "原活动签到");
  assert.equal(next.applications[0].jobId, "event");
  assert.equal(isDemoState(next), true);
});
test("each invitation can register, consent and valid invitation are required", () => {
  for (const id of ["friend-demo", "community-demo", "demo-friend-林阿姨"]) {
    const repo = createRepository(memory());
    assert.throws(() => repo.register("invalid", "林阿姨", true));
    assert.throws(() => repo.register(id, "林阿姨", false));
    const state = repo.register(id, "林阿姨", true);
    assert.equal(state.user?.invitationId, id);
    assert.equal(rankJobs(state.jobs, state.preferences).length, 20);
    assert.throws(() => repo.register(id, "另一位", true));
  }
  assert.equal(resolveInvitation("demo-friend-"), null);
});
test("matching exposes unknowns, physical demands and accessible-route uncertainty", () => {
  const plants = mockJobs.find((j) => j.id === "office")!;
  const reasons = matchJob(plants, defaultPreferences);
  assert.equal(reasons.find((r) => r.key === "seated")?.kind, "unknown");
  assert.equal(reasons.find((r) => r.key === "lift")?.kind, "unknown");
  const threads = mockJobs.find((j) => j.id === "threads")!;
  assert.equal(
    matchJob(threads, { ...defaultPreferences, avoidsFinePrint: true }).find(
      (r) => r.key === "print",
    )?.kind,
    "caution",
  );
  assert.equal(
    matchJob(
      mockJobs.find((j) => j.id === "folding")!,
      defaultPreferences,
    ).find((r) => r.key === "stairs")?.kind,
    "caution",
  );
  const warehouse = mockJobs.find((j) => j.id === "warehouse")!;
  assert.ok(
    matchJob(warehouse, defaultPreferences).filter((r) => r.kind === "caution")
      .length >= 4,
  );
});
test("preferences genuinely reorder jobs without excluding mismatches", () => {
  const normal = rankJobs(mockJobs, defaultPreferences);
  const evening = rankJobs(mockJobs, {
    ...defaultPreferences,
    maxDistanceKm: 20,
    periods: ["evening"],
    days: [mockJobs.find((j) => j.id === "market")!.day],
    wantsSeated: false,
    maxStandingMinutes: 120,
    maxLiftKg: 20,
    avoidsStairs: false,
  });
  assert.equal(normal[0].id, "beans");
  assert.equal(evening[0].id, "market");
  assert.equal(evening.length, 20);
  assert.equal(
    matchJob(
      mockJobs.find((j) => j.id === "shop")!,
      defaultPreferences,
    ).find((r) => r.key === "time")?.kind,
    "fit",
  );
  assert.equal(
    matchJob(
      mockJobs.find((j) => j.id === "shop")!,
      { ...defaultPreferences, periods: ["morning"] },
    ).find((r) => r.key === "time")?.kind,
    "caution",
  );
});
test("application requires confirmed intent, is idempotent, and progresses only in demo controls", () => {
  const storage = memory();
  const repo = createRepository(storage);
  assert.throws(() => repo.apply("beans", true));
  repo.register("friend-demo", "林阿姨", true);
  assert.throws(() => repo.apply("beans", false));
  assert.throws(() => repo.apply("not-a-job", true));
  repo.apply("beans", true);
  const state = repo.apply("beans", true);
  assert.equal(state.applications.length, 1);
  assert.equal(state.applications[0].status, "Submitted");
  const restored = createRepository(storage);
  assert.equal(restored.load().applications[0].status, "Submitted");
  assert.equal(
    restored.advanceApplication(state.applications[0].id).applications[0]
      .status,
    "Waiting",
  );
  assert.equal(
    restored.advanceApplication(state.applications[0].id).applications[0]
      .status,
    "Accepted",
  );
});
test("draft and pending review jobs are invisible until demo approval", () => {
  const repo = createRepository(memory());
  const draft = { ...mockJobs[0], id: "employer-test", title: "测试纺织零工" };
  assert.throws(() => repo.saveDraft({ ...draft, hours: -1 }));
  let state = repo.saveDraft(draft);
  assert.equal(state.jobs.at(-1)?.status, "Draft");
  assert.equal(rankJobs(state.jobs, state.preferences).length, 20);
  assert.throws(() => repo.approveJob(draft.id));
  state = repo.submitJob(draft.id);
  assert.equal(rankJobs(state.jobs, state.preferences).length, 20);
  repo.register("community-demo", "测试用户", true);
  assert.throws(() => repo.apply(draft.id, true));
  state = repo.approveJob(draft.id);
  assert.equal(rankJobs(state.jobs, state.preferences).length, 21);
  assert.throws(() => repo.saveDraft(draft));
  assert.equal(repo.apply(draft.id, true).applications.length, 1);
});
test("refresh preserves preferences; corruption and storage failures give visible warnings", () => {
  const storage = memory(),
    repo = createRepository(storage);
  repo.register("community-demo", "测试用户", true);
  repo.savePreferences({ ...defaultPreferences, maxHours: 2 });
  assert.equal(createRepository(storage).load().preferences.maxHours, 2);
  assert.equal(isDemoState({ ...initialState(), preferences: {} }), false);
  storage.write("{broken");
  const corrupt = createRepository(storage);
  assert.equal(corrupt.load().jobs.length, 20);
  assert.ok(corrupt.warning());
  const blocked = createRepository({
    read: () => null,
    write: () => {
      throw new Error("Quota exceeded");
    },
    clear() {},
  });
  assert.equal(
    blocked.register("friend-demo", "测试用户", true).user?.name,
    "测试用户",
  );
  assert.ok(blocked.warning());
  assert.equal(repo.reset().user, null);
  assert.equal(createRepository(storage).load().jobs.length, 20);
});
test("piecework preserves units, does not promise hourly earnings and handles decimal money", () => {
  const beans = mockJobs.find((j) => j.id === "beans")!;
  const threads = mockJobs.find((j) => j.id === "threads")!;
  assert.equal(payText(beans), "¥1.5 / 斤豆仁（计件）");
  assert.equal(payText(threads), "¥0.3 / 件（计件）");
  assert.equal(calculatePiecePay(threads.pay, 100), 30);
  assert.equal(calculatePiecePay(beans.pay, 10.5), 15.75);
  assert.equal(calculatePiecePay(0.3, 3), 0.9);
  assert.equal(calculatePiecePay(0.3, 0), 0);
  assert.equal(calculatePiecePay(0.3, -1), null);
  assert.equal(calculatePiecePay(0.3, NaN), null);
  assert.equal(hourlyEquivalent(beans), null);
  const ranked = sortByHourlyPay(mockJobs);
  assert.equal(ranked[0].id, "warehouse");
  assert.ok(ranked.slice(-2).every((j) => !!j.piecework));
});
test("seed compensation updates survive old saved data without losing the user or applications", () => {
  const storage = memory(),
    repo = createRepository(storage);
  repo.register("friend-demo", "测试", true);
  const saved = repo.apply("beans", true);
  saved.jobs[0].pay = 75;
  delete saved.jobs[0].piecework;
  storage.write(JSON.stringify(saved));
  const restored = createRepository(storage).load();
  assert.equal(restored.jobs[0].pay, 1.5);
  assert.equal(restored.jobs[0].piecework?.unit, "斤豆仁");
  assert.equal(restored.user?.name, "测试");
  assert.equal(restored.applications.length, 1);
});
