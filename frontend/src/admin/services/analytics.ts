import type {
  AdminCampaign,
  AidRequest,
  Distribution,
  DonationRecord,
  VolunteerApplicationRecord,
  VolunteerProfileReview,
} from "../types";
import type { SeriesPoint } from "../components/charts/AreaChart";

type DonationRange = "7d" | "12w" | "6m";

export function donationSeries(
  donations: DonationRecord[],
  range: DonationRange,
): SeriesPoint[] {
  const count = range === "7d" ? 7 : range === "12w" ? 12 : 6;
  const now = new Date();
  const buckets = Array.from({ length: count }, (_, index) => {
    const date = new Date(now);
    if (range === "7d") date.setDate(now.getDate() - (count - index - 1));
    if (range === "12w") date.setDate(now.getDate() - (count - index - 1) * 7);
    if (range === "6m") date.setMonth(now.getMonth() - (count - index - 1), 1);
    return {
      date,
      label: range === "7d"
        ? date.toLocaleDateString("en-GB", { weekday: "short" })
        : range === "12w"
          ? `W${index + 1}`
          : date.toLocaleDateString("en-GB", { month: "short" }),
      value: 0,
    };
  });

  for (const donation of donations) {
    if (donation.status !== "completed" && donation.status !== "demo") continue;
    const submitted = new Date(donation.date);
    if (Number.isNaN(submitted.getTime())) continue;
    let index = -1;
    if (range === "7d") {
      index = count - Math.floor((now.getTime() - submitted.getTime()) / 86_400_000) - 1;
    } else if (range === "12w") {
      index = count - Math.floor((now.getTime() - submitted.getTime()) / (7 * 86_400_000)) - 1;
    } else {
      const age = (now.getFullYear() - submitted.getFullYear()) * 12 + now.getMonth() - submitted.getMonth();
      index = count - age - 1;
    }
    if (index >= 0 && index < count) buckets[index].value += donation.amount;
  }
  return buckets.map(({ label, value }) => ({ label, value }));
}

export function aidCategorySeries(requests: AidRequest[]): SeriesPoint[] {
  const totals = new Map<string, number>();
  for (const request of requests) totals.set(request.category, (totals.get(request.category) ?? 0) + 1);
  return [...totals].map(([label, value]) => ({ label, value }));
}

export function aidOutcomeSeries(requests: AidRequest[]) {
  const count = 6;
  const now = new Date();
  const received = Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - index - 1), 1);
    return { label: date.toLocaleDateString("en-GB", { month: "short" }), value: 0 };
  });
  const resolved = received.map((point) => ({ ...point, value: 0 }));
  const monthIndex = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return -1;
    const age = (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth();
    return count - age - 1;
  };
  for (const request of requests) {
    const submittedIndex = monthIndex(request.submittedAt);
    if (submittedIndex >= 0 && submittedIndex < count) received[submittedIndex].value += 1;
    if (request.status !== "approved" && request.status !== "fulfilled" && request.status !== "rejected") continue;
    const decisionDate = request.decisionHistory[0]?.at;
    const resolvedIndex = decisionDate ? monthIndex(decisionDate) : submittedIndex;
    if (resolvedIndex >= 0 && resolvedIndex < count) resolved[resolvedIndex].value += 1;
  }
  return { received, resolved };
}

export function campaignResults(campaigns: AdminCampaign[]) {
  return campaigns.filter((campaign) => campaign.kind === "financial").map((campaign) => ({
    label: campaign.title,
    value: campaign.raisedAmount,
    goal: campaign.goalAmount,
  }));
}

export function distributionReach(distributions: Distribution[]): SeriesPoint[] {
  const totals = new Map<string, number>();
  for (const distribution of distributions) {
    if (distribution.status !== "delivered" && distribution.status !== "verified") continue;
    totals.set(distribution.region, (totals.get(distribution.region) ?? 0) + distribution.beneficiaries);
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}

export function volunteerTotals(
  profiles: VolunteerProfileReview[],
  applications: VolunteerApplicationRecord[],
): SeriesPoint[] {
  const totals = new Map<string, number>();
  for (const profile of profiles) {
    if (profile.status === "approved" && profile.submittedAt) {
      const month = new Date(profile.submittedAt).toLocaleDateString("en-GB", { month: "short" });
      totals.set(month, (totals.get(month) ?? 0) + 1);
    }
  }
  for (const application of applications) {
    if (application.status !== "approved" && application.attendance !== "attended") continue;
    if (!application.appliedAt) continue;
    const month = new Date(application.appliedAt).toLocaleDateString("en-GB", { month: "short" });
    totals.set(month, (totals.get(month) ?? 0) + 1);
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}
