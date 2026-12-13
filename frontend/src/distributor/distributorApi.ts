import { apiJson } from "../services/authService";
import { publicStorageUrl } from "../services/apiClient";
import type {
  DeliveryStatus,
  DistributorDistribution,
  DistributorNotification,
  DistributorProfile,
} from "./types";

export interface DistributorNotificationPreferences {
  deliveryAssignments: boolean;
  scheduleChanges: boolean;
  issueResponses: boolean;
  validationUpdates: boolean;
}

export interface DistributorWorkspace {
  profile: DistributorProfile;
  distributions: DistributorDistribution[];
  notifications: DistributorNotification[];
  notificationPreferences: DistributorNotificationPreferences;
  cities: Array<{ id: number; name: string }>;
}

const defaultPreferences: DistributorNotificationPreferences = {
  deliveryAssignments: true,
  scheduleChanges: true,
  issueResponses: true,
  validationUpdates: true,
};

type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function list(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function numeric(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseStatus(status: unknown): DeliveryStatus {
  switch (status) {
    case "pending":
    case "assigned":
      return "awaiting_pickup";
    case "preparing":
      return "accepted";
    case "accepted":
    case "picked_up":
    case "in_progress":
    case "delivered":
    case "awaiting_validation":
    case "completed":
    case "issue":
      return status;
    case "in_transit":
      return "in_progress";
    case "verified":
      return "completed";
    case "cancelled":
      return "cancelled";
    default:
      throw new Error(`Unsupported distribution status received from the server: ${String(status)}.`);
  }
}

function mapTimeline(row: JsonRecord, currentStatus: DeliveryStatus) {
  const labels: Array<{ key: string; label: string }> = [
    { key: "assigned", label: "Assigned" },
    { key: "accepted", label: "Accepted" },
    { key: "picked_up", label: "Picked Up" },
    { key: "in_progress", label: "In Progress" },
    { key: "delivered", label: "Delivered" },
    { key: "awaiting_validation", label: "Awaiting Admin Validation" },
    { key: "completed", label: "Completed" },
  ];
  const histories = list(row.status_histories)
    .sort((a, b) => text(a.created_at).localeCompare(text(b.created_at)));
  const timestamps = new Map<string, string>();
  for (const history of histories) {
    const status = text(history.new_status);
    if (status) timestamps.set(status, text(history.created_at));
  }
  if (!timestamps.has("assigned") && row.created_at) {
    timestamps.set("assigned", text(row.created_at));
  }
  const completedStatuses = new Set(timestamps.keys());
  if (currentStatus === "awaiting_pickup") completedStatuses.add("assigned");
  if (currentStatus === "accepted") completedStatuses.add("accepted");
  if (["picked_up", "in_progress", "delivered", "awaiting_validation", "completed"].includes(currentStatus)) {
    completedStatuses.add("accepted");
    completedStatuses.add("picked_up");
    completedStatuses.add("in_progress");
  }
  if (["delivered", "awaiting_validation", "completed"].includes(currentStatus)) completedStatuses.add("delivered");
  if (["awaiting_validation", "completed"].includes(currentStatus)) completedStatuses.add("awaiting_validation");
  if (currentStatus === "completed") completedStatuses.add("completed");

  return labels.map(({ key, label }) => ({
    id: `${text(row.id)}-${key}`,
    label,
    at: timestamps.get(key) ?? "",
    completed: completedStatuses.has(key),
  }));
}

function mapDistribution(row: JsonRecord): DistributorDistribution {
  const campaign = record(row.campaign);
  const aidRequest = record(row.aid_request);
  const beneficiary = record(record(row.beneficiary_profile).user);
  const distributor = record(record(row.distributor).user);
  const city = record(row.city);
  const region = record(row.region);
  const validation = record(row.validation);
  const proofs = list(row.proofs);
  const proof = proofs[proofs.length - 1];
  const issues = list(row.issues);
  const status = parseStatus(row.status);
  const progressByStatus: Record<DeliveryStatus, number> = {
    awaiting_pickup: 15,
    accepted: 25,
    picked_up: 40,
    in_progress: 65,
    delivered: 90,
    awaiting_validation: 92,
    completed: 100,
    issue: 65,
    cancelled: 0,
  };

  return {
    id: String(row.id),
    reference: text(row.reference),
    title: text(row.title),
    linked: campaign.id ? "Campaign" : aidRequest.id ? "Aid Request" : "Distribution",
    campaignTitle: text(campaign.title) || undefined,
    aidRequestRef: text(aidRequest.reference, aidRequest.id ? `REQ-${aidRequest.id}` : "") || undefined,
    city: text(city.name, "—"),
    region: text(region.name, "—"),
    location: text(row.location),
    recipient: text(row.recipient_label, text(beneficiary.name, "Recipient")),
    distributorName: text(distributor.name, "Assigned distributor"),
    scheduledAt: text(row.scheduled_at),
    status,
    progress: numeric(row.progress_percentage, progressByStatus[status]),
    items: list(row.items).map((item) => ({
      id: String(item.id),
      name: text(item.name),
      expected: numeric(item.expected_quantity),
      delivered: numeric(item.delivered_quantity),
      unit: text(item.unit, "units"),
    })),
    timeline: mapTimeline(row, status),
    note: text(row.note, issues.length ? text(issues[issues.length - 1].description) : "") || undefined,
    proofId: proof?.id === undefined ? undefined : String(proof.id),
    proofName: proof ? text(proof.original_name) : undefined,
    proofMimeType: proof ? text(proof.mime_type) : undefined,
    validationStatus: ["pending", "validated", "changes_requested", "rejected"].includes(String(validation.status))
      ? validation.status as DistributorDistribution["validationStatus"]
      : undefined,
  };
}

function mapNotification(row: JsonRecord): DistributorNotification {
  const data = record(row.data);
  const rawTone = text(data.tone, text(data.type));
  return {
    id: text(row.id),
    title: text(data.title, "Athar update"),
    message: text(data.message, text(data.body, "You have a new account update.")),
    at: text(row.created_at),
    read: Boolean(row.read_at),
    route: text(data.route) || undefined,
    tone: rawTone.includes("success") || rawTone.includes("validated")
      ? "success"
      : rawTone.includes("warning") || rawTone.includes("issue")
        ? "warning"
        : "info",
  };
}

async function responseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await apiJson(path, init);
  const data = await responseJson(response);
  if (!response.ok) {
    const errorData = record(data);
    const validationErrors = record(errorData.errors);
    const firstError = Object.values(validationErrors).flatMap((value) =>
      Array.isArray(value) ? value : [],
    )[0];
    throw new Error(text(firstError, text(errorData.message, `Request failed (${response.status}).`)));
  }
  return data;
}

async function sendJson(path: string, method: string, body: unknown): Promise<unknown> {
  return request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function fetchDistributorWorkspace(): Promise<DistributorWorkspace> {
  const [profileData, distributionsData, notificationsData, metaData] = await Promise.all([
    request("/api/profile"),
    request("/api/distributor/distributions"),
    request("/api/notifications"),
    request("/api/meta"),
  ]);
  const user = record(record(profileData).user);
  const distributorProfile = record(record(profileData).distributor_profile);
  const profileCity = record(distributorProfile.city);
  const userCity = record(user.city);
  const preferences = record(user.notification_preferences);
  const cityId = distributorProfile.city_id ?? user.city_id;

  return {
    profile: {
      name: text(user.name, "Distributor"),
      email: text(user.email),
      photo: publicStorageUrl(text(user.avatar_path) || null),
      phone: text(user.phone),
      city: text(profileCity.name, text(userCity.name, "")),
      cityId: cityId === null || cityId === undefined ? null : numeric(cityId),
      address: text(distributorProfile.address),
      employeeId: text(distributorProfile.employee_id),
      vehicle: text(distributorProfile.vehicle),
      status: distributorProfile.status === "inactive" ? "inactive" : "active",
    },
    distributions: list(distributionsData).map(mapDistribution),
    notifications: list(record(notificationsData).notifications).map(mapNotification),
    notificationPreferences: {
      deliveryAssignments: typeof preferences.deliveryAssignments === "boolean" ? preferences.deliveryAssignments : defaultPreferences.deliveryAssignments,
      scheduleChanges: typeof preferences.scheduleChanges === "boolean" ? preferences.scheduleChanges : defaultPreferences.scheduleChanges,
      issueResponses: typeof preferences.issueResponses === "boolean" ? preferences.issueResponses : defaultPreferences.issueResponses,
      validationUpdates: typeof preferences.validationUpdates === "boolean" ? preferences.validationUpdates : defaultPreferences.validationUpdates,
    },
    cities: list(record(metaData).cities).map((city) => ({
      id: numeric(city.id),
      name: text(city.name),
    })),
  };
}

export async function updateDistributorProfile(profile: DistributorProfile): Promise<void> {
  await sendJson("/api/profile/distributor", "PUT", {
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    city_id: profile.cityId,
    address: profile.address,
    vehicle: profile.vehicle,
  });
}

export async function transitionDistribution(id: string, status: DeliveryStatus, note?: string): Promise<void> {
  await sendJson(`/api/distributor/distributions/${encodeURIComponent(id)}/status`, "PATCH", {
    status,
    note,
  });
}

export async function saveDeliveredItems(
  id: string,
  items: DistributorDistribution["items"],
): Promise<void> {
  await sendJson(`/api/distributor/distributions/${encodeURIComponent(id)}/items`, "PATCH", {
    items: items.map((item) => ({ id: Number(item.id), delivered_quantity: item.delivered })),
  });
}

export async function saveDeliveredQuantity(
  distributionId: string,
  itemId: string,
  delivered: number,
): Promise<void> {
  await sendJson(`/api/distributor/distributions/${encodeURIComponent(distributionId)}/items`, "PATCH", {
    items: [{ id: Number(itemId), delivered_quantity: delivered }],
  });
}

export async function submitDeliveryProof(id: string, proof: File, note: string): Promise<void> {
  const formData = new FormData();
  formData.append("proof", proof);
  formData.append("note", note);
  const response = await apiJson(`/api/distributor/distributions/${encodeURIComponent(id)}/proof`, {
    method: "POST",
    body: formData,
  });
  const data = record(await responseJson(response));
  if (!response.ok) {
    throw new Error(text(data.message, `Proof upload failed (${response.status}).`));
  }
}

export async function reportDistributionIssue(id: string, description: string): Promise<void> {
  await sendJson(`/api/distributor/distributions/${encodeURIComponent(id)}/issues`, "POST", {
    title: "Delivery issue",
    description,
  });
}

export async function markDistributorNotificationRead(id: string): Promise<void> {
  await request(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
}

export async function markAllDistributorNotificationsRead(): Promise<void> {
  await request("/api/notifications/read-all", { method: "POST" });
}

export async function saveDistributorNotificationPreferences(
  preferences: DistributorNotificationPreferences,
): Promise<void> {
  await sendJson("/api/profile/distributor/preferences", "PUT", preferences);
}

export async function changeDistributorPassword(
  currentPassword: string,
  password: string,
): Promise<void> {
  await sendJson("/api/profile/password", "PATCH", {
    current_password: currentPassword,
    password,
    password_confirmation: password,
  });
}

export async function fetchDistributionProof(distributionId: string, proofId: string): Promise<string> {
  const response = await apiJson(
    `/api/distributor/distributions/${encodeURIComponent(distributionId)}/proofs/${encodeURIComponent(proofId)}`,
  );
  if (!response.ok) {
    const data = record(await responseJson(response));
    throw new Error(text(data.message, `Could not download delivery proof (${response.status}).`));
  }
  return URL.createObjectURL(await response.blob());
}
