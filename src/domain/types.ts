export type VerificationStatus = "Unverified" | "DemoVerified";
export interface CommunityOrganization {
  id: string;
  name: string;
  contactName: string;
  verification: VerificationStatus;
}
export interface Invitation {
  id: string;
  kind: "person" | "community";
  inviterName: string;
  organizationId?: string;
  active: boolean;
}
export interface User {
  id: string;
  name: string;
  invitationId: string;
  consentAt: string;
  profile?: WorkerProfile;
}
export interface CommunityMember {
  id: string;
  name: string;
  note: string;
  invitationId: string;
  createdAt: string;
  registeredAt?: string;
  archived: boolean;
}
export interface WorkerProfile {
  photo: string | null;
  age: number | null;
  gender: "" | "female" | "male" | "other";
  experience: string;
  certificates: string[];
  otherCertificates: string;
}
export interface Employer {
  id: string;
  name: string;
  verification: VerificationStatus;
}
export interface EmployerAccount {
  id: string;
  name: string;
  contactName: string;
  location: string;
}
export type Period = "morning" | "afternoon" | "evening";
export interface UserWorkPreferences {
  maxHours: number;
  maxDistanceKm: number;
  ignoresDistance?: boolean;
  days: number[];
  periods: Period[];
  acceptsTemporary: boolean;
  wantsSeated: boolean;
  maxStandingMinutes: number;
  maxLiftKg: number;
  avoidsStairs: boolean;
  avoidsFinePrint: boolean;
  wantsBreaks: boolean;
  recognizesEnglishLetters?: boolean | null;
  canUseWorkApps?: boolean | null;
  wantsGuidance?: boolean | null;
  wantsTakeHome?: boolean | null;
  wantsQuiet?: boolean | null;
}
// null always means unknown. It must never be interpreted as no requirement.
export interface JobPhysicalRequirements {
  seated: boolean | null;
  standingMinutes: number | null;
  maxLiftKg: number | null;
  stairs: boolean | null;
  elevator: boolean | null;
  finePrint: boolean | null;
  requiresEnglishLetters?: boolean | null;
  requiresWorkApps?: boolean | null;
  guidanceAvailable?: boolean | null;
  takeHomeAvailable?: boolean | null;
  quietEnvironment?: boolean | null;
  breaksAvailable?: boolean | null;
  breaks: string | null;
  setting: "indoor" | "outdoor" | null;
  lighting: string | null;
  other: string | null;
}
export type JobStatus = "Draft" | "PendingReview" | "Published" | "Archived";
export interface PieceworkTerms {
  unit: "件" | "斤豆仁" | "袋";
  exampleQuantity: number;
  acceptance: string;
}
export interface Job {
  id: string;
  employerId: string;
  employerName?: string;
  title: string;
  category: string;
  location: string;
  distanceKm: number;
  date: string;
  startTime: string;
  endTime: string;
  hours: number;
  day: number;
  periods: Period[];
  temporary: boolean;
  pay: number;
  settlement: string;
  paymentMethod?: string;
  // pay is RMB per session, or RMB per piecework.unit when piecework exists.
  // Piece rates must never be presented or sorted as guaranteed session earnings.
  piecework?: PieceworkTerms;
  headcount: number;
  description: string;
  requirements: JobPhysicalRequirements;
  status: JobStatus;
  demo: true;
}
export type ApplicationStatus =
  "Submitted" | "Waiting" | "Accepted" | "Withdrawn";
export interface JobApplication {
  id: string;
  userId: string;
  jobId: string;
  status: ApplicationStatus;
  submittedAt: string;
}
export interface DemoState {
  version: 1;
  jobDateRevision?: 1;
  user: User | null;
  employerAccount?: EmployerAccount;
  communityMembers?: CommunityMember[];
  preferences: UserWorkPreferences;
  applications: JobApplication[];
  jobs: Job[];
  invitations: Invitation[];
}
export type MatchKind = "fit" | "caution" | "unknown";
export interface MatchReason {
  key: string;
  label: string;
  kind: MatchKind;
}
