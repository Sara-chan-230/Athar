import { API_BASE_URL, apiRequest, fetchPlatformMeta, publicStorageUrl, type PlatformMeta } from "../../services/apiClient";
import type { AidDocument, AidRequest, Distribution } from "../../admin/types";
import type { AuthUser } from "../../services/authService";
import type { BeneficiaryNotification, BeneficiaryProfile } from "../data/beneficiaryMockData";

type Row = Record<string, unknown>;

export interface BeneficiaryPreferences {
  requestUpdates: boolean;
  distributionUpdates: boolean;
  communityUpdates: boolean;
}

export interface BeneficiaryWorkspace {
  profile: BeneficiaryProfile;
  requests: AidRequest[];
  distributions: Distribution[];
  notifications: BeneficiaryNotification[];
  preferences: BeneficiaryPreferences;
  cities: PlatformMeta["cities"];
  meta: PlatformMeta;
}

const DEFAULT_PREFERENCES: BeneficiaryPreferences = {
  requestUpdates: true,
  distributionUpdates: true,
  communityUpdates: false,
};

const object = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const list = (value: unknown): Row[] => Array.isArray(value) ? value.map(object) : [];
const relation = (row: Row, key: string): Row => object(row[key]);
const relationList = (row: Row, key: string): Row[] => list(row[key]);
const text = (row: Row, key: string, fallback = ""): string => {
  const value = row[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
};
const number = (row: Row, key: string, fallback = 0): number => {
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : fallback;
};
const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

export function emptyBeneficiaryProfile(user: AuthUser): BeneficiaryProfile {
  return {
    fullName: user.full_name,
    email: user.email,
    photo: publicStorageUrl(user.avatar_path),
    phone: user.phone ?? "",
    city: user.city ?? "",
    address: "",
    householdSize: 1,
    situation: "",
    verificationStatus: "pending",
    joinedAt: "",
  };
}

function mapProfile(payload: unknown, fallback: AuthUser): BeneficiaryProfile {
  const workspace = object(payload);
  const user = relation(workspace, "user");
  const beneficiary = relation(workspace, "beneficiary_profile");
  const city = relation(beneficiary, "city");
  const userCity = relation(user, "city");
  const verificationStatus = text(beneficiary, "verification_status", "pending");
  return {
    fullName: text(user, "name", fallback.full_name),
    email: text(user, "email", fallback.email),
    photo: publicStorageUrl(text(user, "avatar_path") || fallback.avatar_path),
    phone: text(user, "phone", fallback.phone ?? ""),
    city: text(city, "name", text(userCity, "name", fallback.city ?? "")),
    address: text(beneficiary, "address"),
    householdSize: number(beneficiary, "household_size", 1),
    situation: text(beneficiary, "situation"),
    verificationStatus: verificationStatus === "approved" || verificationStatus === "changes_requested"
      ? verificationStatus
      : "pending",
    joinedAt: formatDate(text(user, "created_at")),
  };
}

function mapAidDocument(row: Row): AidDocument {
  const category = relation(row, "category");
  const name = text(category, "name");
  const mime = text(row, "mime_type");
  const docType: AidDocument["docType"] =
    /identity|id/i.test(name) ? "Identity" :
    /address/i.test(name) ? "Proof of Address" :
    /medical/i.test(name) ? "Medical" :
    /financial/i.test(name) ? "Financial" :
    /certificate/i.test(name) ? "Certificate" : "Evidence Photo";
  const documentId = text(row, "id");
  return {
    id: documentId,
    name: text(row, "original_name"),
    docType,
    format: mime.startsWith("image/") ? "image" : "pdf",
    uploadedAt: text(row, "uploaded_at"),
    size: `${Math.max(1, Math.round(number(row, "file_size") / 1024))} KB`,
    verified: Boolean(row.verified_at),
    previewUrl: `${API_BASE_URL}/api/aid-documents/${encodeURIComponent(documentId)}/download`,
    notes: text(row, "notes"),
  };
}

function mapAidRequest(row: Row, profile: BeneficiaryProfile, meta: PlatformMeta): AidRequest {
  const categoryId = String(row.category_id ?? "");
  const category = relation(row, "category");
  const categoryName = text(
    category,
    "name",
    meta.aid_categories.find((item) => String(item.id) === categoryId)?.name ?? "Food",
  );
  const histories = relationList(row, "status_histories")
    .map((history) => ({
      id: text(history, "id"),
      previousStatus: text(history, "previous_status", "pending") as AidRequest["status"],
      newStatus: text(history, "new_status", "pending") as AidRequest["status"],
      admin: "Athar team",
      at: text(history, "created_at"),
      decision: text(history, "decision", "Request update"),
      note: text(history, "note"),
    }))
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  const categoryNameSafe = ["Medical", "Food", "Education", "Housing", "Livelihood"].includes(categoryName)
    ? categoryName as AidRequest["category"]
    : "Food";
  const urgency = text(row, "urgency", "standard");
  return {
    id: text(row, "id"),
    reference: text(row, "reference"),
    title: text(row, "title"),
    beneficiary: profile.fullName,
    beneficiaryEmail: profile.email,
    beneficiaryPhone: profile.phone,
    household: profile.householdSize,
    city: profile.city,
    address: profile.address,
    registeredAt: profile.joinedAt,
    verificationStatus: profile.verificationStatus === "approved" ? "verified" : "pending",
    nationalIdMasked: "",
    category: categoryNameSafe,
    assistanceType: text(row, "assistance_type"),
    requestedQuantity: text(row, "requested_quantity"),
    affectedPeople: number(row, "affected_people", profile.householdSize),
    amount: number(row, "amount_requested"),
    urgency: urgency === "critical" || urgency === "high" ? urgency : "standard",
    status: text(row, "status", "pending") as AidRequest["status"],
    submittedAt: text(row, "created_at"),
    summary: text(row, "summary"),
    situation: text(row, "situation"),
    whyNeeded: text(row, "why_needed"),
    additionalInfo: text(row, "additional_information") || undefined,
    documents: relationList(row, "documents").map(mapAidDocument),
    decisionHistory: histories,
  };
}

function mapDistribution(row: Row): Distribution {
  const aidRequest = relation(row, "aid_request");
  const beneficiary = Object.keys(relation(row, "beneficiary_profile")).length
    ? relation(row, "beneficiary_profile")
    : relation(aidRequest, "beneficiary_profile");
  const beneficiaryUser = relation(beneficiary, "user");
  const city = relation(row, "city");
  const region = relation(row, "region");
  const campaign = relation(row, "campaign");
  const proofs = relationList(row, "proofs");
  const latestProof = proofs[proofs.length - 1];
  const statusHistories = relationList(row, "status_histories")
    .sort((a, b) => new Date(text(a, "created_at")).getTime() - new Date(text(b, "created_at")).getTime());
  const rawStatus = text(row, "status", "pending");
  const status: Distribution["status"] =
    rawStatus === "validated" || rawStatus === "completed" ? "verified" :
    rawStatus === "awaiting_validation" ? "delivered" :
    rawStatus === "accepted" || rawStatus === "picked_up" ? "in_transit" :
    rawStatus === "changes_requested" || rawStatus === "rejected" ? "issue" :
    rawStatus as Distribution["status"];
  const items = relationList(row, "items");
  const validation = relation(row, "validation");
  const scheduledAt = text(row, "scheduled_at", text(row, "created_at"));
  return {
    id: text(row, "id"),
    reference: text(row, "reference"),
    title: text(row, "title"),
    region: text(region, "name", text(city, "name", "Morocco")),
    location: text(row, "location", text(city, "name")),
    campaignTitle: text(campaign, "title", text(aidRequest, "reference") ? `Aid Request ${text(aidRequest, "reference")}` : "Humanitarian assistance"),
    linkedRequestRef: text(aidRequest, "reference") || undefined,
    beneficiaryName: text(beneficiaryUser, "name", text(row, "recipient_label")),
    items: items.map((item) => text(item, "name")).filter(Boolean).join(", "),
    quantity: items.reduce((total, item) => total + number(item, "expected_quantity"), 0),
    beneficiaries: number(row, "beneficiary_count", number(beneficiary, "household_size", 1)),
    status,
    progressPct: number(row, "progress_percentage"),
    coordinator: "Athar team",
    distributorName: "Athar delivery team",
    plannedFor: scheduledAt,
    note: text(row, "note") || undefined,
    proofId: latestProof ? text(latestProof, "id") : undefined,
    proofName: latestProof ? text(latestProof, "original_name") : undefined,
    proofMimeType: latestProof ? text(latestProof, "mime_type") : undefined,
    proofUploadedAt: latestProof ? text(latestProof, "created_at") : undefined,
    deliveryConfirmation: status === "verified"
      ? text(validation, "note", "Handover confirmed.")
      : rawStatus === "awaiting_validation" || rawStatus === "delivered"
        ? "Delivery proof submitted and awaiting confirmation."
        : undefined,
    reportedProblem: status === "issue" ? text(row, "note") || undefined : undefined,
    timeline: statusHistories.map((history) => ({
      id: text(history, "id"),
      label: `${text(history, "previous_status")} → ${text(history, "new_status")}${text(history, "note") ? `: ${text(history, "note")}` : ""}`,
      at: text(history, "created_at"),
      by: "Athar team",
    })),
  };
}

function notificationRoute(data: Row): string {
  const type = text(data, "type");
  if (type.includes("distribution")) return "/beneficiary/distributions";
  if (type.includes("aid") || type.includes("request")) return "/beneficiary/requests";
  const route = text(data, "route");
  return route.startsWith("/beneficiary") ? route : "/beneficiary";
}

function mapNotification(row: Row): BeneficiaryNotification {
  const data = relation(row, "data");
  return {
    id: text(row, "id"),
    title: text(data, "title", "Athar update"),
    message: text(data, "message", "There is an update to your beneficiary account."),
    at: text(row, "created_at"),
    read: Boolean(row.read_at),
    route: notificationRoute(data),
  };
}

function mapPreferences(value: unknown): BeneficiaryPreferences {
  const row = object(value);
  return {
    requestUpdates: typeof row.requestUpdates === "boolean" ? row.requestUpdates : DEFAULT_PREFERENCES.requestUpdates,
    distributionUpdates: typeof row.distributionUpdates === "boolean" ? row.distributionUpdates : DEFAULT_PREFERENCES.distributionUpdates,
    communityUpdates: typeof row.communityUpdates === "boolean" ? row.communityUpdates : DEFAULT_PREFERENCES.communityUpdates,
  };
}

export async function fetchBeneficiaryWorkspace(user: AuthUser): Promise<BeneficiaryWorkspace> {
  const [profilePayload, requestPayload, distributionPayload, notificationPayload, meta] = await Promise.all([
    apiRequest<unknown>("/api/profile"),
    apiRequest<unknown>("/api/beneficiary/aid-requests"),
    apiRequest<unknown>("/api/beneficiary/distributions"),
    apiRequest<unknown>("/api/notifications"),
    fetchPlatformMeta(),
  ]);
  const profile = mapProfile(profilePayload, user);
  const notificationRows = list(object(notificationPayload).notifications);
  return {
    profile,
    requests: list(requestPayload).map((row) => mapAidRequest(row, profile, meta)),
    distributions: list(distributionPayload).map(mapDistribution),
    notifications: notificationRows.map(mapNotification),
    preferences: mapPreferences(relation(object(profilePayload), "user").notification_preferences),
    cities: meta.cities,
    meta,
  };
}

export function resolveCityId(cityName: string, cities: PlatformMeta["cities"]): number | undefined {
  return cities.find((city) => city.name.toLowerCase() === cityName.trim().toLowerCase())?.id;
}

export async function saveBeneficiaryProfile(
  profile: Pick<BeneficiaryProfile, "fullName" | "phone" | "address" | "householdSize" | "situation">,
  cityId: number,
): Promise<void> {
  await apiRequest("/api/profile/beneficiary", {
    method: "PUT",
    body: {
      name: profile.fullName,
      phone: profile.phone,
      city_id: cityId,
      address: profile.address,
      household_size: profile.householdSize,
      situation: profile.situation,
    },
  });
}

export async function saveBeneficiaryPreferences(preferences: BeneficiaryPreferences): Promise<void> {
  await apiRequest("/api/profile/beneficiary/preferences", { method: "PUT", body: preferences });
}

function dataUrlFile(document: AidDocument): File {
  const match = /^data:([^;,]+);base64,(.+)$/.exec(document.previewUrl ?? "");
  if (!match) throw new Error(`The selected file "${document.name}" is no longer available. Please attach it again.`);
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new File([bytes], document.name, { type: match[1] });
}

function documentCategoryId(document: AidDocument, meta: PlatformMeta): number {
  const name = document.docType.toLowerCase();
  const category = meta.document_categories.find((item) => item.name.toLowerCase() === name);
  if (!category) throw new Error(`The document category "${document.docType}" is not available.`);
  return category.id;
}

export async function createAidRequest(input: {
  category: AidRequest["category"];
  title: string;
  description: string;
  whyNeeded: string;
  assistanceType: string;
  requestedQuantity: string;
  amount: number;
  householdSize: number;
  documents: AidDocument[];
}, meta: PlatformMeta): Promise<{ id: string; reference: string }> {
  const category = meta.aid_categories.find((item) => item.name === input.category);
  if (!category) throw new Error(`The assistance category "${input.category}" is not available.`);
  const body = new FormData();
  body.append("category_id", String(category.id));
  body.append("title", input.title.trim());
  body.append("assistance_type", input.assistanceType);
  body.append("requested_quantity", input.requestedQuantity);
  body.append("affected_people", String(input.householdSize));
  body.append("amount_requested", String(input.amount));
  body.append("urgency", "standard");
  body.append("summary", input.description.trim());
  body.append("situation", input.description.trim());
  body.append("why_needed", input.whyNeeded.trim());
  if (input.documents.length) {
    body.append("document_category_id", String(documentCategoryId(input.documents[0], meta)));
    input.documents.forEach((document) => body.append("documents[]", dataUrlFile(document)));
  }
  const result = object(await apiRequest<unknown>("/api/beneficiary/aid-requests", { method: "POST", body }));
  return { id: text(result, "id"), reference: text(result, "reference") };
}

export async function respondToAidRequest(
  requestId: string,
  message: string,
  documents: AidDocument[],
  meta: PlatformMeta,
): Promise<void> {
  const body = new FormData();
  if (message.trim()) body.append("message", message.trim());
  else if (documents.length) body.append("message", "Supporting documents submitted.");
  if (documents.length) {
    body.append("document_category_id", String(documentCategoryId(documents[0], meta)));
    documents.forEach((document) => body.append("documents[]", dataUrlFile(document)));
  }
  await apiRequest(`/api/beneficiary/aid-requests/${encodeURIComponent(requestId)}/respond`, { method: "POST", body });
}

export async function markBeneficiaryNotificationRead(id: string): Promise<void> {
  await apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
}

export async function markAllBeneficiaryNotificationsRead(): Promise<void> {
  await apiRequest("/api/notifications/read-all", { method: "POST" });
}
