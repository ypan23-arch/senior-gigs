import { test } from "node:test";
import assert from "node:assert/strict";
import { createRepository } from "../src/services/repository.ts";
import {
  emptyProfile,
  isWorkerProfile,
  profileForEditing,
} from "../src/domain/profile.ts";
import { rankJobs } from "../src/domain/matching.ts";

test("optional profile survives reload without changing matching, applications or other user data", () => {
  let raw: string | null = null;
  const storage = {
    read: () => raw,
    write: (s: string) => {
      raw = s;
    },
    clear: () => {
      raw = null;
    },
  };
  const repo = createRepository(storage);
  const original = repo.register("friend-demo", "林阿姨", true);
  repo.apply("beans", true);
  const profile = {
    ...emptyProfile(),
    age: 62,
    gender: "female" as const,
    experience: "纺织厂工作20年",
    certificates: ["驾驶证", "保安员证"],
  };
  repo.saveProfile("林阿姨", profile);
  const reloaded = createRepository(storage).load();
  assert.deepEqual(reloaded.user?.profile, profile);
  assert.equal(reloaded.user?.id, original.user?.id);
  assert.equal(reloaded.applications.length, 1);
  assert.deepEqual(
    rankJobs(reloaded.jobs, reloaded.preferences).map((j) => j.id),
    rankJobs(original.jobs, original.preferences).map((j) => j.id),
  );
  repo.saveProfile("林阿姨", emptyProfile());
  assert.deepEqual(
    createRepository(storage).load().user?.profile,
    emptyProfile(),
  );
  repo.saveProfile("林阿姨", { ...profile, gender: "", age: null });
  assert.equal(createRepository(storage).load().user?.profile?.age, null);
  assert.throws(
    () => repo.saveProfile("林阿姨", { ...profile, age: -1 }),
    /资料/,
  );
});
test("profile validates age, certificate choices and local JPEG photo boundaries", () => {
  assert.equal(isWorkerProfile(emptyProfile()), true);
  for (const age of [-1, 121, NaN, 62.5])
    assert.equal(isWorkerProfile({ ...emptyProfile(), age }), false);
  assert.equal(
    isWorkerProfile({
      ...emptyProfile(),
      photo: "https://example.com/photo.jpg",
    }),
    false,
  );
  assert.equal(
    isWorkerProfile({
      ...emptyProfile(),
      photo: "data:image/svg+xml;base64,abc=",
    }),
    false,
  );
  assert.equal(
    isWorkerProfile({ ...emptyProfile(), certificates: ["unknown"] }),
    false,
  );
  assert.equal(
    isWorkerProfile({ ...emptyProfile(), certificates: ["驾驶证", "驾驶证"] }),
    false,
  );
});

test("legacy certificates move to other skills without losing saved text", () => {
  const legacy = {
    ...emptyProfile(),
    certificates: ["焊工证", "叉车操作证", "保安员证"],
    otherCertificates: "会缝纫",
  };
  assert.equal(isWorkerProfile(legacy), true);
  const edited = profileForEditing(legacy);
  assert.deepEqual(edited.certificates, ["保安员证"]);
  assert.equal(edited.otherCertificates, "会缝纫；焊工证；叉车操作证");
  assert.deepEqual(profileForEditing(edited), edited);
  assert.equal(
    isWorkerProfile({ ...edited, certificates: ["健康证", "保安员证"] }),
    true,
  );
});
