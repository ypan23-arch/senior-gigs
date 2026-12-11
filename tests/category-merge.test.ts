import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, createRepository } from "../src/services/repository.ts";
import { mockJobs } from "../src/data/mock.ts";
import { normalizeJobCategory } from "../src/data/categories.ts";
import { matchesJobSearch } from "../src/domain/search.ts";

test("stocking and packing share one category without dropping any seed job", () => {
  assert.equal(mockJobs.length, 20);
  const merged = mockJobs.filter((job) => job.category === "理货分拣");
  assert.equal(merged.length, 4);
  for (const name of [
    "门店理货",
    "包装分拣",
    "门店整理",
    "仓储分拣",
    "理货分拣",
  ]) {
    assert.equal(normalizeJobCategory(name), "理货分拣");
    assert.ok(merged.every((job) => matchesJobSearch(job, name)));
  }
});

test("saved custom jobs and applications survive category migration without changing dates or pay", () => {
  const state = initialState();
  state.jobs.push({
    ...mockJobs[0],
    id: "custom-stock",
    category: "门店理货",
    status: "Draft",
  });
  state.jobs.push({ ...mockJobs[0], id: "custom-pack", category: "包装分拣" });
  state.applications.push({
    id: "applied",
    jobId: "custom-pack",
    userId: "u1",
    status: "Submitted",
    submittedAt: "2026-12-11T00:00:00Z",
  });
  let stored = JSON.stringify(state);
  const storage = {
    read: () => stored,
    write: (value: string) => {
      stored = value;
    },
    clear: () => {},
  };
  const loaded = createRepository(storage).load();
  assert.deepEqual(loaded.applications, state.applications);
  for (const id of ["custom-stock", "custom-pack"]) {
    const old = state.jobs.find((job) => job.id === id)!;
    assert.deepEqual(
      loaded.jobs.find((job) => job.id === id),
      { ...old, category: "理货分拣" },
    );
  }
  assert.deepEqual(createRepository(storage).load(), loaded);
});
