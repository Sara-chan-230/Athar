export type CampaignKind = "donation" | "volunteer";

export interface Campaign {
  id: string;
  type: CampaignKind;
  city: string;
  countryLabel: string;
  category: string;
  title: string;
  description: string;
  progressPct: number;
  raisedAmount: number;
  demoDonationCount?: number;
  goalAmount: number;
  schedule?: string;
  volunteersJoined: number;
  volunteersNeeded: number;
  imagePath: string;
  imageAlt: string;
  showOnMap: boolean;
  mapX: number;
  mapZ: number;
  elevationLabel: string;
  impactNote: string;
}

export interface DonationPayload {
  campaignId: string;
  campaignCity: string;
  amount: number;
  donorName: string;
  donorEmail: string;
}

export interface VolunteerApplication {
  campaignId: string;
  city: string;
  fullName: string;
  email: string;
  availability: string;
  notes: string;
}

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ?? "";

// Unified seed dataset covering both Donation and Volunteer campaigns until backend API endpoints go live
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
    impactNote: "$50 funds a full household care parcel delivered door to door.",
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
  {
    id: "marrakech",
    type: "donation",
    city: "Marrakech",
    countryLabel: "MOROCCO · MARRAKECH",
    category: "Education",
    title: "A school bag full of possibility.",
    description:
      "Equipping rural classrooms around Marrakech and Al Haouz with solar reading lamps, warm coats, and year-round school kits.",
    progressPct: 68,
    raisedAmount: 34000,
    goalAmount: 50000,
    volunteersJoined: 12,
    volunteersNeeded: 18,
    imagePath: "/images/education.jpg",
    imageAlt: "Young student writing thoughtfully in a classroom notebook",
    showOnMap: true,
    mapX: 0.1,
    mapZ: 0.05,
    elevationLabel: "31.63° N · HIGH ATLAS",
    impactNote: "$25 equips one student with books and supplies for the entire year.",
  },
  {
    id: "agadir",
    type: "volunteer",
    city: "Agadir",
    countryLabel: "MOROCCO · AGADIR",
    category: "Living Water",
    title: "Water & orchard field volunteers.",
    description:
      "Work alongside Souss oasis growers installing solar drip irrigation lines and planting resilient community saplings.",
    progressPct: 73,
    raisedAmount: 0,
    goalAmount: 0,
    schedule: "2 days / month",
    volunteersJoined: 11,
    volunteersNeeded: 15,
    imagePath: "/images/life.jpg",
    imageAlt: "Vibrant green seedling growing inside dark soil with a glowing purple ring",
    showOnMap: true,
    mapX: -2.1,
    mapZ: 1.05,
    elevationLabel: "30.42° N · SOUSS VALLEY",
    impactNote: "One weekend crew installs irrigation supporting five rural households.",
  },
  {
    id: "dakhla",
    type: "donation",
    city: "Dakhla",
    countryLabel: "MOROCCO · DAKHLA",
    category: "Emergency Relief",
    title: "Light for long distances.",
    description:
      "Direct solar home lanterns, emergency food packs, and rapid shelter support reaching remote southern families.",
    progressPct: 45,
    raisedAmount: 13500,
    goalAmount: 30000,
    volunteersJoined: 6,
    volunteersNeeded: 10,
    imagePath: encodeURI("/images/help and assistance.jpg"),
    imageAlt: "Two hands reaching out to connect against warm sunlight",
    showOnMap: true,
    mapX: -4.2,
    mapZ: 1.95,
    elevationLabel: "23.71° N · ATLANTIC SOUTH",
    impactNote: "$50 supplies emergency rations and a solar home lantern.",
  },
  {
    id: "alhaouz-mentors",
    type: "volunteer",
    city: "Al Haouz",
    countryLabel: "MOROCCO · AL HAOUZ",
    category: "Education",
    title: "Solar classroom mentors.",
    description:
      "Distribute learning kits, install solar study lamps in mountain schools, and host weekend reading circles.",
    progressPct: 60,
    raisedAmount: 0,
    goalAmount: 0,
    schedule: "4 hrs / week",
    volunteersJoined: 9,
    volunteersNeeded: 15,
    imagePath: "/images/education.jpg",
    imageAlt: "Student writing in a notebook inside a sunlit classroom",
    showOnMap: false,
    mapX: 0,
    mapZ: 0,
    elevationLabel: "HIGH ATLAS",
    impactNote: "Two afternoon sessions keep a village reading hub open all week.",
  },
  {
    id: "tangier-stewards",
    type: "volunteer",
    city: "Northern Coast",
    countryLabel: "MOROCCO · TANGIER",
    category: "Community",
    title: "Parcel distribution stewards.",
    description:
      "Coordinate household relief kits, verify recipient handovers, and ensure dignified neighborhood deliveries.",
    progressPct: 78,
    raisedAmount: 0,
    goalAmount: 0,
    schedule: "Weekends · On-site",
    volunteersJoined: 14,
    volunteersNeeded: 18,
    imagePath: "/images/volunteering.jpg",
    imageAlt: "Athar volunteer delivering an aid parcel to a smiling child",
    showOnMap: false,
    mapX: 0,
    mapZ: 0,
    elevationLabel: "NORTHERN HUB",
    impactNote: "Weekend stewards help deliver over 120 verified family parcels.",
  },
];

export function getStaticCampaigns(): Campaign[] {
  return STATIC_CAMPAIGNS;
}

export async function fetchCampaigns(): Promise<Campaign[]> {
  if (API_BASE_URL) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/campaigns`);
      if (res.ok) {
        const data = (await res.json()) as Campaign[];
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch {
      // Fallback gracefully to static conception data while backend API is offline
    }
  }
  return STATIC_CAMPAIGNS;
}

export async function submitDonation(payload: DonationPayload): Promise<{ ok: boolean }> {
  if (API_BASE_URL) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) return { ok: true };
    } catch {
      // Simulate clean offline persistence during frontend conception phase
    }
  }
  return { ok: true };
}

export async function submitVolunteerApplication(
  payload: VolunteerApplication,
): Promise<{ ok: boolean }> {
  if (API_BASE_URL) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/volunteers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) return { ok: true };
    } catch {
      // Simulate clean offline persistence during frontend conception phase
    }
  }
  return { ok: true };
}
