export type DeliveryStatus =
  | "awaiting_pickup"
  | "accepted"
  | "picked_up"
  | "in_progress"
  | "delivered"
  | "awaiting_validation"
  | "completed"
  | "issue"
  | "cancelled";

export interface DeliveryItem {
  id: string;
  name: string;
  expected: number;
  delivered: number;
  unit: string;
}

export interface DeliveryTimelineEntry {
  id: string;
  label: string;
  at: string;
  completed: boolean;
}

export interface DistributorDistribution {
  id: string;
  reference: string;
  title: string;
  linked: string;
  campaignTitle?: string;
  aidRequestRef?: string;
  city: string;
  region: string;
  location: string;
  recipient: string;
  scheduledAt: string;
  status: DeliveryStatus;
  progress: number;
  items: DeliveryItem[];
  timeline: DeliveryTimelineEntry[];
  note?: string;
  proofUrl?: string;
  distributorName: string;
  proofId?: string;
  proofName?: string;
  proofMimeType?: string;
  validationStatus?: "pending" | "validated" | "changes_requested" | "rejected";
}

export interface DistributorProfile {
  name: string;
  email: string;
  photo?: string;
  phone: string;
  city: string;
  cityId: number | null;
  address: string;
  employeeId: string;
  vehicle: string;
  status: "active" | "inactive";
}

export interface DistributorNotification {
  id: string;
  title: string;
  message: string;
  at: string;
  read: boolean;
  route?: string;
  tone: "info" | "success" | "warning";
}
