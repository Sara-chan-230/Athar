import { useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import {
  aidCategorySeries,
  aidOutcomeSeries,
  campaignResults,
  distributionReach,
  donationSeries,
  volunteerTotals,
} from "../services/analytics";
import AreaChart from "../components/charts/AreaChart";
import BarChart from "../components/charts/BarChart";
import DonutChart from "../components/charts/DonutChart";
import { ProgressBar, SectionHeader, money } from "../components/ui/primitives";
import { useSectionReveal } from "../hooks/motion";

type RangeKey = "7d" | "12w" | "6m";

export default function AnalyticsAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [range, setRange] = useState<RangeKey>("6m");
  const ranges = useMemo(() => [
    { key: "7d" as const, label: "Last 7 days", data: donationSeries(state.donations, "7d") },
    { key: "12w" as const, label: "Last 12 weeks", data: donationSeries(state.donations, "12w") },
    { key: "6m" as const, label: "Last 6 months", data: donationSeries(state.donations, "6m") },
  ], [state.donations]);
  const activeSeries = ranges.find((item) => item.key === range) ?? ranges[2];
  const aidOutcomes = useMemo(() => aidOutcomeSeries(state.aidRequests), [state.aidRequests]);
  const aidByCategory = useMemo(() => aidCategorySeries(state.aidRequests), [state.aidRequests]);
  const campaigns = useMemo(() => campaignResults(state.campaigns), [state.campaigns]);
  const regionalReach = useMemo(() => distributionReach(state.distributions), [state.distributions]);
  const monthlyVolunteers = useMemo(
    () => volunteerTotals(state.volunteerProfiles, state.applications),
    [state.volunteerProfiles, state.applications],
  );

  const userRolesSlices = useMemo(
    () => [
      { label: "Helpers", value: state.users.filter((u) => u.role === "helper").length, color: "#5B4BDB" },
      { label: "Beneficiaries", value: state.users.filter((u) => u.role === "beneficiary").length, color: "#FF6B4A" },
      { label: "Distributors", value: state.users.filter((u) => u.role === "distributor").length, color: "#0e9f6e" },
      { label: "Administrators", value: state.users.filter((u) => u.role === "admin").length, color: "#12102B" },
    ],
    [state.users],
  );

  const communityTotals = useMemo(() => {
    const published = state.posts.filter((p) => p.status === "published");
    return {
      posts: published.length,
      likes: published.reduce((s, p) => s + p.likes, 0),
      comments: published.reduce((s, p) => s + p.comments, 0),
    };
  }, [state.posts]);

  const handleExportCsv = () => {
    const rows = [
      ["Metric", "Value"],
      ["Exported At", new Date().toISOString()],
      ["Completed Donations Total", money(state.donations.filter((d) => d.status === "completed").reduce((s, d) => s + d.amount, 0))],
      ["Total Campaigns", String(state.campaigns.length)],
      ["Total Aid Requests", String(state.aidRequests.length)],
      ["Delivered Distributions", String(state.distributions.filter((d) => d.status === "delivered" || d.status === "verified").length)],
      ["Published Community Posts", String(communityTotals.posts)],
      ["Community Likes", String(communityTotals.likes)],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `athar-impact-report-${range}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    actions.toast("success", "Analytics CSV exported", `athar-impact-report-${range}.csv`);
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Analytics · Humanitarian Reporting"
        title="Platform Performance & Impact Reports"
        description="Analyze MAD fundraising velocity, campaign goal attainment, request turnaround, regional delivery reach, and community engagement."
        actions={
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div className="ath-tabs ath-range-toolbar" role="tablist">
              {ranges.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  role="tab"
                  aria-selected={range === r.key}
                  className={`ath-tab${range === r.key ? " is-active" : ""}`}
                  onClick={() => setRange(r.key)}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button type="button" className="ath-btn ath-btn-coral" onClick={handleExportCsv}>
              <Download size={15} />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Row 1: Donations Over Time + User Role Breakdown */}
      <div className="ath-grid-12" style={{ marginBottom: 24 }}>
        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-8">
          <p className="ath-eyebrow">Financial Performance</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 14px" }}>
            Donation Volume ({activeSeries.label}) · MAD
          </h2>
          <AreaChart
            key={range}
            data={activeSeries.data}
            height={250}
            ariaLabel="Donation volume over time in MAD"
            format={(v) => money(v)}
          />
        </section>

        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-4">
          <p className="ath-eyebrow">Ecosystem</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 14px" }}>
            Users by Role
          </h2>
          <DonutChart
            slices={userRolesSlices}
            centerValue={String(state.users.length)}
            centerLabel="Accounts"
            ariaLabel="Platform users by role"
          />
        </section>
      </div>

      {/* Row 2: Aid Requests Turnaround + Volunteers Trend */}
      <div className="ath-grid-12" style={{ marginBottom: 24 }}>
        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-6">
          <p className="ath-eyebrow">Aid Request Outcomes</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 14px" }}>
            Submitted vs. Resolved Requests
          </h2>
          <AreaChart
            data={aidOutcomes.received}
            data2={aidOutcomes.resolved}
            legend={["Submitted", "Resolved"]}
            height={230}
            ariaLabel="Aid requests submitted versus resolved"
          />
        </section>

        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-6">
          <p className="ath-eyebrow">Volunteering Growth</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 14px" }}>
            Active Volunteers per Month
          </h2>
          <BarChart
            data={monthlyVolunteers}
            height={230}
            color="#FF6B4A"
            ariaLabel="Active volunteers per month"
            format={(v) => `${v} volunteers`}
          />
        </section>
      </div>

      {/* Row 3: Campaign Success Rates + Regional Reach + Community Engagement */}
      <div className="ath-grid-12">
        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-5">
          <p className="ath-eyebrow">Campaign Goals vs. Collected</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 16px" }}>
            Campaign Success Rates
          </h2>
          <div style={{ display: "grid", gap: 14 }}>
            {campaigns.map((row) => {
              const goal = row.goal;
              const pct = Math.min(100, Math.round((row.value / goal) * 100));
              return (
                <div key={row.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                    <span style={{ fontWeight: 600 }}>{row.label}</span>
                    <span>{money(row.value)} ({pct}%)</span>
                  </div>
                  <ProgressBar value={pct} tone={pct >= 75 ? "success" : "coral"} height={7} />
                </div>
              );
            })}
          </div>
        </section>

        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-4">
          <p className="ath-eyebrow">Distribution Reach</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 14px" }}>
            Beneficiaries by Region
          </h2>
          <BarChart
            data={regionalReach}
            height={220}
            ariaLabel="Beneficiaries reached by Moroccan region"
            format={(v) => `${v} people`}
          />
        </section>

        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-3">
          <p className="ath-eyebrow">Engagement</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 16px" }}>
            Community & Requests
          </h2>
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 14, background: "var(--ath-surface-2)", border: "1px solid var(--ath-line)" }}>
              <div className="ath-kpi-label">Published Stories</div>
              <div className="ath-serif ath-tnum" style={{ fontSize: 28, marginTop: 4 }}>{communityTotals.posts}</div>
            </div>
            <div style={{ padding: 14, borderRadius: 14, background: "var(--ath-surface-2)", border: "1px solid var(--ath-line)" }}>
              <div className="ath-kpi-label">Community Likes & Comments</div>
              <div className="ath-serif ath-tnum" style={{ fontSize: 28, marginTop: 4 }}>
                {communityTotals.likes} / {communityTotals.comments}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 14, background: "var(--ath-majorelle-soft)" }}>
              <div className="ath-kpi-label" style={{ color: "#5B4BDB" }}>Top Requested Aid Category</div>
              <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                {aidByCategory[0]?.label ?? "No requests"} ({aidByCategory[0]?.value ?? 0} req.)
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
