import type { WorkerProfile } from "./types.ts";
export const certificateOptions = [
  "健康证",
  "保安员证",
  "驾驶证",
  "电工证",
] as const;
const storedCertificateOptions = [
  "健康证",
  "驾驶证",
  "保安员证",
  "电工证",
  "焊工证",
  "叉车操作证",
  "安全员证",
] as const;
export const emptyProfile = (): WorkerProfile => ({
  photo: null,
  age: null,
  gender: "",
  experience: "",
  certificates: [],
  otherCertificates: "",
});
export function isWorkerProfile(value: unknown): value is WorkerProfile {
  if (!value || typeof value !== "object") return false;
  const p = value as WorkerProfile;
  return (
    (p.photo === null ||
      (typeof p.photo === "string" &&
        p.photo.length <= 600_000 &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(p.photo))) &&
    (p.age === null ||
      (Number.isInteger(p.age) && p.age >= 1 && p.age <= 120)) &&
    ["", "female", "male", "other"].includes(p.gender) &&
    typeof p.experience === "string" &&
    p.experience.length <= 300 &&
    Array.isArray(p.certificates) &&
    p.certificates.length <= storedCertificateOptions.length &&
    new Set(p.certificates).size === p.certificates.length &&
    p.certificates.every((c) =>
      (storedCertificateOptions as readonly string[]).includes(c),
    ) &&
    typeof p.otherCertificates === "string" &&
    p.otherCertificates.length <= 200
  );
}
export function profileForEditing(profile: WorkerProfile): WorkerProfile {
  const isCommon = (c: string) =>
    (certificateOptions as readonly string[]).includes(c);
  return {
    ...profile,
    certificates: profile.certificates.filter(isCommon),
    otherCertificates: [
      profile.otherCertificates,
      ...profile.certificates.filter((c) => !isCommon(c)),
    ]
      .filter(Boolean)
      .join("；"),
  };
}
