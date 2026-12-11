import { test } from "node:test";
import assert from "node:assert/strict";
import { createRepository, resolveInvitation, initialState } from "../src/services/repository.ts";
import { isDemoState } from "../src/services/storage.ts";

function fixture() {
  let raw: string | null = null;
  const storage = { read: () => raw, write: (value: string) => { raw = value; }, clear: () => { raw = null; } };
  return { repo: createRepository(storage), storage };
}

test("community invitations persist independently of worker and employer data", () => {
  const { repo, storage } = fixture();
  repo.register("friend-demo", "Worker", true);
  repo.saveEmployerAccount({ name: "Shop", contactName: "Owner", location: "Gusu" });
  const before = repo.snapshot();
  const created = repo.createCommunityInvite("  王阿姨  ", " 下午方便联系 ");
  const member = created.communityMembers![0];
  assert.equal(member.name, "王阿姨");
  assert.equal(member.note, "下午方便联系");
  assert.equal(resolveInvitation(member.invitationId, created.invitations)?.kind, "community");
  assert.deepEqual(created.user, before.user);
  assert.deepEqual(created.employerAccount, before.employerAccount);
  assert.deepEqual(created.applications, before.applications);
  assert.deepEqual(createRepository(storage).load().communityMembers, created.communityMembers);
  assert.throws(() => repo.createCommunityInvite(" ", ""));
  assert.throws(() => repo.updateCommunityMember(member.id, "Name", "x".repeat(201)));
  assert.equal(repo.snapshot().communityMembers![0].name, "王阿姨");
});

test("archiving disables invitations and restoring permits consent-based registration", () => {
  const { repo, storage } = fixture();
  const created = repo.createCommunityInvite("王阿姨", "");
  const member = created.communityMembers![0];
  const archived = repo.archiveCommunityMember(member.id, true);
  assert.equal(resolveInvitation(member.invitationId, archived.invitations), null);
  assert.throws(() => repo.register(member.invitationId, "王阿姨", true));
  repo.archiveCommunityMember(member.id, false);
  assert.throws(() => repo.register(member.invitationId, "王阿姨", false));
  assert.equal(repo.snapshot().communityMembers![0].registeredAt, undefined);
  const registered = repo.register(member.invitationId, "王女士", true);
  assert.equal(registered.communityMembers![0].registeredAt, registered.user!.consentAt);
  assert.equal(registered.communityMembers![0].name, "王女士");
  const saved = repo.updateCommunityMember(member.id, "王姨", "联系记录");
  assert.equal(saved.user!.name, "王女士");
  assert.equal(saved.communityMembers![0].name, "王姨");
  const removed = repo.archiveCommunityMember(member.id, true);
  assert.equal(removed.user!.id, registered.user!.id);
  assert.equal(createRepository(storage).load().communityMembers![0].archived, true);
});

test("old records load without a community roster and invalid members are rejected", () => {
  assert.equal(isDemoState(initialState()), true);
  assert.equal(isDemoState({ ...initialState(), communityMembers: [null] }), false);
  const { repo } = fixture();
  const state = repo.createCommunityInvite("Test", "");
  assert.equal(isDemoState(state), true);
  assert.equal(isDemoState({ ...state, communityMembers: [{ ...state.communityMembers![0], archived: "yes" }] }), false);
});
