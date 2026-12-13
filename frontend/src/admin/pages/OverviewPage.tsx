import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Flag,
  HeartHandshake,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal } from "../hooks/motion";
import type { PriorityTask } from "../types";
import AreaChart from "../components/charts/AreaChart";
import BarChart from "../components/charts/BarChart";
import DonutChart from "../components/charts/DonutChart";
import { aidCategorySeries, donationSeries } from "../services/analytics";
import { Counter, SectionHeader, money } from "../components/ui/primitives";

/* ------------------------------------------------------------------ */

type RangeKey = "7d" | "12w" | "6m";

const RANGE_LABELS: Record<RangeKey, { label: string; unit: string }> = {
  "7d": { label: "7 days", unit: "day" },
  "12w": { label: "12 weeks", unit: "week" },
  "6m": { label: "6 months", unit: "month" },
};

function ago(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.max(0, Math.floor(diff / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning.";
  if (h < 18) return "Good afternoon.";
  return "Good evening.";
}

/* ------------------------------------------------------------------ */
/* KPI card — tilt + animated counter + sparkline                      */
/* ------------------------------------------------------------------ */

interface KpiDef {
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

function KpiCard({ kpi, index, primary = false }: { kpi: KpiDef; index: number; primary?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const up = kpi.delta >= 0;

  return (
    <div
      ref={ref}
      data-enter
      className={`ath-kpi${primary ? " ath-kpi-primary" : ""}`}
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

      <p className="ath-kpi-context">{kpi.deltaLabel}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Priority task row                                                    */
/* ------------------------------------------------------------------ */

const TASK_ICONS = [ShieldCheck, Users, HeartHandshake, MessageSquare, Package];

function TaskRow({ task, onOpen }: { task: PriorityTask; onOpen: (route: string) => void }) {
  const idx = Number(task.id.split("-")[1]) - 1;
  const Icon = TASK_ICONS[idx] ?? ClipboardList;
  const critical = task.severity === "critical";

  return (
    <button
      type="button"
      className={`ath-task ${task.severity}`}
      onClick={() => onOpen(task.route)}
      style={{ width: "100%", textAlign: "left" }}
    >
      <span
        className="ath-task-count"
        style={{ color: critical ? "var(--ath-coral)" : "var(--ath-ink)" }}
      >
        <Counter value={task.count} duration={1.1} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 14, fontWeight: 600 }}>{task.label}</span>
        <span
          style={{ display: "block", fontSize: 12.5, color: "var(--ath-mute)", marginTop: 3 }}
        >
          {task.detail}
        </span>
      </span>
      <span
        style={{
          width: 34,
          height: 34,
          borderRadius: 12,
          display: "grid",
          placeItems: "center",
          background: critical ? "var(--ath-coral-soft)" : "var(--ath-majorelle-soft)",
          color: critical ? "var(--ath-coral)" : "var(--ath-majorelle)",
          flex: "none",
        }}
      >
        <Icon size={16} aria-hidden="true" />
      </span>
      <ArrowRight size={15} color="var(--ath-mute)" aria-hidden="true" />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function OverviewPage() {
  const { state } = useAdmin();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<RangeKey>("12w");

  useSectionReveal(rootRef, { stagger: 0.06, start: "top 88%" });

  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 600);
    return () => window.clearTimeout(t);
  }, []);

  const ranges = useMemo(
    () => (Object.keys(RANGE_LABELS) as RangeKey[]).map((key) => ({
      key,
      ...RANGE_LABELS[key],
      data: donationSeries(state.donations, key),
    })),
    [state.donations],
  );
  const activeRange = ranges.find((item) => item.key === range)!;
  const rangeTotal = activeRange.data.reduce((s, d) => s + d.value, 0);
  const rangeAvg = Math.round(rangeTotal / activeRange.data.length);
  const best = activeRange.data.reduce((a, b) => (b.value > a.value ? b : a));

  const statusSlices = useMemo(() => {
    const palette: Record<string, string> = {
      draft: "#9d9ab8",
      active: "#0e9f6e",
      closed: "#5B4BDB",
      cancelled: "#e5484d",
      archived: "#d98324",
    };
    const order = ["active", "draft", "closed", "cancelled", "archived"] as const;
    const labels: Record<string, string> = {
      draft: "Draft",
      active: "Active",
      closed: "Closed",
      cancelled: "Cancelled",
      archived: "Archived",
    };
    return order.map((s) => ({
      label: labels[s],
      value: state.campaigns.filter((c) => c.status === s).length,
      color: palette[s],
    }));
  }, [state.campaigns]);

  const openAid = state.aidRequests.filter(
    (a) => a.status === "pending" || a.status === "in_review" || a.status === "need_info",
  ).length;
  const raisedTotal = state.donations
    .filter((donation) => donation.status === "completed" || donation.status === "demo")
    .reduce((sum, donation) => sum + donation.amount, 0);
  const weeklyTotal = donationSeries(state.donations, "7d").reduce((sum, point) => sum + point.value, 0);
  const engagedVolunteers = state.applications.filter(
    (application) => application.status === "approved" || application.attendance === "attended",
  ).length;
  const beneficiariesReached = state.distributions
    .filter((distribution) => distribution.status === "delivered" || distribution.status === "verified")
    .reduce((sum, distribution) => sum + distribution.beneficiaries, 0);
  const aidByCategory = useMemo(() => aidCategorySeries(state.aidRequests), [state.aidRequests]);
  const priorityTasks: PriorityTask[] = [
    { id: "task-1", label: "Pending aid requests", detail: "Awaiting review", count: openAid, severity: openAid ? "critical" : "normal", route: "/admin/aid-requests" },
    { id: "task-2", label: "Beneficiary approvals", detail: "Profiles awaiting verification", count: state.users.filter((user) => user.role === "beneficiary" && !user.verified).length, severity: "high", route: "/admin/users" },
    { id: "task-3", label: "Volunteer approvals", detail: "Profiles and session applications awaiting review", count: state.volunteerProfiles.filter((profile) => profile.status === "pending").length + state.applications.filter((application) => application.status === "pending").length, severity: "high", route: "/admin/volunteering" },
    { id: "task-4", label: "Reported content", detail: "Posts awaiting moderation", count: state.posts.filter((post) => post.reports > 0 || post.status === "pending").length, severity: "critical", route: "/admin/community" },
    { id: "task-5", label: "Distribution problems", detail: "Field delivery issues", count: state.distributions.filter((distribution) => distribution.status === "issue").length, severity: "normal", route: "/admin/distributions" },
  ];

  const kpiList: KpiDef[] = [
    {
      label: "Funds raised",
      value: raisedTotal,
      unit: "MAD",
      delta: 0,
      deltaLabel: "vs. previous period",
      spark: donationSeries(state.donations, "6m").map((d) => d.value),
      color: "#5B4BDB",
      tone: "mix",
    },
    {
      label: "Active campaigns",
      value: state.campaigns.filter((c) => c.status === "active").length,
      delta: 0,
      deltaSuffix: "",
      deltaLabel: "net change this month",
      spark: state.campaigns.map((campaign) => campaign.status === "active" ? 1 : 0).slice(-6),
      color: "#5B4BDB",
    },
    {
      label: "Donations this week",
      value: weeklyTotal,
      unit: "MAD",
      delta: 0,
      deltaLabel: "across all live campaigns",
      spark: donationSeries(state.donations, "7d").map((d) => d.value),
      color: "#FF6B4A",
      tone: "coral",
    },
    {
      label: "Volunteers engaged",
      value: engagedVolunteers,
      delta: 0,
      deltaLabel: "active this month",
      spark: state.applications.slice(-6).map((application) => application.status === "approved" ? 1 : 0),
      color: "#5B4BDB",
    },
    {
      label: "Aid requests open",
      value: openAid,
      delta: 0,
      deltaSuffix: "",
      deltaLabel: "awaiting a decision",
      spark: state.aidRequests.slice(-6).map((request) => request.status === "pending" || request.status === "in_review" ? 1 : 0),
      color: "#FF6B4A",
      tone: "coral",
    },
    {
      label: "Beneficiaries reached",
      value: beneficiariesReached,
      delta: 0,
      deltaLabel: "verified handovers",
      spark: state.distributions.slice(-6).map((distribution) => distribution.beneficiaries),
      color: "#0e9f6e",
    },
  ];

  return (
    <div ref={rootRef}>
      {/* ================= WELCOME ================= */}
      <section
        data-enter
        className="ath-card ath-card-dark"
        style={{ padding: "22px 24px", marginBottom: 22 }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, flexWrap: "wrap" }}>
          <div style={{ minWidth: 0 }}>
            <div className="flex flex-wrap items-center" style={{ gap: 10 }}>
              <span className="ath-eyebrow" style={{ color: "#a9a3d6" }}>Human Impact Control Center</span>
              <span className="ath-live">Live</span>
            </div>
            <h1 className="ath-serif" style={{ fontSize: "clamp(26px, 2.6vw, 30px)", lineHeight: 1.15, margin: "8px 0 0" }}>
              {greeting()}
            </h1>
            <p style={{ marginTop: 6, fontSize: 13, lineHeight: 1.55, color: "rgba(244,243,255,.68)", maxWidth: 720 }}>
              {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              {" · "}{state.campaigns.filter((campaign) => campaign.status === "active").length} campaigns are live, {openAid} aid requests need a decision, and {state.distributions.filter((distribution) => distribution.status === "issue").length} distributions need attention.
            </p>
          </div>

          <div className="flex flex-wrap items-center" style={{ gap: 10 }}>
            <Link to="/admin/aid-requests" className="ath-btn ath-btn-coral">
              <ShieldCheck size={15} aria-hidden="true" />
              Review {openAid} requests
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link to="/admin/campaigns" className="ath-btn ath-btn-light">
              <Flag size={14} aria-hidden="true" />
              Manage campaigns
            </Link>
          </div>
        </div>
      </section>

      {/* ================= KPIs ================= */}
      <section
        className="ath-kpi-grid"
        style={{
          display: "grid",
          gap: 10,
          marginBottom: 22,
        }}
      >
        <KpiCard kpi={kpiList[0]} index={0} primary />
        <div className="ath-kpi-companions">
          {kpiList.slice(1).map((k, i) => (
            <KpiCard key={k.label} kpi={k} index={i + 1} />
          ))}
        </div>
      </section>

      {/* ================= ANALYTICS ================= */}
      <div className="ath-grid-12" style={{ marginBottom: 30 }}>
        <section data-enter className="ath-card ath-card-pad col-span-12 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="ath-eyebrow">Momentum</p>
              <h2 className="ath-serif" style={{ fontSize: 26, margin: "8px 0 0" }}>
                Donations received
              </h2>
              <p style={{ fontSize: 13, color: "var(--ath-mute)", marginTop: 6 }}>
                {money(rangeTotal)} over {activeRange.data.length} {activeRange.unit}s · peak{" "}
                {money(best.value)} in {best.label}
              </p>
            </div>
            <div className="ath-tabs ath-range-toolbar" role="tablist" aria-label="Chart range">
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
          </div>

          <div style={{ marginTop: 18 }}>
            <AreaChart
              key={range}
              data={activeRange.data}
              height={272}
              ariaLabel="Donations received over the selected range"
              legend={[`Donations per ${activeRange.unit}`, "Compare"]}
              format={(v) => money(v)}
            />
          </div>

          <div
            className="flex flex-wrap"
            style={{
              gap: 34,
              marginTop: 16,
              borderTop: "1px solid var(--ath-line)",
              paddingTop: 16,
            }}
          >
            <div>
              <div className="ath-kpi-label">Total</div>
              <div className="ath-serif ath-tnum" style={{ fontSize: 24, marginTop: 6 }}>
                {money(rangeTotal)}
              </div>
            </div>
            <div>
              <div className="ath-kpi-label">Average / {activeRange.unit}</div>
              <div className="ath-serif ath-tnum" style={{ fontSize: 24, marginTop: 6 }}>
                {money(rangeAvg)}
              </div>
            </div>
            <div>
              <div className="ath-kpi-label">Receipts issued</div>
              <div className="ath-serif ath-tnum" style={{ fontSize: 24, marginTop: 6 }}>
                {state.donations.filter((d) => d.receiptIssued).length}
              </div>
            </div>
          </div>
        </section>

        <section
          data-enter
          className="ath-card ath-card-pad col-span-12 lg:col-span-4"
        >
          <p className="ath-eyebrow">Portfolio</p>
          <h2 className="ath-serif" style={{ fontSize: 26, margin: "8px 0 4px" }}>
            Campaign status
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

      {/* ============ TASKS · FEED · CATEGORIES ============ */}
      <div className="ath-grid-12">
        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-5">
          <SectionHeader
            eyebrow="Attention"
            title="Priority tasks"
            description="Urgent administrative work, ordered by severity."
            actions={
              <span className="ath-tag coral">
                <Sparkles size={12} aria-hidden="true" />
                {priorityTasks.reduce((sum, task) => sum + task.count, 0)} open
              </span>
            }
          />
          <div style={{ display: "grid", gap: 10 }}>
            {priorityTasks.map((t) => (
              <TaskRow key={t.id} task={t} onOpen={(route) => navigate(route)} />
            ))}
          </div>
        </section>

        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-4">
          <SectionHeader
            eyebrow="Operations"
            title="Live activity"
            actions={<span className="ath-live">Streaming</span>}
          />
          <div className="ath-feed">
            {state.activity.slice(0, 7).map((item) => {
              const Icon =
                item.tone === "financial"
                  ? Flag
                  : item.tone === "aid"
                    ? ShieldCheck
                    : item.tone === "volunteer"
                      ? HeartHandshake
                      : item.tone === "alert"
                        ? AlertTriangle
                        : ClipboardList;
              const tint =
                item.tone === "financial"
                  ? "#5B4BDB"
                  : item.tone === "aid"
                    ? "#0e9f6e"
                    : item.tone === "volunteer"
                      ? "#8b7bff"
                      : item.tone === "alert"
                        ? "#FF6B4A"
                        : "#6b6790";
              return (
                <div key={item.id} className="ath-feed-item">
                  <span className="ath-feed-dot" style={{ color: tint }}>
                    <Icon size={14} aria-hidden="true" />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{item.title}</span>
                      <span
                        style={{ fontSize: 11.5, color: "var(--ath-mute)", flex: "none" }}
                      >
                        {ago(item.at)}
                      </span>
                    </div>
                    <p
                      style={{ fontSize: 12.5, color: "var(--ath-mute)", margin: "3px 0 0" }}
                    >
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section data-reveal className="ath-card ath-card-pad col-span-12 lg:col-span-3">
          <SectionHeader
            eyebrow="Needs"
            title="Aid requests"
            description="Requests by programme area."
          />
          <BarChart
            data={aidByCategory}
            height={236}
            ariaLabel="Aid requests by category"
            format={(v) => `${v} req.`}
          />
          <div
            className="flex flex-wrap items-center justify-between"
            style={{ gap: 10, marginTop: 14 }}
          >
            <span style={{ fontSize: 12.5, color: "var(--ath-mute)" }}>
              {openAid} awaiting a decision
            </span>
            <Link to="/admin/aid-requests" className="ath-btn ath-btn-ghost ath-btn-sm">
              Review <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
