import { useMemo, useRef } from "react";
import { Activity, Download, TrendingDown, TrendingUp } from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal, useTilt } from "../hooks/motion";
import {
  aidByCategory,
  distributionByRegion,
  donationsDaily,
  donationsMonthly,
  kpis,
  requestsReceived,
  volunteersMonthly,
} from "../data/mockInsights";
import AreaChart from "../components/charts/AreaChart";
import BarChart from "../components/charts/BarChart";
import DonutChart from "../components/charts/DonutChart";
import Sparkline from "../components/charts/Sparkline";
import { Counter, ProgressBar, SectionHeader, money } from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* KPI card — tilt + animated counter + sparkline                      */
/* ------------------------------------------------------------------ */

interface AnalyticsKpi {
  label: string;
  value: number;
  unit?: string;
  delta: number;
  deltaSuffix?: string;
  deltaLabel: string;
  spark: number[];
  color: string;
  tone?: "default" | "coral" | "mix";
}

function KpiCard({ kpi, index }: { kpi: AnalyticsKpi; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, { max: 6 });
  const up = kpi.delta >= 0;

  return (
    <div
      ref={ref}
      data-enter
      className={`ath-kpi ${kpi.tone === "coral" ? "tone-coral" : kpi.tone === "mix" ? "tone-mix" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="ath-kpi-label">{kpi.label}</p>
        <span className={`ath-delta ${up ? "up" : "down"}`}>
          {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {up ? "+" : "−"}
          {Math.abs(kpi.delta)}
          {kpi.deltaSuffix ?? "%"}
        </span>
      </div>

      <div className="ath-kpi-value">
        <Counter value={kpi.value} duration={1.3 + index * 0.08} />
        {kpi.unit && <span className="ath-kpi-unit">{kpi.unit}</span>}
      </div>

      <div className="flex items-end justify-between gap-4" style={{ marginTop: 14 }}>
        <span style={{ fontSize: 12, color: "var(--ath-mute)", maxWidth: 132, lineHeight: 1.4 }}>
          {kpi.deltaLabel}
        </span>
        <div style={{ width: 88, flex: "none" }}>
          <Sparkline data={kpi.spark} color={kpi.color} height={34} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const STATUS_ORDER = ["active", "draft", "closed", "cancelled", "archived"] as const;

const STATUS_PALETTE: Record<string, string> = {
  draft: "#9d9ab8",
  active: "#0e9f6e",
  closed: "#5B4BDB",
  cancelled: "#e5484d",
  archived: "#d98324",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  active: "Active",
  closed: "Closed",
  cancelled: "Cancelled",
  archived: "Archived",
};

export default function AnalyticsPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);

  useSectionReveal(rootRef);

  const kpiList: AnalyticsKpi[] = [
    {
      label: "Total funds raised",
      value: kpis.fundsRaised,
      unit: "MAD",
      delta: kpis.fundsRaisedDelta,
      deltaLabel: "vs. previous period",
      spark: donationsMonthly.map((d) => d.value),
      color: "#5B4BDB",
      tone: "mix",
    },
    {
      label: "Donations this period",
      value: kpis.donationsThisWeek,
      unit: "MAD",
      delta: kpis.donationsThisWeekDelta,
      deltaLabel: "across all live campaigns",
      spark: donationsDaily.map((d) => d.value),
      color: "#FF6B4A",
      tone: "coral",
    },
    {
      label: "Beneficiaries reached",
      value: kpis.beneficiariesReached,
      unit: "people",
      delta: kpis.beneficiariesDelta,
      deltaLabel: "verified handovers",
      spark: [3800, 4050, 4260, 4480, 4650, 4870],
      color: "#0e9f6e",
    },
    {
      label: "Volunteers engaged",
      value: kpis.volunteersEngaged,
      delta: kpis.volunteersEngagedDelta,
      deltaLabel: "active this month",
      spark: volunteersMonthly.map((d) => d.value),
      color: "#5B4BDB",
    },
  ];

  const statusSlices = useMemo(
    () =>
      STATUS_ORDER.map((s) => ({
        label: STATUS_LABELS[s],
        value: state.campaigns.filter((c) => c.status === s).length,
        color: STATUS_PALETTE[s],
      })),
    [state.campaigns],
  );

  const leaderboard = useMemo(
    () =>
      state.campaigns
        .filter((c) => c.kind === "financial")
        .slice()
        .sort((a, b) => b.raisedAmount - a.raisedAmount),
    [state.campaigns],
  );

  const aidTotal = aidByCategory.reduce((s, c) => s + c.value, 0);

  const handleExport = () =>
    actions.toast(
      "info",
      "Report queued",
      "A PDF snapshot of these analytics will appear in the Reports drawer (mock only).",
    );

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Insight"
        title="Analytics & reports"
        description="Six-month performance across donations, aid delivery, reach and engagement."
        actions={
          <button type="button" className="ath-btn ath-btn-ghost" onClick={handleExport}>
            <Download size={15} aria-hidden="true" />
            Export report (mock)
          </button>
        }
      />

      {/* ============ KPIs ============ */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(232px, 1fr))",
          gap: 18,
          marginBottom: 30,
        }}
      >
        {kpiList.map((k, i) => (
          <KpiCard key={k.label} kpi={k} index={i} />
        ))}
      </section>

      {/* ============ ROW 1 — trend + status ============ */}
      <div className="ath-grid-12" style={{ marginBottom: 24 }}>
        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="ath-eyebrow">Momentum</p>
              <h2 className="ath-serif" style={{ fontSize: 26, margin: "8px 0 0" }}>
                Donations vs. aid requests resolved
              </h2>
              <p style={{ fontSize: 13, color: "var(--ath-mute)", marginTop: 6 }}>
                {money(donationsMonthly.reduce((s, d) => s + d.value, 0))} raised over{" "}
                {donationsMonthly.length} months · {aidTotal} aid requests recorded
              </p>
            </div>
            <span className="ath-tag">
              <Activity size={12} aria-hidden="true" />
              6-month view
            </span>
          </div>

          <div style={{ marginTop: 18 }}>
            <AreaChart
              data={donationsMonthly}
              data2={requestsReceived}
              legend={["Donations (MAD)", "Requests received"]}
              format={(v) => money(v)}
              height={286}
              ariaLabel="Donations in MAD against aid requests received, per month"
            />
          </div>
        </section>

        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-4">
          <p className="ath-eyebrow">Portfolio</p>
          <h2 className="ath-serif" style={{ fontSize: 26, margin: "8px 0 4px" }}>
            Campaigns by status
          </h2>
          <p style={{ fontSize: 13, color: "var(--ath-mute)", marginBottom: 18 }}>
            {state.campaigns.length} campaigns tracked · history preserved
          </p>
          <DonutChart
            slices={statusSlices}
            centerValue={String(state.campaigns.length)}
            centerLabel="Campaigns"
            ariaLabel="Campaigns by status"
          />
        </section>
      </div>

      {/* ============ ROW 2 — reach + leaderboard ============ */}
      <div className="ath-grid-12" style={{ marginBottom: 24 }}>
        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-7">
          <SectionHeader
            eyebrow="Reach"
            title="Beneficiaries by region"
            description="Verified handovers per administrative region."
          />
          <BarChart
            data={distributionByRegion}
            height={264}
            ariaLabel="Beneficiaries reached per region"
            format={(v) => v.toLocaleString("en-US")}
          />
        </section>

        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-5">
          <SectionHeader
            eyebrow="Performance"
            title="Campaign leaderboard"
            description="Financial campaigns ranked by funds raised."
          />

          {leaderboard.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--ath-mute)", marginTop: 0 }}>
              No financial campaigns yet — create a draft to start collecting donations.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 18 }}>
              {leaderboard.map((c, i) => {
                const pct =
                  c.goalAmount > 0
                    ? Math.min(100, (c.raisedAmount / c.goalAmount) * 100)
                    : 0;
                return (
                  <div key={c.id}>
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex items-center" style={{ gap: 8, minWidth: 0 }}>
                        <span
                          className="ath-tnum"
                          style={{ fontSize: 11.5, fontWeight: 700, color: "var(--ath-mute)", width: 14 }}
                        >
                          {i + 1}
                        </span>
                        <span
                          style={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {c.title}
                        </span>
                      </span>
                      <span
                        className="ath-tnum"
                        style={{ fontSize: 13.5, fontWeight: 700, flex: "none" }}
                      >
                        {money(c.raisedAmount)}
                      </span>
                    </div>

                    <div style={{ marginTop: 9 }}>
                      <ProgressBar value={pct} tone={i === 0 ? "coral" : "majorelle"} />
                    </div>

                    <div
                      className="flex items-center justify-between"
                      style={{ fontSize: 11.5, color: "var(--ath-mute)", marginTop: 6 }}
                    >
                      <span>Goal {money(c.goalAmount)}</span>
                      <span className="ath-tnum">{Math.round(pct)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ============ ROW 3 — engagement + aid mix ============ */}
      <div className="ath-grid-12">
        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-7">
          <SectionHeader
            eyebrow="Engagement"
            title="Volunteers per month"
            description="Members actively serving in field sessions, month by month."
          />
          <BarChart
            data={volunteersMonthly}
            height={264}
            color="#FF6B4A"
            ariaLabel="Volunteers engaged per month"
            format={(v) => `${v}`}
          />
        </section>

        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-5">
          <SectionHeader
            eyebrow="Needs"
            title="Aid by category"
            description="Share of recorded requests per programme area."
            actions={
              <span className="ath-tag coral">
                <Activity size={12} aria-hidden="true" />
                {aidTotal} total
              </span>
            }
          />

          <div style={{ display: "grid", gap: 15 }}>
            {aidByCategory.map((c, i) => {
              const pct = Math.round((c.value / aidTotal) * 100);
              return (
                <div key={c.label}>
                  <div
                    className="flex items-center justify-between"
                    style={{ fontSize: 13, marginBottom: 7 }}
                  >
                    <span style={{ fontWeight: 600 }}>{c.label}</span>
                    <span className="ath-tnum" style={{ color: "var(--ath-mute)" }}>
                      {c.value} · {pct}%
                    </span>
                  </div>
                  <ProgressBar value={pct} tone={i % 2 === 0 ? "majorelle" : "coral"} />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
