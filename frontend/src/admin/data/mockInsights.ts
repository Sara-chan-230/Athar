import type { ActivityItem, PriorityTask } from "../types";

/* ------------------------------------------------------------------ */
/* Live operational timeline                                           */
/* ------------------------------------------------------------------ */

export const mockActivity: ActivityItem[] = [
  { id: "a-1", tone: "financial", title: "New donation · 1,200 MAD", detail: "Nadia El Idrissi → Weekly family parcels — Tangier", at: "2026-12-12T08:02:00" },
  { id: "a-2", tone: "aid", title: "Aid request REQ-26-4814 submitted", detail: "Mohammed El Hani · Dakhla · Food · 1,500 MAD", at: "2026-12-12T07:48:00" },
  { id: "a-3", tone: "alert", title: "Distribution blocked at checkpoint", detail: "DIST-26-905 · Coastal emergency packs — Dakhla", at: "2026-12-11T22:16:00" },
  { id: "a-4", tone: "volunteer", title: "Volunteer application received", detail: "Imane Sekkat → Solar classroom mentors", at: "2026-12-11T17:22:00" },
  { id: "a-5", tone: "financial", title: "Corporate donation · 10,000 MAD", detail: "Atlas Ventures SA → Weekly family parcels", at: "2026-12-05T11:05:00" },
  { id: "a-6", tone: "system", title: "Campaign closed by Younes B.", detail: "Mobile clinic weekends — Fès · records preserved", at: "2026-11-30T18:00:00" },
  { id: "a-7", tone: "aid", title: "Aid request approved", detail: "Zohra Ait Ali · Al Haouz · Livelihood · 4,200 MAD", at: "2026-12-07T10:20:00" },
  { id: "a-8", tone: "system", title: "Community post reported ×3", detail: "Suspected scam targeting donors · awaiting review", at: "2026-12-12T06:05:00" },
];

/* ------------------------------------------------------------------ */
/* Priority tasks                                                      */
/* ------------------------------------------------------------------ */

export const mockTasks: PriorityTask[] = [
  { id: "t-1", label: "Pending aid requests", detail: "3 awaiting first review · 2 critical", count: 3, severity: "critical", route: "/admin/aid-requests" },
  { id: "t-2", label: "Beneficiary approvals", detail: "2 households need document verification", count: 2, severity: "high", route: "/admin/aid-requests" },
  { id: "t-3", label: "Volunteer approvals", detail: "Applications waiting since 48h", count: 3, severity: "high", route: "/admin/volunteering" },
  { id: "t-4", label: "Reported content", detail: "1 post flagged as suspected scam", count: 1, severity: "critical", route: "/admin/community" },
  { id: "t-5", label: "Distribution problems", detail: "1 delivery stalled at a checkpoint", count: 1, severity: "normal", route: "/admin/distributions" },
];

/* ------------------------------------------------------------------ */
/* Analytics series (fake data)                                        */
/* ------------------------------------------------------------------ */

export interface SeriesPoint {
  label: string;
  value: number;
}

/** Donations received — last 12 weeks (MAD). */
export const donationsWeekly: SeriesPoint[] = [
  { label: "W1", value: 12400 },
  { label: "W2", value: 15200 },
  { label: "W3", value: 13800 },
  { label: "W4", value: 19600 },
  { label: "W5", value: 22100 },
  { label: "W6", value: 18700 },
  { label: "W7", value: 24500 },
  { label: "W8", value: 27300 },
  { label: "W9", value: 25100 },
  { label: "W10", value: 31200 },
  { label: "W11", value: 29400 },
  { label: "W12", value: 36800 },
];

/** Donations received — last 6 months (MAD). */
export const donationsMonthly: SeriesPoint[] = [
  { label: "Jul", value: 58200 },
  { label: "Aug", value: 64900 },
  { label: "Sep", value: 71400 },
  { label: "Oct", value: 86300 },
  { label: "Nov", value: 94800 },
  { label: "Dec", value: 62500 },
];

/** Donations — last 7 days (MAD). */
export const donationsDaily: SeriesPoint[] = [
  { label: "Sat", value: 3200 },
  { label: "Sun", value: 4750 },
  { label: "Mon", value: 2980 },
  { label: "Tue", value: 6120 },
  { label: "Wed", value: 5340 },
  { label: "Thu", value: 7890 },
  { label: "Fri", value: 5450 },
];

/** Aid requests by category. */
export const aidByCategory: SeriesPoint[] = [
  { label: "Food", value: 146 },
  { label: "Medical", value: 118 },
  { label: "Education", value: 84 },
  { label: "Housing", value: 57 },
  { label: "Livelihood", value: 39 },
];

/** Distributions by region (beneficiaries reached). */
export const distributionByRegion: SeriesPoint[] = [
  { label: "Tanger-Tétouan", value: 1240 },
  { label: "Fès-Meknès", value: 1100 },
  { label: "Marrakech-Safi", value: 960 },
  { label: "Drâa-Tafilalet", value: 720 },
  { label: "Oriental", value: 640 },
  { label: "Dakhla", value: 210 },
];

/** Volunteers engaged per month. */
export const volunteersMonthly: SeriesPoint[] = [
  { label: "Jul", value: 64 },
  { label: "Aug", value: 78 },
  { label: "Sep", value: 96 },
  { label: "Oct", value: 121 },
  { label: "Nov", value: 143 },
  { label: "Dec", value: 98 },
];

/** Requests received vs resolved per month. */
export const requestsReceived: SeriesPoint[] = [
  { label: "Jul", value: 82 },
  { label: "Aug", value: 94 },
  { label: "Sep", value: 108 },
  { label: "Oct", value: 126 },
  { label: "Nov", value: 141 },
  { label: "Dec", value: 76 },
];

export const requestsResolved: SeriesPoint[] = [
  { label: "Jul", value: 74 },
  { label: "Aug", value: 88 },
  { label: "Sep", value: 99 },
  { label: "Oct", value: 118 },
  { label: "Nov", value: 133 },
  { label: "Dec", value: 61 },
];

/** Campaign performance leaderboard. */
export const campaignLeaderboard = [
  { label: "Weekly family parcels — Tangier", value: 29750, kind: "financial" as const },
  { label: "Mobile clinic weekends — Fès", value: 24350, kind: "financial" as const },
  { label: "Emergency shelter — Dakhla", value: 8900, kind: "financial" as const },
  { label: "Solar study lamps — Tinghir", value: 0, kind: "financial" as const },
];

export const kpis = {
  fundsRaised: 62950,
  fundsRaisedDelta: 12.4,
  activeCampaigns: 3,
  activeCampaignsDelta: 1,
  donationsThisWeek: 36800,
  donationsThisWeekDelta: 8.2,
  volunteersEngaged: 98,
  volunteersEngagedDelta: -4.1,
  aidRequestsOpen: 5,
  aidRequestsDelta: 2,
  beneficiariesReached: 4870,
  beneficiariesDelta: 6.7,
};
