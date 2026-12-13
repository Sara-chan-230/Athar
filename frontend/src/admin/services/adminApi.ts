import { API_BASE_URL, apiRequest, fetchPlatformMeta } from "../../services/apiClient";
import type {
  ActivityItem,
  AdminCampaign,
  AdminCampaignPatch,
  AdminNotification,
  AdminUser,
  AidDocument,
  AidRequest,
  CommunityPost,
  CreateDraftCampaignInput,
  Distribution,
  DonationRecord,
  DonationStats,
  VolunteerApplicationRecord,
  VolunteerProfileReview,
  VolunteerSession,
} from "../types";
import type { PlatformSettings } from "../state/AdminStore";

type Row = Record<string, unknown>;

export interface AdminWorkspace {
  campaigns: AdminCampaign[];
  donations: DonationRecord[];
  donationStats: DonationStats;
  aidRequests: AidRequest[];
  distributions: Distribution[];
  volunteerProfiles: VolunteerProfileReview[];
  applications: VolunteerApplicationRecord[];
  sessions: VolunteerSession[];
  users: AdminUser[];
  posts: CommunityPost[];
  activity: ActivityItem[];
  notifications: AdminNotification[];
  settings: PlatformSettings;
}

const object = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : {};
const list = (value: unknown): Row[] =>
  Array.isArray(value) ? value.map(object) : [];
const text = (row: Row, key: string, fallback = ""): string => {
  const value = row[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
};
const number = (row: Row, key: string, fallback = 0): number => {
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : fallback;
};
const bool = (row: Row, key: string): boolean => row[key] === true || row[key] === 1;
const relation = (row: Row, key: string): Row => object(row[key]);
const relationList = (row: Row, key: string): Row[] => list(row[key]);
const id = (row: Row): string => text(row, "id");
const pageItems = (value: unknown): Row[] => {
  const response = object(value);
  return list(response.data ?? value);
};
async function fetchAllPages(path: string): Promise<Row[]> {
  const endpoint = `${path}?per_page=100`;
  const firstPage = await apiRequest<unknown>(endpoint);
  const first = object(firstPage);
  const results = list(first.data);
  const lastPage = Math.max(1, number(first, "last_page", 1));
  if (lastPage > 1) {
    const remaining = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, index) =>
        apiRequest<unknown>(`${endpoint}&page=${index + 2}`),
      ),
    );
    for (const page of remaining) results.push(...pageItems(page));
  }
  return results;
}
const numberId = (value: string | undefined): number | undefined =>
  value && /^\d+$/.test(value) ? Number(value) : undefined;
const publicFileUrl = (path: string) =>
  path.startsWith("http://") || path.startsWith("https://")
    ? path
    : path.startsWith("/images/")
      ? path
    : `${API_BASE_URL}/storage/${path.replace(/^\/+/, "")}`;

function dataUrlFile(value: string, name: string): File | undefined {
  const match = /^data:([^;,]+);base64,(.+)$/.exec(value);
  if (!match) return undefined;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  const extension = match[1].split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
  return new File([bytes], `${name}.${extension}`, { type: match[1] });
}

function formBody(values: Record<string, unknown>, files: Array<{ key: string; file: File }>): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      value.forEach((item) => body.append(`${key}[]`, String(item)));
    } else {
      body.append(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    }
  }
  for (const { key, file } of files) body.append(key, file);
  return body;
}

function mapCampaign(row: Row): AdminCampaign {
  const category = relation(row, "category");
  const city = relation(row, "city");
  const financial = relation(row, "financial_details");
  const volunteer = relation(row, "volunteer_details");
  const events = relationList(row, "status_histories").map((event) => ({
    id: id(event),
    type: "note" as const,
    date: text(event, "created_at"),
    label: `${text(event, "previous_status")} → ${text(event, "new_status")}${text(event, "note") ? ` — ${text(event, "note")}` : ""}`,
  }));
  const sessions = relationList(row, "sessions");
  const sessionCapacity = sessions.reduce((total, session) => total + number(session, "capacity"), 0);
  const completedSessions = sessions.filter((session) => session.status === "completed");
  return {
    id: id(row),
    kind: text(row, "type", "financial") === "volunteer" ? "volunteer" : "financial",
    title: text(row, "title"),
    category: text(category, "name", "Uncategorized"),
    city: text(city, "name", "Morocco"),
    description: text(row, "description", text(row, "summary")),
    status: text(row, "status", "draft") as AdminCampaign["status"],
    goalAmount: number(financial, "goal_amount"),
    raisedAmount: number(row, "donations_sum_amount"),
    donationCount: number(row, "donations_count"),
    participantCount: sessions.reduce((total, session) => total + number(session, "applications_count"), 0),
    sessionCount: number(row, "sessions_count", sessions.length),
    completedSessionCount: completedSessions.length,
    createdAt: text(row, "created_at"),
    publishedAt: text(row, "published_at") || undefined,
    endedAt: text(row, "ended_at") || undefined,
    coverImage: text(row, "cover_image_path") ? publicFileUrl(text(row, "cover_image_path")) : undefined,
    coverAlt: text(row, "cover_alt") || undefined,
    coverVideo: text(row, "cover_video_path") ? publicFileUrl(text(row, "cover_video_path")) : undefined,
    isFeatured: bool(row, "is_featured"),
    volunteerRequirements: text(volunteer, "requirements") || undefined,
    volunteersNeeded: volunteer.volunteers_needed === null || volunteer.volunteers_needed === undefined
      ? sessionCapacity || undefined
      : number(volunteer, "volunteers_needed"),
    volunteerMinimumAge: volunteer.minimum_age === null || volunteer.minimum_age === undefined
      ? undefined
      : number(volunteer, "minimum_age"),
    volunteerMinimumIntervalDays: volunteer.minimum_interval_days === null || volunteer.minimum_interval_days === undefined
      ? undefined
      : number(volunteer, "minimum_interval_days"),
    volunteerRequiresApproval: bool(volunteer, "requires_approval"),
    events: [
      { id: `created-${id(row)}`, type: "created", date: text(row, "created_at"), label: "Campaign created" },
      ...events,
    ],
  };
}

function mapDonation(row: Row): DonationRecord {
  const campaign = relation(row, "campaign");
  const user = relation(row, "user");
  const status = text(row, "status", "pending");
  return {
    id: id(row),
    reference: text(row, "reference"),
    transactionRef: text(row, "transaction_reference"),
    receiptNumber: text(row, "receipt_number") || undefined,
    campaignId: text(row, "campaign_id"),
    campaignTitle: text(campaign, "title", "Campaign"),
    donorName: text(row, "donor_name"),
    donorEmail: text(row, "donor_email"),
    donorAccountEmail: text(user, "email") || undefined,
    donorPhone: text(row, "donor_phone") || undefined,
    donorCity: text(row, "donor_city") || undefined,
    isAnonymous: bool(row, "is_anonymous"),
    message: text(row, "message") || undefined,
    amount: number(row, "amount"),
    currency: "MAD",
    method: text(row, "method", "demo") as DonationRecord["method"],
    status: status === "demo" ? "demo" : status as DonationRecord["status"],
    date: text(row, "submitted_at"),
    receiptIssued: Boolean(row.receipt_issued_at),
    refundedAt: text(row, "refunded_at") || undefined,
  };
}

function mapAidDocument(row: Row): AidDocument {
  const category = relation(row, "category");
  const mime = text(row, "mime_type");
  const typeName = text(category, "name", "Evidence");
  const docType: AidDocument["docType"] =
    /identity|id/i.test(typeName) ? "Identity" :
    /address/i.test(typeName) ? "Proof of Address" :
    /medical/i.test(typeName) ? "Medical" :
    /financial/i.test(typeName) ? "Financial" :
    /certificate/i.test(typeName) ? "Certificate" : "Evidence Photo";
  return {
    id: id(row),
    name: text(row, "original_name"),
    docType,
    format: mime.startsWith("image/") ? "image" : "pdf",
    uploadedAt: text(row, "uploaded_at"),
    size: `${Math.max(1, Math.round(number(row, "file_size") / 1024))} KB`,
    verified: Boolean(row.verified_at),
    previewUrl: `${API_BASE_URL}/api/aid-documents/${id(row)}/download`,
    notes: text(row, "notes"),
  };
}

function mapAidRequest(row: Row): AidRequest {
  const profile = relation(row, "beneficiary_profile");
  const user = relation(profile, "user");
  const city = relation(profile, "city");
  const category = relation(row, "category");
  const histories = relationList(row, "status_histories").map((history) => ({
    id: id(history),
    previousStatus: text(history, "previous_status", "pending") as AidRequest["status"],
    newStatus: text(history, "new_status", "pending") as AidRequest["status"],
    admin: "Administrator",
    at: text(history, "created_at"),
    decision: text(history, "decision"),
    note: text(history, "note"),
  })).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const urgency = text(row, "urgency", "standard");
  return {
    id: id(row),
    beneficiaryProfileId: text(profile, "id"),
    reference: text(row, "reference"),
    title: text(row, "title"),
    beneficiary: text(user, "name", "Beneficiary"),
    beneficiaryEmail: text(user, "email"),
    beneficiaryPhone: text(user, "phone"),
    household: number(profile, "household_size", 1),
    city: text(city, "name", "Morocco"),
    address: text(profile, "address"),
    registeredAt: text(user, "created_at"),
    verificationStatus: text(profile, "verification_status") === "approved" ? "verified" : "pending",
    nationalIdMasked: text(profile, "national_id_masked"),
    category: text(category, "name", "Other") as AidRequest["category"],
    assistanceType: text(row, "assistance_type"),
    requestedQuantity: text(row, "requested_quantity"),
    affectedPeople: number(row, "affected_people", 1),
    amount: number(row, "amount_requested"),
    urgency: (urgency === "critical" || urgency === "high" ? urgency : "standard") as AidRequest["urgency"],
    status: text(row, "status", "pending") as AidRequest["status"],
    submittedAt: text(row, "created_at"),
    summary: text(row, "summary"),
    situation: text(row, "situation"),
    whyNeeded: text(row, "why_needed"),
    additionalInfo: text(row, "additional_information") || undefined,
    documents: relationList(row, "documents").map(mapAidDocument),
    decisionHistory: histories,
    assignedTo: text(relation(row, "assigned_admin"), "name") || undefined,
  };
}

function mapDistribution(row: Row): Distribution {
  const distributor = relation(row, "distributor");
  const distributorUser = relation(distributor, "user");
  const beneficiary = relation(row, "beneficiary_profile");
  const beneficiaryUser = relation(beneficiary, "user");
  const region = relation(row, "region");
  const city = relation(row, "city");
  const campaign = relation(row, "campaign");
  const aidRequest = relation(row, "aid_request");
  const items = relationList(row, "items");
  const proofs = relationList(row, "proofs");
  const latestProof = proofs[proofs.length - 1];
  const histories = relationList(row, "status_histories").sort(
    (first, second) => new Date(text(second, "created_at")).getTime() - new Date(text(first, "created_at")).getTime(),
  );
  const status = text(row, "status", "pending");
  return {
    id: id(row),
    reference: text(row, "reference"),
    title: text(row, "title"),
    region: text(region, "name", text(city, "name", "Morocco")),
    location: text(row, "location"),
    campaignTitle: text(campaign, "title", aidRequest.reference ? `Aid Request ${text(aidRequest, "reference")}` : "Direct Humanitarian Dispatch"),
    linkedRequestRef: text(aidRequest, "reference") || undefined,
    beneficiaryName: text(beneficiaryUser, "name", text(row, "recipient_label")),
    items: items.map((item) => text(item, "name")).join(", "),
    quantity: items.reduce((total, item) => total + number(item, "expected_quantity"), 0),
    beneficiaries: number(row, "beneficiary_count", number(beneficiary, "household_size", 1)),
    status: (status === "validated" ? "verified" : status) as Distribution["status"],
    progressPct: number(row, "progress_percentage"),
    coordinator: "Administrator",
    distributorId: text(distributor, "user_id") || undefined,
    distributorName: text(distributorUser, "name", "Unassigned — awaiting distributor"),
    plannedFor: text(row, "scheduled_at"),
    note: text(row, "note") || undefined,
    proofId: latestProof ? id(latestProof) : undefined,
    proofName: latestProof ? text(latestProof, "original_name") : undefined,
    proofMimeType: latestProof ? text(latestProof, "mime_type") : undefined,
    proofUploadedAt: latestProof ? text(latestProof, "created_at") : undefined,
    deliveryConfirmation: status === "delivered" || status === "verified"
      ? text(row, "note", "Delivery confirmed.")
      : proofs.length ? "Delivery proof uploaded." : undefined,
    reportedProblem: relationList(row, "issues").map((issue) => text(issue, "description")).join("\n") ||
      (status === "issue" ? text(row, "note") || undefined : undefined),
    timeline: histories.map((history) => ({
      id: id(history),
      label: `${text(history, "previous_status")} → ${text(history, "new_status")}${text(history, "note") ? `: ${text(history, "note")}` : ""}`,
      at: text(history, "created_at"),
      by: "Administrator",
    })),
  };
}

export async function fetchAdminDistributionProof(
  distributionId: string,
  proofId: string,
): Promise<string> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/distributions/${encodeURIComponent(distributionId)}/proofs/${encodeURIComponent(proofId)}`,
    {
      credentials: "include",
      headers: { Accept: "application/octet-stream" },
    },
  );
  if (!response.ok) {
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    throw new Error(text(object(data), "message", `Could not download delivery proof (${response.status}).`));
  }

  return URL.createObjectURL(await response.blob());
}

function mapVolunteerProfile(row: Row): VolunteerProfileReview {
  const user = relation(row, "user");
  const city = relation(row, "city");
  const certificates = relationList(row, "certificates");
  const dob = text(row, "date_of_birth");
  const age = dob ? Math.max(0, Math.floor((Date.now() - new Date(dob).getTime()) / 31_557_600_000)) : 0;
  const status = text(row, "status", "not_started");
  return {
    id: id(row),
    userId: text(row, "user_id"),
    fullName: text(user, "name", "Volunteer"),
    email: text(user, "email"),
    phone: text(user, "phone"),
    city: text(city, "name", "Morocco"),
    birthDate: dob,
    age,
    skills: relationList(row, "skills").map((skill) => text(skill, "name")),
    experience: text(row, "experience_description"),
    intro: text(row, "accessibility_needs"),
    motivation: text(row, "experience_description"),
    availability: text(row, "availability"),
    bloodType: text(row, "blood_type") || undefined,
    certificates: certificates.map((certificate) => ({
      id: id(certificate),
      name: text(certificate, "original_name"),
      format: text(certificate, "mime_type").startsWith("image/") ? "image" : "pdf",
      uploadedAt: text(certificate, "created_at"),
      verified: Boolean(certificate.verified_at),
      previewUrl: `${API_BASE_URL}/api/admin/volunteer-certificates/${id(certificate)}/download`,
      notes: text(certificate, "notes"),
    })),
    status: status === "approved" || status === "rejected"
      ? status
      : status === "changes_requested"
        ? "need_info"
        : "pending",
    adminNote: undefined,
    submittedAt: text(row, "updated_at"),
  };
}

function mapApplication(row: Row): VolunteerApplicationRecord {
  const profile = relation(row, "profile");
  const user = relation(profile, "user");
  const session = relation(row, "session");
  const campaign = relation(session, "campaign");
  const city = relation(session, "city");
  const status = text(row, "status", "pending");
  const attendance = text(row, "attendance_status", "pending");
  return {
    id: id(row),
    userId: text(profile, "user_id"),
    name: text(user, "name", "Volunteer"),
    email: text(user, "email"),
    campaignId: text(session, "campaign_id"),
    campaignTitle: text(campaign, "title", "Campaign"),
    sessionId: text(session, "id"),
    sessionTitle: text(session, "title", "Volunteer session"),
    sessionDate: text(session, "starts_at"),
    location: text(session, "location"),
    city: text(city, "name", "Morocco"),
    availability: text(profile, "availability"),
    skills: relationList(profile, "skills").map((skill) => text(skill, "name")).join(", "),
    requirements: text(relation(campaign, "volunteer_details"), "requirements"),
    motivation: text(row, "motivation"),
    capacity: number(session, "capacity"),
    enrolledCount: number(session, "applications_count"),
    status: (status === "cancelled" ? "rejected" : status) as VolunteerApplicationRecord["status"],
    attendance: attendance as VolunteerApplicationRecord["attendance"],
    rejectionReason: text(row, "rejection_reason") || undefined,
    appliedAt: text(row, "applied_at"),
  };
}

function mapSession(row: Row): VolunteerSession {
  const applications = relationList(row, "applications");
  const attended = applications.filter((app) => app.attendance_status === "attended").length;
  const status = text(row, "status", "open");
  return {
    id: id(row),
    campaignId: text(row, "campaign_id"),
    title: text(row, "title"),
    date: text(row, "starts_at"),
    location: text(row, "location"),
    capacity: number(row, "capacity"),
    registeredCount: number(row, "applications_count", applications.length),
    attended,
    completed: status === "completed",
    status: status === "completed" ? "completed" : status === "cancelled" ? "cancelled" : "upcoming",
  };
}

function mapUser(row: Row): AdminUser {
  const roles = relationList(row, "roles");
  const city = relation(row, "city");
  const role = text(roles[0] ?? {}, "name", "helper");
  const beneficiary = relation(row, "beneficiary_profile");
  const volunteer = relation(row, "volunteer_profile");
  const status = text(row, "status", "active");
  return {
    id: id(row),
    name: text(row, "name"),
    email: text(row, "email"),
    phone: text(row, "phone"),
    role: (role === "administrator" ? "admin" : role) as AdminUser["role"],
    status: status as AdminUser["status"],
    city: text(city, "name", "Morocco"),
    joinedAt: text(row, "created_at"),
    verified: Boolean(row.email_verified_at) || text(beneficiary, "verification_status") === "approved",
    contribution: "",
    maskedNationalId: text(beneficiary, "national_id_masked") || undefined,
    volunteerProfileId: text(volunteer, "id") || undefined,
    beneficiaryProfileId: text(beneficiary, "id") || undefined,
    volunteerProfileStatus: text(volunteer, "status") === "pending_review" ? "pending" : text(volunteer, "status") as AdminUser["volunteerProfileStatus"],
    householdSize: number(beneficiary, "household_size") || undefined,
    distributorProfileId: text(relation(row, "distributor_profile"), "id") || undefined,
    address: text(beneficiary, "address") || undefined,
  };
}

function mapPost(row: Row): CommunityPost {
  const author = relation(row, "author");
  const category = relation(row, "category");
  const media = relationList(row, "media");
  const reports = relationList(row, "reports");
  const comments = relationList(row, "comments");
  const firstMedia = media[0] ?? {};
  const mediaType = text(firstMedia, "type", "text");
  const postStatus = text(row, "status", "draft");
  return {
    id: id(row),
    author: text(author, "name", "Administrator"),
    authorRole: relationList(author, "roles").map((role) => text(role, "label")).join(", "),
    city: text(relation(row, "city"), "name", text(relation(author, "city"), "name", "Morocco")),
    category: text(category, "name", "Announcement"),
    mediaType: (mediaType === "video" ? "video" : media.length > 1 ? "gallery" : media.length ? "image" : "text") as CommunityPost["mediaType"],
    title: text(row, "title"),
    excerpt: text(row, "content"),
    status: postStatus as CommunityPost["status"],
    featured: bool(row, "featured"),
    likes: number(row, "likes_count"),
    comments: number(row, "comments_count"),
    reports: number(row, "reports_count", reports.length),
    reportReason: text(reports[0] ?? {}, "reason") || undefined,
    publishedAt: text(row, "published_at", text(row, "created_at")),
    image: text(firstMedia, "stored_path") ? publicFileUrl(text(firstMedia, "stored_path")) : undefined,
    videoUrl: mediaType === "video" ? publicFileUrl(text(firstMedia, "stored_path")) : undefined,
    galleryUrls: media.length > 1 ? media.map((item) => publicFileUrl(text(item, "stored_path"))) : undefined,
    flaggedComments: comments.map((comment) => ({
      id: id(comment),
      author: text(relation(comment, "author"), "name", "Community member"),
      text: text(comment, "content"),
      reportedAt: text(comment, "created_at"),
      reason: text(relationList(comment, "reports")[0] ?? {}, "reason"),
      status: text(comment, "status") === "hidden" ? "removed" : "open",
    })),
  };
}

export async function fetchAdminWorkspace(): Promise<AdminWorkspace> {
  const [campaignRows, donationRows, donationStats, aidRows, distributionRows, volunteerRows, applicationRows, userRows, postRows, settingsResponse] =
    await Promise.all([
      fetchAllPages("/api/admin/campaigns"),
      fetchAllPages("/api/admin/donations"),
      apiRequest<DonationStats>("/api/admin/donations/stats"),
      fetchAllPages("/api/admin/aid-requests"),
      fetchAllPages("/api/admin/distributions"),
      fetchAllPages("/api/admin/volunteers"),
      fetchAllPages("/api/admin/volunteer-applications"),
      fetchAllPages("/api/admin/users"),
      fetchAllPages("/api/admin/community/posts"),
      apiRequest<PlatformSettings>("/api/admin/settings"),
    ]);

  const sessionRows = campaignRows.flatMap((campaign) => relationList(campaign, "sessions"));
  const appRows = applicationRows;
  const sessions = sessionRows.map(mapSession);
  const donations = donationRows.map(mapDonation);
  const aidRequests = aidRows.map(mapAidRequest);
  const applications = appRows.map(mapApplication);
  const distributions = distributionRows.map(mapDistribution);
  const posts = postRows.map(mapPost);
  const activity: ActivityItem[] = [
    ...donations.map((donation) => ({
      id: `donation-${donation.id}`,
      tone: "financial" as const,
      title: `Donation received · ${donation.amount.toLocaleString()} MAD`,
      detail: `${donation.donorName} · ${donation.campaignTitle}`,
      at: donation.date,
      route: "/admin/donations",
    })),
    ...aidRequests.map((request) => ({
      id: `aid-${request.id}`,
      tone: request.urgency === "critical" ? "alert" as const : "aid" as const,
      title: `Aid request ${request.reference} · ${request.status.replace("_", " ")}`,
      detail: `${request.beneficiary} · ${request.city} · ${request.category}`,
      at: request.submittedAt,
      route: `/admin/aid-requests/${request.id}`,
    })),
    ...applications.map((application) => ({
      id: `application-${application.id}`,
      tone: "volunteer" as const,
      title: `Volunteer application · ${application.name}`,
      detail: `${application.sessionTitle} · ${application.campaignTitle}`,
      at: application.appliedAt,
      route: "/admin/volunteering",
    })),
    ...distributions.map((distribution) => ({
      id: `distribution-${distribution.id}`,
      tone: distribution.status === "issue" ? "alert" as const : "aid" as const,
      title: `Distribution ${distribution.reference} · ${distribution.status.replace("_", " ")}`,
      detail: `${distribution.title} · ${distribution.region}`,
      at: distribution.timeline[0]?.at ?? distribution.plannedFor,
      route: "/admin/distributions",
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 24);

  return {
    campaigns: campaignRows.map(mapCampaign),
    donations,
    donationStats,
    aidRequests,
    distributions,
    volunteerProfiles: volunteerRows.map(mapVolunteerProfile),
    applications,
    sessions,
    users: userRows.map(mapUser),
    posts,
    activity,
    notifications: [],
    settings: settingsResponse,
  };
}

export async function createCampaign(input: CreateDraftCampaignInput): Promise<string> {
  const meta = await fetchPlatformMeta();
  const category = findNamed(meta.campaign_categories, input.category);
  if (!category) throw new Error(`Unknown campaign category: ${input.category}`);
  const values = {
      category_id: category.id,
      city: input.city,
      title: input.title.trim(),
      summary: input.description.trim().slice(0, 500) || input.title.trim(),
      description: input.description.trim() || input.title.trim(),
      type: input.kind,
      status: "draft",
      cover_video_path: input.coverVideoFile ? undefined : input.coverVideo,
      goal_amount: input.kind === "financial" ? input.goalAmount : undefined,
      requirements: input.volunteerRequirements,
      volunteers_needed: input.kind === "volunteer" ? input.volunteersNeeded : undefined,
      minimum_age: input.kind === "volunteer" ? input.volunteerMinimumAge : undefined,
      minimum_interval_days: input.kind === "volunteer" ? input.volunteerMinimumIntervalDays : undefined,
      requires_approval: input.kind === "volunteer" ? input.volunteerRequiresApproval : undefined,
  };
  const coverImageFile = input.coverImageFile ??
    (input.coverImage ? dataUrlFile(input.coverImage, "campaign-cover") : undefined);
  const coverVideoFile = input.coverVideoFile ??
    (input.coverVideo ? dataUrlFile(input.coverVideo, "campaign-video") : undefined);
  const files = [
    ...(coverImageFile ? [{ key: "cover_image", file: coverImageFile }] : []),
    ...(coverVideoFile ? [{ key: "cover_video", file: coverVideoFile }] : []),
  ];
  const created = await apiRequest<unknown>("/api/admin/campaigns", {
    method: "POST",
    body: files.length
      ? formBody({
          ...values,
          cover_image_path: undefined,
          cover_video_path: undefined,
        }, files)
      : { ...values, cover_image_path: input.coverImage },
  });
  const createdId = text(object(created), "id");
  if (!createdId) throw new Error("The campaign was saved but the server did not return its identifier.");
  return createdId;
}

function findNamed<T extends { id: number; name: string }>(items: T[], name: string): T | undefined {
  return items.find((item) => item.name.toLowerCase() === name.toLowerCase());
}

export async function updateCampaign(idValue: string, patch: AdminCampaignPatch, campaign: AdminCampaign): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (patch.title !== undefined) payload.title = patch.title;
  if (patch.description !== undefined) {
    payload.description = patch.description;
    payload.summary = patch.description.slice(0, 500);
  }
  if (patch.category !== undefined) {
    const meta = await fetchPlatformMeta();
    const category = findNamed(meta.campaign_categories, patch.category);
    if (!category) throw new Error(`Unknown campaign category: ${patch.category}`);
    payload.category_id = category.id;
  }
  if (patch.city !== undefined) {
    payload.city = patch.city;
  }
  if (patch.isFeatured !== undefined) payload.is_featured = patch.isFeatured;
  if (patch.goalAmount !== undefined && campaign.kind === "financial") payload.goal_amount = patch.goalAmount;
  if (patch.coverImage !== undefined && patch.coverImage !== campaign.coverImage) {
    payload.cover_image_path = patch.coverImage;
  }
  if (patch.coverVideo !== undefined && patch.coverVideo !== campaign.coverVideo) {
    payload.cover_video_path = patch.coverVideo;
  }
  if (patch.volunteerRequirements !== undefined) payload.requirements = patch.volunteerRequirements;
  if (patch.volunteersNeeded !== undefined) payload.volunteers_needed = patch.volunteersNeeded;
  if (patch.volunteerMinimumAge !== undefined) payload.minimum_age = patch.volunteerMinimumAge;
  if (patch.volunteerMinimumIntervalDays !== undefined) payload.minimum_interval_days = patch.volunteerMinimumIntervalDays;
  if (patch.volunteerRequiresApproval !== undefined) payload.requires_approval = patch.volunteerRequiresApproval;
  const coverImageFile = patch.coverImageFile ??
    (patch.coverImage ? dataUrlFile(patch.coverImage, "campaign-cover") : undefined);
  const coverVideoFile = patch.coverVideoFile ??
    (patch.coverVideo ? dataUrlFile(patch.coverVideo, "campaign-video") : undefined);
  const files = [
    ...(coverImageFile ? [{ key: "cover_image", file: coverImageFile }] : []),
    ...(coverVideoFile ? [{ key: "cover_video", file: coverVideoFile }] : []),
  ];
  if (coverImageFile) {
    delete payload.cover_image_path;
  }
  if (coverVideoFile) delete payload.cover_video_path;
  await apiRequest(`/api/admin/campaigns/${idValue}`, {
    method: files.length ? "POST" : "PATCH",
    body: files.length
      ? formBody({ ...payload, _method: "PATCH" }, files)
      : payload,
  });
}

export async function createCommunityPost(input: {
  title: string; excerpt: string; category: string; city: string;
  mediaType: string; status: string;
  image?: string; videoUrl?: string; galleryUrls?: string[]; featured?: boolean;
}): Promise<void> {
  const meta = await fetchPlatformMeta();
  const aliases: Record<string, string> = {
    announcement: "Announcements",
    "field update": "Campaign Updates",
    "helper story": "Success Stories",
    "distributor update": "Campaign Updates",
    transparency: "Announcements",
  };
  const name = aliases[input.category.toLowerCase()] ?? input.category;
  const category = findNamed(meta.community_categories, name);
  if (!category) throw new Error(`Unknown community category: ${input.category}`);
  const values: Record<string, unknown> = {
    category_id: category.id,
    title: input.title,
    content: input.excerpt,
    status: input.status,
    featured: Boolean(input.featured),
    city: input.city,
    media_type: input.mediaType,
  };
  const urls = input.videoUrl ? [input.videoUrl] : input.galleryUrls?.length ? input.galleryUrls : input.image ? [input.image] : [];
  const files = urls
    .map((url, index) => dataUrlFile(url, `community-media-${index + 1}`))
    .filter((file): file is File => Boolean(file))
    .map((file) => ({ key: "media[]", file }));
  const mediaUrls = urls.filter((url) => !url.startsWith("data:"));
  if (mediaUrls.length) values.media_urls = mediaUrls;
  await apiRequest("/api/admin/community/posts", {
    method: "POST",
    body: files.length ? formBody(values, files) : values,
  });
}

export async function updateCommunityPost(
  postId: string,
  patch: {
    title?: string; excerpt?: string; category?: string; status?: string;
    city?: string;
    featured?: boolean; mediaType?: string; image?: string; videoUrl?: string;
    galleryUrls?: string[]; clearMedia?: boolean;
  },
): Promise<void> {
  const values: Record<string, unknown> = {};
  if (patch.title !== undefined) values.title = patch.title;
  if (patch.excerpt !== undefined) values.content = patch.excerpt;
  if (patch.status !== undefined) values.status = patch.status;
  if (patch.featured !== undefined) values.featured = patch.featured;
  if (patch.city !== undefined) values.city = patch.city;
  if (patch.clearMedia) values.clear_media = true;
  if (patch.mediaType !== undefined) values.media_type = patch.mediaType;
  if (patch.category !== undefined) {
    const meta = await fetchPlatformMeta();
    const aliases: Record<string, string> = {
      announcement: "Announcements",
      "field update": "Campaign Updates",
      "helper story": "Success Stories",
      "distributor update": "Campaign Updates",
      transparency: "Announcements",
    };
    const name = aliases[patch.category.toLowerCase()] ?? patch.category;
    const category = findNamed(meta.community_categories, name);
    if (!category) throw new Error(`Unknown community category: ${patch.category}`);
    values.category_id = category.id;
  }
  const urls = patch.videoUrl ? [patch.videoUrl] : patch.galleryUrls?.length ? patch.galleryUrls : patch.image ? [patch.image] : [];
  const files = urls
    .map((url, index) => dataUrlFile(url, `community-media-${index + 1}`))
    .filter((file): file is File => Boolean(file))
    .map((file) => ({ key: "media[]", file }));
  const mediaUrls = urls.filter((url) => !url.startsWith("data:"));
  if (mediaUrls.length) values.media_urls = mediaUrls;
  if (patch.mediaType === "text") values.clear_media = true;
  await apiRequest(`/api/admin/community/posts/${postId}`, {
    method: files.length ? "POST" : "PATCH",
    body: files.length ? formBody({ ...values, _method: "PATCH" }, files) : values,
  });
}

export async function createVolunteerSession(input: {
  campaignId: string; title: string; date: string; location: string; capacity: number;
}): Promise<void> {
  const startsAt = new Date(input.date);
  const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000);
  await apiRequest("/api/admin/volunteer-sessions", {
    method: "POST",
    body: {
      campaign_id: numberId(input.campaignId),
      title: input.title,
      location: input.location,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      capacity: input.capacity,
      status: "open",
    },
  });
}

export const adminApi = {
  request: apiRequest,
  load: fetchAdminWorkspace,
};
