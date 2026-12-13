import { apiRequest } from "./apiClient";

export type CampaignKind = "donation" | "volunteer";

export interface CampaignSessionDto {
  id: number;
  campaign_id: number;
  title: string;
  location: string;
  city: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  status: string;
  participations_count: number;
}

export interface Campaign {
  id: string;
  slug?: string;
  type: CampaignKind;
  city: string;
  countryLabel: string;
  category: string;
  category_id?: number;
  organizer_name?: string;
  title: string;
  summary?: string;
  description: string;
  progressPct: number;
  raisedAmount: number;
  demoDonationCount?: number;
  goalAmount: number;
  currency?: string;
  schedule?: string | null;
  volunteersJoined: number;
  volunteersNeeded: number;
  imagePath: string;
  imageAlt: string;
  videoPath?: string | null;
  showOnMap: boolean;
  mapX: number;
  mapZ: number;
  elevationLabel: string;
  impactNote: string;
  is_featured?: boolean;
  starts_at?: string;
  ends_at?: string;
  created_at?: string;
  updated_at?: string;
  requirements?: string;
  min_age?: number;
  min_interval_days?: number;
  requires_approval?: boolean;
  sessions?: CampaignSessionDto[];
}

export interface DonationPayload {
  campaignId: string;
  campaignCity?: string;
  amount: number;
  donorName?: string;
  donorEmail?: string;
}

export interface DonationSubmitResponse {
  ok: boolean;
  donation?: {
    id: number;
    reference: string;
    amount: string | number;
    currency: string;
    status: string;
  };
}

export interface VolunteerApplication {
  campaignId: string;
  sessionId?: number;
  city?: string;
  fullName?: string;
  email?: string;
  availability?: string;
  notes?: string;
}

const STATIC_CAMPAIGNS: Campaign[] = [
  {
    id: "tangier",
    type: "donation",
    city: "Tangier",
    countryLabel: "MOROCCO · TANGIER",
    category: "Community",
    title: "A little support. A fresh start.",
    description:
      "Delivering weekly family food boxes and warm winter blankets across northern neighborhoods with verified stewards.",
    progressPct: 81,
    raisedAmount: 24300,
    goalAmount: 30000,
    volunteersJoined: 10,
    volunteersNeeded: 14,
    imagePath: "/images/volunteering.jpg",
    imageAlt: "Athar volunteer in a purple shirt handing an aid parcel to a smiling child",
    showOnMap: true,
    mapX: 1.9,
    mapZ: -2.0,
    elevationLabel: "35.76° N · RIF GATE",
    impactNote: "500 MAD funds a full household care parcel delivered door to door.",
  },
  {
    id: "fes",
    type: "volunteer",
    city: "Fès",
    countryLabel: "MOROCCO · FÈS",
    category: "Healthcare",
    title: "Mobile clinic field coordinators.",
    description:
      "Assist local physicians and nurses during weekend pediatric check-ups, pharmacy sorting, and maternal follow-ups.",
    progressPct: 67,
    raisedAmount: 0,
    goalAmount: 0,
    schedule: "Monthly dispatches",
    volunteersJoined: 8,
    volunteersNeeded: 12,
    imagePath: "/images/health.jpg",
    imageAlt: "Doctor comforting a young child in a hospital ward",
    showOnMap: true,
    mapX: 3.9,
    mapZ: -0.9,
    elevationLabel: "34.03° N · MIDDLE ATLAS",
    impactNote: "Every volunteer shift extends mobile clinic capacity to 35+ rural patients.",
  },
];

export function getStaticCampaigns(): Campaign[] {
  return STATIC_CAMPAIGNS;
}

export async function fetchCampaigns(): Promise<Campaign[]> {
  try {
    const data = await apiRequest<Campaign[]>("/api/campaigns");
    if (Array.isArray(data) && data.length > 0) return data;
  } catch {
    // Fallback cleanly if backend API is temporarily unreachable
  }
  return STATIC_CAMPAIGNS;
}

export async function submitDonation(
  payload: DonationPayload,
): Promise<DonationSubmitResponse> {
  return apiRequest<DonationSubmitResponse>("/api/donations", {
    method: "POST",
    body: {
      campaignId: Number(payload.campaignId) || payload.campaignId,
      campaignCity: payload.campaignCity,
      amount: payload.amount,
      donorName: payload.donorName,
      donorEmail: payload.donorEmail,
    },
  });
}

export async function submitVolunteerApplication(
  payload: VolunteerApplication,
): Promise<{ ok: boolean; application?: Record<string, unknown> }> {
  return apiRequest<{ ok: boolean; application?: Record<string, unknown> }>(
    "/api/volunteers",
    {
      method: "POST",
      body: {
        campaignId: Number(payload.campaignId) || payload.campaignId,
        sessionId: payload.sessionId,
        fullName: payload.fullName,
        email: payload.email,
        availability: payload.availability,
        notes: payload.notes,
      },
    },
  );
}
