import type {
  AdminCampaign,
  CampaignEvent,
  DonationRecord,
} from "../types";

/**
 * MOCK CAMPAIGNS — every scenario required to test the campaign integrity rules.
 *
 *  1. draft-winter-kits            → financial DRAFT, zero donations        (deletable)
 *  2. active-solar-lamps           → financial ACTIVE, zero donations       (deletable)
 *  3. active-tangier-parcels       → financial ACTIVE, with donations       (delete FORBIDDEN)
 *  4. closed-fes-mobile-clinic     → financial CLOSED, with donations       (delete FORBIDDEN)
 *  5. cancelled-dakhla-shelter     → financial CANCELLED, with donations    (delete FORBIDDEN)
 *  6. volunteer-marrakech-mentors  → volunteer ACTIVE, participants+sessions(delete FORBIDDEN)
 *  7. draft-coast-cleanup          → volunteer DRAFT, no participants       (deletable)
 *  8. archived-agadir-orchards     → volunteer ARCHIVED, participants       (delete FORBIDDEN)
 */

interface SeedEvent {
  type: CampaignEvent["type"];
  date: string;
  label: string;
  by?: string;
}

interface CampaignSeed {
  id: string;
  kind: AdminCampaign["kind"];
  title: string;
  category: string;
  city: string;
  description: string;
  status: AdminCampaign["status"];
  goalAmount: number;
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
  seedEvents: SeedEvent[];
}

const SEEDS: CampaignSeed[] = [
  {
    id: "draft-winter-kinds",
    kind: "financial",
    title: "Winter kits for eastern families",
    category: "Emergency Relief",
    city: "Oujda",
    description:
      "Thermal blankets, insulated tents and food staples for 400 households across the Oriental region before the first cold snap.",
    status: "draft",
    goalAmount: 40000,
    participantCount: 0,
    sessionCount: 0,
    completedSessionCount: 0,
    createdAt: "2026-12-08T09:20:00",
    coverImage: "/images/help and assistance.jpg",
    coverAlt: "Two hands reaching out to connect against warm sunlight",
    seedEvents: [
      {
        type: "created",
        date: "2026-12-08T09:20:00",
        label: "Draft created by Younes B.",
        by: "Younes B.",
      },
      {
        type: "note",
        date: "2026-12-10T14:05:00",
        label: "Awaiting field validation of the beneficiary list",
        by: "Younes B.",
      },
    ],
  },
  {
    id: "active-solar-lamps",
    kind: "financial",
    title: "Solar study lamps for mountain schools",
    category: "Education",
    city: "Tinghir",
    description:
      "Funding solar reading lamps and winter school kits for three remote classrooms in the Todgha valley.",
    status: "active",
    goalAmount: 25000,
    participantCount: 0,
    sessionCount: 0,
    completedSessionCount: 0,
    createdAt: "2026-11-24T11:00:00",
    publishedAt: "2026-11-26T08:30:00",
    coverImage: "/images/education.jpg",
    coverAlt: "Young student writing thoughtfully in a classroom notebook",
    seedEvents: [
      {
        type: "created",
        date: "2026-11-24T11:00:00",
        label: "Draft created by Salma R.",
        by: "Salma R.",
      },
      {
        type: "published",
        date: "2026-11-26T08:30:00",
        label: "Published to the public site",
        by: "Salma R.",
      },
      {
        type: "note",
        date: "2026-12-02T16:40:00",
        label: "Promoted on the community feed — zero donations so far",
        by: "Salma R.",
      },
    ],
  },
  {
    id: "active-tangier-parcels",
    kind: "financial",
    title: "Weekly family parcels — Tangier",
    category: "Community",
    city: "Tangier",
    description:
      "Weekly household food boxes and warm blankets delivered door to door with verified neighbourhood stewards.",
    status: "active",
    goalAmount: 45000,
    participantCount: 0,
    sessionCount: 0,
    completedSessionCount: 0,
    createdAt: "2026-10-12T10:15:00",
    publishedAt: "2026-10-14T09:00:00",
    coverImage: "/images/volunteering.jpg",
    coverAlt: "Athar volunteer handing an aid parcel to a smiling child",
    seedEvents: [
      {
        type: "created",
        date: "2026-10-12T10:15:00",
        label: "Draft created by Younes B.",
        by: "Younes B.",
      },
      {
        type: "published",
        date: "2026-10-14T09:00:00",
        label: "Published to the public site",
        by: "Younes B.",
      },
    ],
  },
  {
    id: "closed-fes-mobile-clinic",
    kind: "financial",
    title: "Mobile clinic weekends — Fès",
    category: "Healthcare",
    city: "Fès",
    description:
      "Weekend paediatric check-ups, pharmacy sorting and maternal follow-ups in three rural municipalities.",
    status: "closed",
    goalAmount: 30000,
    participantCount: 0,
    sessionCount: 0,
    completedSessionCount: 0,
    createdAt: "2026-08-02T09:00:00",
    publishedAt: "2026-08-05T10:00:00",
    endedAt: "2026-11-30T18:00:00",
    closeNote:
      "Goal reached and the winter rotation handed over to the Fès chapter. All donations remain visible in the historical list.",
    coverImage: "/images/health.jpg",
    coverAlt: "Doctor comforting a young child in a hospital ward",
    seedEvents: [
      {
        type: "created",
        date: "2026-08-02T09:00:00",
        label: "Draft created by Salma R.",
        by: "Salma R.",
      },
      {
        type: "published",
        date: "2026-08-05T10:00:00",
        label: "Published to the public site",
        by: "Salma R.",
      },
      {
        type: "closed",
        date: "2026-11-30T18:00:00",
        label: "Campaign closed — records preserved",
        by: "Younes B.",
      },
    ],
  },
  {
    id: "cancelled-dakhla-shelter",
    kind: "financial",
    title: "Emergency shelter — Dakhla",
    category: "Emergency Relief",
    city: "Dakhla",
    description:
      "Rapid shelter support and solar lanterns for families displaced by coastal flooding.",
    status: "cancelled",
    goalAmount: 25000,
    participantCount: 0,
    sessionCount: 0,
    completedSessionCount: 0,
    createdAt: "2026-09-14T13:40:00",
    publishedAt: "2026-09-16T09:00:00",
    endedAt: "2026-10-21T12:00:00",
    cancelReason:
      "The shelter site was reassigned to a state-led programme. Donations already received were kept on record and donors were informed individually.",
    coverImage: encodeURI("/images/help and assistance.jpg"),
    coverAlt: "Two hands reaching out against warm sunlight",
    seedEvents: [
      {
        type: "created",
        date: "2026-09-14T13:40:00",
        label: "Draft created by Karim A.",
        by: "Karim A.",
      },
      {
        type: "published",
        date: "2026-09-16T09:00:00",
        label: "Published to the public site",
        by: "Karim A.",
      },
      {
        type: "cancelled",
        date: "2026-10-21T12:00:00",
        label: "Cancelled — site reassigned to a state-led programme",
        by: "Karim A.",
      },
    ],
  },
  {
    id: "volunteer-marrakech-mentors",
    kind: "volunteer",
    title: "Solar classroom mentors — Marrakech",
    category: "Education",
    city: "Marrakech",
    description:
      "Volunteers distribute learning kits, install solar study lamps and host weekend reading circles in Al Haouz schools.",
    status: "active",
    goalAmount: 0,
    participantCount: 12,
    sessionCount: 6,
    completedSessionCount: 4,
    createdAt: "2026-09-01T08:30:00",
    publishedAt: "2026-09-03T09:00:00",
    coverImage: "/images/education.jpg",
    coverAlt: "Student writing in a notebook inside a sunlit classroom",
    seedEvents: [
      {
        type: "created",
        date: "2026-09-01T08:30:00",
        label: "Draft created by Salma R.",
        by: "Salma R.",
      },
      {
        type: "published",
        date: "2026-09-03T09:00:00",
        label: "Published to the public site",
        by: "Salma R.",
      },
      {
        type: "participant",
        date: "2026-11-15T17:20:00",
        label: "12 volunteers registered · 4 sessions completed",
        by: "System",
      },
    ],
  },
  {
    id: "draft-coast-cleanup",
    kind: "volunteer",
    title: "Atlantic coast cleanup crew",
    category: "Environment",
    city: "Safi",
    description:
      "A weekend pilot sweep of the Safi coastline — still a draft, no volunteers registered yet.",
    status: "draft",
    goalAmount: 0,
    participantCount: 0,
    sessionCount: 0,
    completedSessionCount: 0,
    createdAt: "2026-12-09T15:10:00",
    coverImage: "/images/life.jpg",
    coverAlt: "Vibrant green seedling growing in dark soil",
    seedEvents: [
      {
        type: "created",
        date: "2026-12-09T15:10:00",
        label: "Draft created by Karim A.",
        by: "Karim A.",
      },
    ],
  },
  {
    id: "archived-agadir-orchards",
    kind: "volunteer",
    title: "Oasis orchard irrigation crew",
    category: "Living Water",
    city: "Agadir",
    description:
      "Seasonal crew installing solar drip lines in the Souss valley. Archived after the autumn planting window closed.",
    status: "archived",
    goalAmount: 0,
    participantCount: 9,
    sessionCount: 5,
    completedSessionCount: 5,
    createdAt: "2026-06-11T10:00:00",
    publishedAt: "2026-06-14T09:00:00",
    endedAt: "2026-11-08T17:00:00",
    archiveNote: "Season closed — preserved for the 2027 planting cycle.",
    coverImage: "/images/life.jpg",
    coverAlt: "Green seedling with a glowing purple ring",
    seedEvents: [
      {
        type: "created",
        date: "2026-06-11T10:00:00",
        label: "Draft created by Karim A.",
        by: "Karim A.",
      },
      {
        type: "published",
        date: "2026-06-14T09:00:00",
        label: "Published to the public site",
        by: "Karim A.",
      },
      {
        type: "archived",
        date: "2026-11-08T17:00:00",
        label: "Archived after the planting window closed",
        by: "Karim A.",
      },
    ],
  },
];

/** Raw donation ledger — attached to campaigns by `campaignId`. */
const RAW_DONATIONS: Omit<
  DonationRecord,
  "campaignTitle" | "receiptIssued" | "currency" | "transactionRef" | "receiptNumber" | "donorCity"
>[] = [
  // — Active financial campaign with donations (active-tangier-parcels)
  { id: "d-1001", reference: "ATH-26-1001", campaignId: "active-tangier-parcels", donorName: "Nadia El Idrissi", donorEmail: "nadia@example.com", amount: 1200, method: "card", status: "completed", date: "2026-12-11T18:24:00" },
  { id: "d-1002", reference: "ATH-26-1002", campaignId: "active-tangier-parcels", donorName: "Mehdi Bourdin", donorEmail: "mehdi@example.com", amount: 500, method: "wallet", status: "completed", date: "2026-12-10T09:12:00" },
  { id: "d-1003", reference: "ATH-26-1003", campaignId: "active-tangier-parcels", donorName: "Fatima Zahra Naji", donorEmail: "fz.naji@example.com", amount: 2500, method: "bank", status: "completed", date: "2026-12-08T13:47:00" },
  { id: "d-1004", reference: "ATH-26-1004", campaignId: "active-tangier-parcels", donorName: "Atlas Ventures SA", donorEmail: "giving@atlasventures.ma", amount: 10000, method: "bank", status: "completed", date: "2026-12-05T11:05:00" },
  { id: "d-1005", reference: "ATH-26-1005", campaignId: "active-tangier-parcels", donorName: "Yassine Ouazzani", donorEmail: "yassine.o@example.com", amount: 300, method: "card", status: "completed", date: "2026-12-03T20:31:00" },
  { id: "d-1006", reference: "ATH-26-1006", campaignId: "active-tangier-parcels", donorName: "Layla Bennani", donorEmail: "layla.b@example.com", amount: 750, method: "wallet", status: "completed", date: "2026-11-29T08:58:00" },
  { id: "d-1007", reference: "ATH-26-1007", campaignId: "active-tangier-parcels", donorName: "Hicham Tazi", donorEmail: "hicham.tazi@example.com", amount: 1500, method: "card", status: "completed", date: "2026-11-24T17:16:00" },
  { id: "d-1008", reference: "ATH-26-1008", campaignId: "active-tangier-parcels", donorName: "Anonymous helper", donorEmail: "anonymous@example.com", amount: 250, method: "cash", status: "completed", date: "2026-11-20T12:00:00" },
  { id: "d-1009", reference: "ATH-26-1009", campaignId: "active-tangier-parcels", donorName: "Sofia Marchand", donorEmail: "sofia.m@example.com", amount: 600, method: "card", status: "completed", date: "2026-11-15T19:42:00" },
  { id: "d-1010", reference: "ATH-26-1010", campaignId: "active-tangier-parcels", donorName: "Rachid Amrani", donorEmail: "rachid.a@example.com", amount: 400, method: "wallet", status: "completed", date: "2026-11-09T10:27:00" },
  { id: "d-1011", reference: "ATH-26-1011", campaignId: "active-tangier-parcels", donorName: "Green Olive Collective", donorEmail: "hello@greenolive.ma", amount: 3000, method: "bank", status: "completed", date: "2026-10-30T15:03:00" },
  { id: "d-1012", reference: "ATH-26-1012", campaignId: "active-tangier-parcels", donorName: "Imane Sekkat", donorEmail: "imane.s@example.com", amount: 850, method: "card", status: "completed", date: "2026-10-22T21:11:00" },
  { id: "d-1013", reference: "ATH-26-1013", campaignId: "active-tangier-parcels", donorName: "Omar Chraibi", donorEmail: "omar.c@example.com", amount: 2000, method: "bank", status: "completed", date: "2026-10-18T09:35:00" },
  { id: "d-1014", reference: "ATH-26-1014", campaignId: "active-tangier-parcels", donorName: "Salma Fassi", donorEmail: "salma.f@example.com", amount: 450, method: "card", status: "pending", date: "2026-12-12T08:02:00" },

  // — Closed financial campaign with donations (closed-fes-mobile-clinic)
  { id: "d-2001", reference: "ATH-26-2001", campaignId: "closed-fes-mobile-clinic", donorName: "Clinic Partners Intl.", donorEmail: "grants@clinicpartners.org", amount: 12000, method: "bank", status: "completed", date: "2026-09-04T10:00:00" },
  { id: "d-2002", reference: "ATH-26-2002", campaignId: "closed-fes-mobile-clinic", donorName: "Amine Serghini", donorEmail: "amine.s@example.com", amount: 1800, method: "card", status: "completed", date: "2026-09-19T14:22:00" },
  { id: "d-2003", reference: "ATH-26-2003", campaignId: "closed-fes-mobile-clinic", donorName: "Hind El Fassi", donorEmail: "hind.f@example.com", amount: 950, method: "wallet", status: "completed", date: "2026-10-02T18:44:00" },
  { id: "d-2004", reference: "ATH-26-2004", campaignId: "closed-fes-mobile-clinic", donorName: "Marjane Solidarity", donorEmail: "csr@marjane.ma", amount: 5000, method: "bank", status: "completed", date: "2026-10-15T11:30:00" },
  { id: "d-2005", reference: "ATH-26-2005", campaignId: "closed-fes-mobile-clinic", donorName: "Julien Perrot", donorEmail: "julien.p@example.com", amount: 400, method: "card", status: "completed", date: "2026-10-27T07:51:00" },
  { id: "d-2006", reference: "ATH-26-2006", campaignId: "closed-fes-mobile-clinic", donorName: "Zineb Alaoui", donorEmail: "zineb.a@example.com", amount: 1250, method: "card", status: "completed", date: "2026-11-06T16:18:00" },
  { id: "d-2007", reference: "ATH-26-2007", campaignId: "closed-fes-mobile-clinic", donorName: "Anonymous helper", donorEmail: "anonymous@example.com", amount: 300, method: "cash", status: "completed", date: "2026-11-14T13:09:00" },
  { id: "d-2008", reference: "ATH-26-2008", campaignId: "closed-fes-mobile-clinic", donorName: "Noura Idrissi", donorEmail: "noura.i@example.com", amount: 2200, method: "wallet", status: "completed", date: "2026-11-22T20:05:00" },
  { id: "d-2009", reference: "ATH-26-2009", campaignId: "closed-fes-mobile-clinic", donorName: "Saad Kettani", donorEmail: "saad.k@example.com", amount: 700, method: "card", status: "refunded", date: "2026-10-08T09:40:00" },

  // — Cancelled financial campaign with donations (cancelled-dakhla-shelter)
  { id: "d-3001", reference: "ATH-26-3001", campaignId: "cancelled-dakhla-shelter", donorName: "Océan Rouge Association", donorEmail: "contact@oceanrouge.ma", amount: 4500, method: "bank", status: "completed", date: "2026-09-20T10:15:00" },
  { id: "d-3002", reference: "ATH-26-3002", campaignId: "cancelled-dakhla-shelter", donorName: "Karim El Malki", donorEmail: "karim.m@example.com", amount: 900, method: "card", status: "completed", date: "2026-09-27T19:26:00" },
  { id: "d-3003", reference: "ATH-26-3003", campaignId: "cancelled-dakhla-shelter", donorName: "Salma Rochdi", donorEmail: "salma.r@example.com", amount: 1500, method: "wallet", status: "completed", date: "2026-10-04T12:48:00" },
  { id: "d-3004", reference: "ATH-26-3004", campaignId: "cancelled-dakhla-shelter", donorName: "Anonymous helper", donorEmail: "anonymous@example.com", amount: 600, method: "cash", status: "completed", date: "2026-10-11T15:33:00" },
  { id: "d-3005", reference: "ATH-26-3005", campaignId: "cancelled-dakhla-shelter", donorName: "Leila Sabri", donorEmail: "leila.s@example.com", amount: 1400, method: "card", status: "completed", date: "2026-10-18T08:19:00" },
  { id: "d-3006", reference: "ATH-26-3006", campaignId: "active-tangier-parcels", donorName: "Youssef Benjelloun", donorEmail: "youssef.b@example.com", amount: 800, method: "card", status: "failed", date: "2026-12-11T11:15:00" },
];

const TITLES: Record<string, string> = Object.fromEntries(
  SEEDS.map((seed) => [seed.id, seed.title]),
);

/** Donation ledger with campaign titles + receipt flags + transaction refs resolved. */
export const mockDonations: DonationRecord[] = RAW_DONATIONS.map((d, idx) => ({
  ...d,
  currency: "MAD" as const,
  campaignTitle: TITLES[d.campaignId] ?? "Unknown campaign",
  receiptIssued: d.status === "completed",
  transactionRef: `TXN-${d.reference.replace("ATH-", "")}-${(4100 + idx).toString(36).toUpperCase()}`,
  receiptNumber: d.status === "completed" ? `RCP-${d.reference}` : undefined,
  donorCity: ["Tangier", "Rabat", "Casablanca", "Marrakech", "Fès", "Dakhla"][idx % 6],
  refundReason:
    d.status === "refunded"
      ? "Duplicate charge requested back by donor via support ticket."
      : undefined,
  refundedAt: d.status === "refunded" ? "2026-10-09T14:20:00" : undefined,
})).sort((a, b) => b.date.localeCompare(a.date));

function donationsFor(campaignId: string): DonationRecord[] {
  return mockDonations.filter((d) => d.campaignId === campaignId);
}

function buildEvents(seed: CampaignSeed, donationCount: number): CampaignEvent[] {
  const events: CampaignEvent[] = seed.seedEvents.map((e, i) => ({
    id: `${seed.id}-e${i}`,
    type: e.type,
    date: e.date,
    label: e.label,
    by: e.by,
  }));

  if (donationCount > 0) {
    events.push({
      id: `${seed.id}-donations`,
      type: "donation",
      date: mockDonations.find((d) => d.campaignId === seed.id)?.date ?? seed.createdAt,
      label: `${donationCount} donation${donationCount > 1 ? "s" : ""} recorded on this campaign`,
      by: "System",
    });
  }

  return events.sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Financial fields are DERIVED from the ledger so the prototype can never
 * show a collected amount that does not match its donation history.
 */
export const mockCampaigns: AdminCampaign[] = SEEDS.map((seed) => {
  const ledger = donationsFor(seed.id);
  const raised =
    seed.kind === "financial"
      ? ledger
          .filter((d) => d.status === "completed")
          .reduce((sum, d) => sum + d.amount, 0)
      : 0;

  return {
    id: seed.id,
    kind: seed.kind,
    title: seed.title,
    category: seed.category,
    city: seed.city,
    description: seed.description,
    status: seed.status,
    goalAmount: seed.goalAmount,
    raisedAmount: raised,
    donationCount: ledger.length,
    participantCount: seed.participantCount,
    sessionCount: seed.sessionCount,
    completedSessionCount: seed.completedSessionCount,
    createdAt: seed.createdAt,
    publishedAt: seed.publishedAt,
    endedAt: seed.endedAt,
    cancelReason: seed.cancelReason,
    closeNote: seed.closeNote,
    archiveNote: seed.archiveNote,
    coverImage: seed.coverImage,
    coverAlt: seed.coverAlt,
    isFeatured: seed.id === "active-tangier-parcels" || seed.id === "volunteer-marrakech-mentors",
    volunteerRequirements:
      seed.kind === "volunteer"
        ? "Minimum age 18 · Moroccan residency or local chapter onboarding · Commitment to full session schedule."
        : undefined,
    events: buildEvents(seed, ledger.length),
  };
});
