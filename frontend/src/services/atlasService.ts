import categoriesData from "../data/atlas/categories.json";
import campaignsData from "../data/atlas/campaigns.json";
import sessionsData from "../data/atlas/sessions.json";
import participationsData from "../data/atlas/participations.json";
import { getDemoDonations } from "./demoDonationStore";
import { apiRequest } from "./apiClient";
import type { Campaign as ApiCampaign } from "./campaignsService";
import { getMoroccoMapLocation } from "./moroccoCitiesService";

export interface AtlasCategory {
  id: number;
  name: string;
  slug: string;
  icon: string;
}

export interface AtlasSession {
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

export interface AtlasParticipation {
  id: number;
  session_id: number;
  helper_id: number;
  status: string;
  registered_at: string;
  checked_in_at: string | null;
  cancelled_at: string | null;
  approved_by: number | null;
  note: string | null;
}

export type AtlasCampaignType = "donation" | "volunteering";

export interface AtlasCampaign {
  id: number;
  created_by: number;
  category_id: number;
  category: AtlasCategory;
  type: AtlasCampaignType;
  title: string;
  organizer_name?: string;
  slug: string;
  summary: string;
  description: string;
  cover_image: string;
  status: string;
  is_featured: boolean;
  starts_at: string;
  ends_at: string;
  created_at: string;
  updated_at: string;
  city: string;
  mapCoords: { x: number; z: number };
  // Donation-only fields
  goal_amount?: number;
  collected_amount?: number;
  demo_collected_amount?: number;
  demo_donation_count?: number;
  currency?: string;
  progress_pct?: number;
  // Volunteering-only fields
  requirements?: string;
  min_age?: number;
  min_interval_days?: number;
  requires_approval?: boolean;
  sessions: AtlasSession[];
}

const CITY_BY_SLUG: Record<string, { city: string; x: number; z: number }> = {
  "marrakech-solar-classrooms": { city: "Marrakech", x: 0.1, z: 0.15 },
  "tangier-family-food-boxes": { city: "Tangier", x: 1.5, z: -2.05 },
  "fes-mobile-clinic-volunteers": { city: "Fès", x: 2.8, z: -1.05 },
  "agadir-souss-water-volunteers": { city: "Agadir", x: -1.65, z: 1.1 },
  "dakhla-solar-emergency-relief": { city: "Dakhla", x: -3.2, z: 2.15 },
  "rabat-winter-clothing-drive": { city: "Rabat", x: 0.9, z: -1.35 },
  "casablanca-hub-stewards": { city: "Casablanca", x: -0.25, z: -0.85 },
};

export function getAtlasCategories(): AtlasCategory[] {
  return categoriesData as AtlasCategory[];
}

export function getAtlasCampaigns(): AtlasCampaign[] {
  const categories = getAtlasCategories();
  const participations = participationsData as AtlasParticipation[];
  const demoDonations = getDemoDonations();
  const sessions = (sessionsData as Omit<AtlasSession, "participations_count">[]).map(
    (s) => ({
      ...s,
      participations_count: participations.filter(
        (p) => p.session_id === s.id && p.status !== "cancelled",
      ).length,
    }),
  );

  return (campaignsData as Record<string, unknown>[])
    .filter((raw) => raw.status === "active")
    .map((raw) => {
      const id = Number(raw.id);
      const slug = String(raw.slug);
      const type = raw.type as AtlasCampaignType;
      const category =
        categories.find((c) => c.id === Number(raw.category_id)) ?? categories[6];
      const campSessions = sessions.filter((s) => s.campaign_id === id);
      const geo = CITY_BY_SLUG[slug] ?? {
        city: campSessions[0]?.city ?? "Marrakech",
        x: 0,
        z: 0,
      };

      const base: AtlasCampaign = {
        id,
        created_by: Number(raw.created_by),
        category_id: Number(raw.category_id),
        category,
        type,
        title: String(raw.title),
        organizer_name: String(raw.organizer_name ?? "Athar Community Team"),
        slug,
        summary: String(raw.summary),
        description: String(raw.description),
        cover_image: encodeURI(String(raw.cover_image)),
        status: String(raw.status),
        is_featured: Boolean(raw.is_featured),
        starts_at: String(raw.starts_at),
        ends_at: String(raw.ends_at),
        created_at: String(raw.created_at),
        updated_at: String(raw.updated_at),
        city: campSessions[0]?.city ?? geo.city,
        mapCoords: { x: geo.x, z: geo.z },
        sessions: campSessions,
      };

      if (type === "donation") {
        const goal = Number(raw.goal_amount ?? 0);
        const campaignDemoDonations = demoDonations.filter(
          (donation) => donation.campaignId === String(id),
        );
        const demoCollected = campaignDemoDonations.reduce(
          (sum, donation) => sum + donation.amount,
          0,
        );
        const collected = Number(raw.collected_amount ?? 0) + demoCollected;
        base.goal_amount = goal;
        base.collected_amount = collected;
        base.demo_collected_amount = demoCollected;
        base.demo_donation_count = campaignDemoDonations.length;
        base.currency = String(raw.currency ?? "MAD");
        base.progress_pct =
          goal > 0 ? Math.min(100, Math.round((collected / goal) * 100)) : 0;
      } else {
        base.requirements = String(raw.requirements ?? "");
        base.min_age = Number(raw.min_age ?? 18);
        base.min_interval_days = Number(raw.min_interval_days ?? 7);
        base.requires_approval = Boolean(raw.requires_approval);
      }

      return base;
    });
}

export function getAtlasStats(campaigns: AtlasCampaign[]) {
  const activeCount = campaigns.length;
  const totalCollectedMad = campaigns.reduce(
    (sum, c) => sum + (c.type === "donation" ? c.collected_amount ?? 0 : 0),
    0,
  );
  const demoCollectedMad = campaigns.reduce(
    (sum, c) => sum + (c.type === "donation" ? c.demo_collected_amount ?? 0 : 0),
    0,
  );
  const demoDonationCount = campaigns.reduce(
    (sum, c) => sum + (c.type === "donation" ? c.demo_donation_count ?? 0 : 0),
    0,
  );
  const volunteerSessionsCount = campaigns.reduce(
    (sum, c) => sum + (c.type === "volunteering" ? c.sessions.length : 0),
    0,
  );
  const citiesCount = new Set(campaigns.map((c) => c.city)).size;

  return {
    activeCount,
    totalCollectedMad,
    demoCollectedMad,
    demoDonationCount,
    volunteerSessionsCount,
    citiesCount,
  };
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function fetchLiveAtlasCampaigns(useFallback = true): Promise<AtlasCampaign[]> {
  try {
    const apiCampaigns = await apiRequest<ApiCampaign[]>("/api/campaigns");
    if (!Array.isArray(apiCampaigns)) {
      throw new Error("The campaigns service returned an invalid response.");
    }
    if (apiCampaigns.length === 0) return useFallback ? getAtlasCampaigns() : [];
    const categories = getAtlasCategories();
    const fallbackByType = {
      donation: "/images/volunteering.jpg",
      volunteer: "/images/health.jpg",
    };

    return apiCampaigns.map((c) => {
      const type: AtlasCampaignType =
        c.type === "donation" ? "donation" : "volunteering";
      const matchedCat =
        categories.find(
          (cat) =>
            cat.id === Number(c.category_id) ||
            cat.name.toLowerCase() === String(c.category).toLowerCase(),
        );
      const categoryName = String(c.category || matchedCat?.name || "Community");
      const category: AtlasCategory = {
        id: Number(c.category_id ?? matchedCat?.id ?? 0),
        name: categoryName,
        slug:
          matchedCat?.slug ??
          categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        icon: matchedCat?.icon ?? "sparkles",
      };
      const city = c.city || "Tangier";
      const geo =
        CITY_BY_SLUG[c.slug ?? ""] ??
        (() => {
          const loc = getMoroccoMapLocation(city);
          return loc ? { city, x: loc.mapX, z: loc.mapZ } : { city, x: 0.1, z: 0.15 };
        })();

      const sessions: AtlasSession[] = Array.isArray(c.sessions)
        ? c.sessions.map((s) => ({
            id: Number(s.id),
            campaign_id: Number(s.campaign_id),
            title: s.title,
            location: s.location,
            city: s.city || city,
            starts_at: s.starts_at,
            ends_at: s.ends_at,
            capacity: Number(s.capacity),
            status: s.status,
            participations_count: Number(s.participations_count ?? 0),
          }))
        : [];

      const out: AtlasCampaign = {
        id: Number(c.id),
        created_by: 1,
        category_id: category.id,
        category,
        type,
        title: c.title,
        organizer_name: c.organizer_name ?? "Athar Community Team",
        slug: c.slug ?? `campaign-${c.id}`,
        summary: c.summary ?? c.impactNote ?? c.description,
        description: c.description,
        cover_image: encodeURI(c.imagePath || fallbackByType[c.type]),
        status: "active",
        is_featured: Boolean(c.is_featured),
        starts_at: c.starts_at ?? new Date().toISOString(),
        ends_at: c.ends_at ?? new Date(Date.now() + 30 * 86400000).toISOString(),
        created_at: c.created_at ?? new Date().toISOString(),
        updated_at: c.updated_at ?? new Date().toISOString(),
        city,
        mapCoords: { x: geo.x, z: geo.z },
        sessions,
      };

      if (type === "donation") {
        out.goal_amount = Number(c.goalAmount ?? 0);
        out.collected_amount = Number(c.raisedAmount ?? 0);
        out.demo_donation_count = Number(c.demoDonationCount ?? 0);
        out.demo_collected_amount = out.collected_amount;
        out.currency = c.currency ?? "MAD";
        out.progress_pct = Number(c.progressPct ?? 0);
      } else {
        out.requirements = c.requirements ?? "Verified Athar helper volunteer profile.";
        out.min_age = Number(c.min_age ?? 18);
        out.min_interval_days = Number(c.min_interval_days ?? 7);
        out.requires_approval = Boolean(c.requires_approval ?? true);
      }

      return out;
    });
  } catch (error) {
    if (useFallback) return getAtlasCampaigns();
    throw error;
  }
}
