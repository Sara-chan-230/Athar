/**
 * ATHAR — Human Impact Control Center
 * Shared domain types for the frontend-only admin prototype.
 * No API / no database: every type below is fed by local mock data.
 */

export type CampaignKind = "financial" | "volunteer";

export type CampaignStatus =
  | "draft"
  | "active"
  | "closed"
  | "cancelled"
  | "archived";

export type CampaignAction =
  | "publish"
  | "close"
  | "cancel"
  | "archive"
  | "restore"
  | "delete";

export type EventType =
  | "created"
  | "published"
  | "donation"
  | "participant"
  | "closed"
  | "cancelled"
  | "archived"
  | "restored"
  | "note";

export interface CampaignEvent {
  id: string;
  type: EventType;
  date: string;
  label: string;
  by?: string;
}

export interface AdminCampaign {
  id: string;
  kind: CampaignKind;
  title: string;
  category: string;
  city: string;
  description: string;
  status: CampaignStatus;
  goalAmount: number;
  /** Collected amount. Never reset — closing/cancelling preserves it. */
  raisedAmount: number;
  /** Number of donation records attached (completed + pending + refunded). */
  donationCount: number;
  participantCount: number;
  sessionCount: number;
  completedSessionCount: number;
  createdAt: string;
  publishedAt?: string;
  endedAt?: string;
  cancelReason?: string;
  closeNote?: string;
  archiveNote?: string;
  coverImage?: string;
  coverAlt?: string;
  coverVideo?: string;
  isFeatured?: boolean;
  volunteerRequirements?: string;
  volunteersNeeded?: number;
  volunteerMinimumAge?: number;
  volunteerMinimumIntervalDays?: number;
  volunteerRequiresApproval?: boolean;
  events: CampaignEvent[];
}

export interface CampaignMediaFiles {
  coverImageFile?: File;
  coverVideoFile?: File;
}

export interface CreateDraftCampaignInput extends CampaignMediaFiles {
  title: string;
  kind: AdminCampaign["kind"];
  city: string;
  category: string;
  goalAmount: number;
  description: string;
  volunteerRequirements?: string;
  volunteersNeeded?: number;
  volunteerMinimumAge?: number;
  volunteerMinimumIntervalDays?: number;
  volunteerRequiresApproval?: boolean;
  coverImage?: string;
  coverVideo?: string;
}

export type AdminCampaignPatch = Partial<AdminCampaign> & CampaignMediaFiles;

export type DonationMethod = "card" | "bank" | "cash" | "wallet" | "demo";
export type DonationStatus = "completed" | "pending" | "refunded" | "failed" | "demo";

export interface DonationRecord {
  id: string;
  reference: string;
  transactionRef: string;
  receiptNumber?: string;
  campaignId: string;
  campaignTitle: string;
  donorName: string;
  donorEmail: string;
  donorAccountEmail?: string;
  donorPhone?: string;
  donorCity?: string;
  isAnonymous?: boolean;
  message?: string;
  amount: number;
  currency: "MAD";
  method: DonationMethod;
  status: DonationStatus;
  date: string;
  receiptIssued: boolean;
  refundedAt?: string;
  refundReason?: string;
}

export interface DonationStats {
  completedVolume: number;
  completedCount: number;
  receiptsReady: number;
  pendingCount: number;
  refundedCount: number;
  demoCount: number;
  demoVolume: number;
}

export type AidStatus =
  | "pending"
  | "in_review"
  | "need_info"
  | "approved"
  | "rejected"
  | "fulfilled";

export type AidUrgency = "critical" | "high" | "standard";

export interface AidDocument {
  id: string;
  name: string;
  docType:
    | "Identity"
    | "Proof of Address"
    | "Medical"
    | "Certificate"
    | "Evidence Photo"
    | "Financial";
  format: "pdf" | "image";
  uploadedAt: string;
  size: string;
  verified: boolean;
  previewUrl?: string;
  notes: string;
}

export interface AidDecisionEntry {
  id: string;
  previousStatus: AidStatus;
  newStatus: AidStatus;
  admin: string;
  at: string;
  decision: string;
  note: string;
}

export interface AidRequest {
  id: string;
  beneficiaryProfileId?: string;
  reference: string;
  title: string;
  beneficiary: string;
  beneficiaryEmail: string;
  beneficiaryPhone: string;
  household: number;
  city: string;
  address: string;
  registeredAt: string;
  verificationStatus: "verified" | "pending";
  nationalIdMasked: string;
  category: "Medical" | "Food" | "Education" | "Housing" | "Livelihood";
  assistanceType: string;
  requestedQuantity: string;
  affectedPeople: number;
  amount: number;
  urgency: AidUrgency;
  status: AidStatus;
  submittedAt: string;
  summary: string;
  situation: string;
  whyNeeded: string;
  additionalInfo?: string;
  documents: AidDocument[];
  decisionHistory: AidDecisionEntry[];
  assignedTo?: string;
}

export type DistributionStatus =
  | "pending"
  | "preparing"
  | "assigned"
  | "in_transit"
  | "in_progress"
  | "delivered"
  | "verified"
  | "issue"
  | "cancelled";

export interface DistributionTimelineEntry {
  id: string;
  label: string;
  at: string;
  by: string;
}

export interface Distribution {
  id: string;
  reference: string;
  title: string;
  region: string;
  location: string;
  campaignTitle: string;
  linkedRequestRef?: string;
  beneficiaryName: string;
  items: string;
  quantity: number;
  beneficiaries: number;
  status: DistributionStatus;
  progressPct: number;
  coordinator: string;
  distributorId?: string;
  distributorName: string;
  plannedFor: string;
  note?: string;
  deliveryConfirmation?: string;
  proofId?: string;
  proofName?: string;
  proofMimeType?: string;
  proofUploadedAt?: string;
  reportedProblem?: string;
  timeline: DistributionTimelineEntry[];
}

export type VolunteerProfileStatus = "pending" | "approved" | "rejected" | "need_info";

export interface VolunteerCertificate {
  id: string;
  name: string;
  format: "pdf" | "image";
  uploadedAt: string;
  verified: boolean;
  previewUrl?: string;
  notes: string;
}

export interface VolunteerProfileReview {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  birthDate: string;
  age: number;
  skills: string[];
  experience: string;
  intro: string;
  motivation: string;
  availability: string;
  bloodType?: string;
  certificates: VolunteerCertificate[];
  status: VolunteerProfileStatus;
  adminNote?: string;
  submittedAt: string;
}

export type ApplicationStatus = "pending" | "approved" | "rejected";
export type AttendanceState = "pending" | "checked_in" | "attended" | "absent";

export interface VolunteerApplicationRecord {
  id: string;
  userId: string;
  name: string;
  email: string;
  campaignId: string;
  campaignTitle: string;
  sessionId: string;
  sessionTitle: string;
  sessionDate: string;
  location: string;
  city: string;
  availability: string;
  skills: string;
  requirements: string;
  motivation: string;
  capacity: number;
  enrolledCount: number;
  status: ApplicationStatus;
  attendance: AttendanceState;
  rejectionReason?: string;
  appliedAt: string;
}

export interface VolunteerSession {
  id: string;
  campaignId: string;
  title: string;
  date: string;
  location: string;
  capacity: number;
  registeredCount: number;
  attended: number;
  completed: boolean;
  status: "upcoming" | "completed" | "cancelled";
}

export type UserRole = "admin" | "helper" | "beneficiary" | "distributor";
export type UserStatus = "active" | "pending" | "suspended";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  city: string;
  joinedAt: string;
  verified: boolean;
  contribution: string;
  maskedNationalId?: string;
  volunteerProfileId?: string;
  distributorProfileId?: string;
  beneficiaryProfileId?: string;
  volunteerProfileStatus?: VolunteerProfileStatus;
  householdSize?: number;
  address?: string;
}

export type PostStatus = "draft" | "pending" | "published" | "rejected" | "hidden";
export type MediaType = "text" | "image" | "gallery" | "video";

export interface FlaggedComment {
  id: string;
  author: string;
  text: string;
  reportedAt: string;
  reason: string;
  status: "open" | "dismissed" | "removed";
}

export interface CommunityPost {
  id: string;
  author: string;
  authorRole: string;
  city: string;
  category: string;
  mediaType: MediaType;
  title: string;
  excerpt: string;
  status: PostStatus;
  featured: boolean;
  likes: number;
  comments: number;
  reports: number;
  reportReason?: string;
  publishedAt: string;
  image?: string;
  galleryUrls?: string[];
  videoUrl?: string;
  flaggedComments?: FlaggedComment[];
}

export type ActivityTone = "financial" | "aid" | "volunteer" | "system" | "alert";

export interface ActivityItem {
  id: string;
  tone: ActivityTone;
  title: string;
  detail: string;
  at: string;
  route?: string;
}

export type TaskSeverity = "critical" | "high" | "normal";

export interface PriorityTask {
  id: string;
  label: string;
  detail: string;
  count: number;
  severity: TaskSeverity;
  route: string;
}

export interface AdminNotification {
  id: string;
  type: "aid" | "beneficiary" | "volunteer" | "donation" | "report" | "distribution" | "campaign";
  title: string;
  message: string;
  at: string;
  read: boolean;
  route: string;
}

export interface Toast {
  id: string;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}
