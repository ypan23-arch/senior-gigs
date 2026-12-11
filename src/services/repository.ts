import {
  defaultPreferences,
  community,
  employers,
  invitations,
  mockJobs,
} from "../data/mock.ts";
import { normalizeJobCategory } from "../data/categories.ts";
import type {
  DemoState,
  Invitation,
  Job,
  UserWorkPreferences,
  WorkerProfile,
  EmployerAccount,
} from "../domain/types.ts";
import { isWorkerProfile } from "../domain/profile.ts";
import { shiftJobMonth } from "../domain/jobDates.ts";
import { isDemoState, type StorageAdapter } from "./storage.ts";
export const initialState = (): DemoState =>
  structuredClone({
    version: 1,
    jobDateRevision: 1,
    user: null,
    preferences: defaultPreferences,
    jobs: mockJobs,
    applications: [],
    invitations,
  });
export function resolveInvitation(
  id: string,
  saved: Invitation[] = invitations,
): Invitation | null {
  const preset = saved.find((i) => i.id === id);
  if (preset) return preset.active ? { ...preset } : null;
  // Deliberately unsigned and forgeable; classroom demo only, not authentication.
  if (id.startsWith("demo-friend-")) {
    const inviterName = id.slice("demo-friend-".length).trim();
    if (inviterName.length > 0 && inviterName.length <= 24)
      return { id, inviterName, kind: "person", active: true };
  }
  return null;
}
export function createRepository(storage: StorageAdapter) {
  let state = initialState();
  let warning = "";
  const persist = () => {
    try {
      storage.write(JSON.stringify(state));
      warning = "";
    } catch {
      warning = "浏览器未能保存。当前仍可体验，但刷新后可能丢失本次更改。";
    }
    return structuredClone(state);
  };
  const requireUser = () => {
    if (!state.user) throw new Error("请先通过熟人或社区邀请完成登记。");
    return state.user;
  };
  return {
    load() {
      try {
        const raw = storage.read();
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (!isDemoState(parsed)) throw new Error("Invalid saved demo");
          state = parsed;
          state.preferences.ignoresDistance = false;
          // Refresh immutable seed jobs after a demo-content update while retaining
          // the user's registration, preferences, applications and employer drafts.
          const seedIds = new Set(mockJobs.map((job) => job.id));
          state.jobs = [
            ...structuredClone(mockJobs),
            ...parsed.jobs
              .filter((job) => !seedIds.has(job.id))
              .map((job): Job => ({
                ...(parsed.jobDateRevision === 1 ? job : shiftJobMonth(job)),
                category: normalizeJobCategory(job.category),
                status: ["event", "plants"].includes(job.id)
                  ? "Archived"
                  : job.status,
              })),
          ];
          if (state.jobDateRevision !== 1) {
            state.jobDateRevision = 1;
            persist();
          }
        }
      } catch {
        warning =
          "未能读取已保存的演示，已使用初始示例。您可以在 Demo 中重置。";
      }
      return structuredClone(state);
    },
    snapshot: () => structuredClone(state),
    warning: () => warning,
    createCommunityInvite(name: string, note: string) {
      const id = crypto.randomUUID();
      const invitationId = `community-local-${id}`;
      const member = {
        id,
        name: name.trim(),
        note: note.trim(),
        invitationId,
        createdAt: new Date().toISOString(),
        archived: false,
      };
      const members = [member, ...(state.communityMembers ?? [])];
      if (!isDemoState({ ...state, communityMembers: members }))
        throw new Error("请填写称呼（最多24字），备注不超过200字。");
      state.communityMembers = members;
      state.invitations.push({
        id: invitationId,
        kind: "community",
        inviterName: community.contactName,
        organizationId: community.id,
        active: true,
      });
      return persist();
    },
    updateCommunityMember(id: string, name: string, note: string) {
      const member = state.communityMembers?.find((m) => m.id === id);
      if (!member) throw new Error("找不到这位用户。");
      const members = state.communityMembers!.map((m) =>
        m.id === id ? { ...m, name: name.trim(), note: note.trim() } : m,
      );
      if (!isDemoState({ ...state, communityMembers: members }))
        throw new Error("请填写称呼（最多24字），备注不超过200字。");
      state.communityMembers = members;
      return persist();
    },
    archiveCommunityMember(id: string, archived: boolean) {
      const member = state.communityMembers?.find((m) => m.id === id);
      if (!member) throw new Error("找不到这位用户。");
      member.archived = archived;
      const invitation = state.invitations.find(
        (i) => i.id === member.invitationId,
      );
      if (invitation) invitation.active = !archived;
      return persist();
    },
    saveEmployerAccount(value: Omit<EmployerAccount, "id">) {
      const account = {
        id:
          state.employerAccount?.id ?? `local-employer-${crypto.randomUUID()}`,
        name: value.name.trim(),
        contactName: value.contactName.trim(),
        location: value.location.trim(),
      };
      if (!isDemoState({ ...state, employerAccount: account }))
        throw new Error("请填写雇主名称、联系人和所在区域。");
      state.employerAccount = account;
      state.jobs = state.jobs.map((j) =>
        j.employerId === account.id ? { ...j, employerName: account.name } : j,
      );
      return persist();
    },
    register(invitationId: string, name: string, consent: boolean) {
      const invitation = resolveInvitation(invitationId, state.invitations);
      if (!invitation) throw new Error("邀请无效，请返回并选择一个演示邀请。");
      if (!consent) throw new Error("请在本人知情同意后继续。");
      if (!name.trim() || name.trim().length > 24)
        throw new Error("请填写 1–24 字的称呼，可使用化名。");
      if (state.user)
        throw new Error(
          "当前已有演示用户。请在 Demo 页面重置后演示另一种注册。",
        );
      state.user = {
        id: crypto.randomUUID(),
        name: name.trim(),
        invitationId,
        consentAt: new Date().toISOString(),
      };
      // New users choose availability explicitly; existing preferences are retained.
      state.preferences.days = [];
      state.preferences.periods = [];
      if (!state.invitations.some((i) => i.id === invitation.id))
        state.invitations.push(invitation);
      const member = state.communityMembers?.find(
        (m) => m.invitationId === invitationId,
      );
      if (member) {
        member.registeredAt = state.user.consentAt;
        member.name = state.user.name;
      }
      return persist();
    },
    saveProfile(name: string, profile: WorkerProfile) {
      const user = requireUser();
      if (!name.trim() || name.trim().length > 24)
        throw new Error("请填写 1–24 字的称呼，可使用化名。");
      if (!isWorkerProfile(profile))
        throw new Error("请检查年龄、照片和个人资料的填写内容。");
      state.user = {
        ...user,
        name: name.trim(),
        profile: structuredClone(profile),
      };
      return persist();
    },
    savePreferences(preferences: UserWorkPreferences) {
      requireUser();
      if (!preferences.days.length || !preferences.periods.length)
        throw new Error("请至少选择一天和一个时段。");
      if (!isDemoState({ ...state, preferences }))
        throw new Error("请检查工作偏好的填写内容。");
      state.preferences = structuredClone({
        ...preferences,
        ignoresDistance: false,
      });
      return persist();
    },
    apply(jobId: string, confirmed: boolean) {
      const user = requireUser();
      if (!confirmed) throw new Error("请先确认申请意愿。");
      if (!state.jobs.some((j) => j.id === jobId && j.status === "Published"))
        throw new Error("此岗位暂不可申请。");
      const previous = state.applications.find(
        (a) => a.userId === user.id && a.jobId === jobId,
      );
      if (previous?.status === "Withdrawn") {
        previous.status = "Submitted";
        previous.submittedAt = new Date().toISOString();
      } else if (!previous)
        state.applications.unshift({
          id: crypto.randomUUID(),
          userId: user.id,
          jobId,
          status: "Submitted",
          submittedAt: new Date().toISOString(),
        });
      return persist();
    },
    withdrawApplication(id: string) {
      const user = requireUser();
      const application = state.applications.find(
        (a) => a.id === id && a.userId === user.id,
      );
      if (!application) throw new Error("找不到这条申请。");
      if (application.status === "Accepted")
        throw new Error("老板已经同意，请先联系协商。");
      application.status = "Withdrawn";
      return persist();
    },
    advanceApplication(id: string) {
      const user = requireUser();
      const application = state.applications.find(
        (a) => a.id === id && a.userId === user.id,
      );
      if (!application) throw new Error("找不到这条申请。");
      if (application.status === "Withdrawn")
        throw new Error("报名已撤回，不能继续处理。");
      application.status =
        application.status === "Submitted" ? "Waiting" : "Accepted";
      return persist();
    },
    saveDraft(job: Job) {
      if (
        job.employerId !== state.employerAccount?.id &&
        employers.find((e) => e.id === job.employerId)?.verification !==
          "DemoVerified"
      )
        throw new Error("仅模拟审核通过的雇主可以发布。");
      if (
        !job.title.trim() ||
        !job.description.trim() ||
        !job.location.trim() ||
        !job.settlement.trim() ||
        job.pay <= 0 ||
        job.hours <= 0 ||
        job.hours > 12 ||
        job.headcount < 1 ||
        job.distanceKm < 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(job.date)
      )
        throw new Error("请完整填写岗位信息，并确认结束时间晚于开始时间。");
      const draft = {
        ...structuredClone(job),
        category: normalizeJobCategory(job.category),
        ...(job.employerId === state.employerAccount?.id
          ? { employerName: state.employerAccount.name }
          : {}),
        status: "Draft" as const,
        demo: true as const,
      };
      if (!isDemoState({ ...state, jobs: [draft] }))
        throw new Error("岗位条件格式不正确。");
      const existing = state.jobs.find((j) => j.id === draft.id);
      if (existing && existing.status !== "Draft")
        throw new Error("已提交的岗位不能覆盖为草稿。");
      state.jobs = [...state.jobs.filter((j) => j.id !== draft.id), draft];
      return persist();
    },
    submitJob(id: string) {
      const job = state.jobs.find((j) => j.id === id && j.status === "Draft");
      if (!job) throw new Error("请先保存并预览岗位草稿。");
      job.status = "PendingReview";
      return persist();
    },
    approveJob(id: string) {
      const job = state.jobs.find(
        (j) => j.id === id && j.status === "PendingReview",
      );
      if (!job) throw new Error("只能审核待平台审核的岗位。");
      job.status = "Published";
      return persist();
    },
    reset() {
      state = initialState();
      return persist();
    },
  };
}
export type DemoRepository = ReturnType<typeof createRepository>;
