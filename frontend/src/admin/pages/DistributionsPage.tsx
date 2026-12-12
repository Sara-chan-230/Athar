import { useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  CheckCheck,
  CircleAlert,
  ClipboardList,
  FileText,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal } from "../hooks/motion";
import type { Distribution, DistributionStatus } from "../types";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import {
  Counter,
  EmptyState,
  ProgressBar,
  SectionHeader,
  StatusPill,
  shortTime,
} from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* Local pipeline helpers (nothing shared is touched)                  */
/* ------------------------------------------------------------------ */

/**
 * Five visual stages of the delivery board. Each stage groups the underlying
 * distribution statuses it covers, so the strip always reflects the records
 * currently living in the store.
 */
const STAGES: {
  key: string;
  label: string;
  color: string;
  match: DistributionStatus[];
}[] = [
  {
    key: "preparing",
    label: "Preparing",
    color: "#2f6fd6",
    match: ["pending", "preparing", "assigned"],
  },
  {
    key: "in_transit",
    label: "In transit",
    color: "#5b4bdb",
    match: ["in_transit", "in_progress"],
  },
  { key: "delivered", label: "Delivered", color: "#8b7bff", match: ["delivered"] },
  { key: "verified", label: "Verified", color: "#0e9f6e", match: ["verified"] },
  { key: "issue", label: "Issue", color: "#ff6b4a", match: ["issue"] },
];

const NEXT_STEP: Record<
  DistributionStatus,
  { label: string; next: DistributionStatus } | null
> = {
  pending: { label: "Start preparing", next: "preparing" },
  preparing: { label: "Mark in transit", next: "in_transit" },
  assigned: { label: "Mark in transit", next: "in_transit" },
  in_transit: { label: "Mark delivered", next: "delivered" },
  in_progress: { label: "Mark delivered", next: "delivered" },
  delivered: { label: "Mark verified", next: "verified" },
  verified: null,
  issue: { label: "Resolve & resume", next: "in_transit" },
  cancelled: null,
};

const STEP_ICON: Record<DistributionStatus, typeof Truck> = {
  pending: Package,
  preparing: Truck,
  assigned: Truck,
  in_transit: Check,
  in_progress: Check,
  delivered: ShieldCheck,
  verified: CheckCheck,
  issue: RefreshCw,
  cancelled: X,
};

function progressTone(status: DistributionStatus): "majorelle" | "coral" | "success" {
  if (status === "issue") return "coral";
  if (status === "delivered" || status === "verified") return "success";
  return "majorelle";
}

/* ------------------------------------------------------------------ */
/* Distribution card                                                   */
/* ------------------------------------------------------------------ */

function DistCard({
  dist,
  onNext,
  onReport,
}: {
  dist: Distribution;
  onNext: (d: Distribution) => void;
  onReport: (d: Distribution) => void;
}) {
  const step = NEXT_STEP[dist.status];
  const StepIcon = STEP_ICON[dist.status];
  const reportable =
    dist.status !== "verified" && dist.status !== "issue" && dist.status !== "cancelled";
  const blocker = dist.reportedProblem ?? dist.note;

  return (
    <article
      className="ath-card ath-card-pad col-span-12 md:col-span-6 xl:col-span-4"
      style={
        dist.status === "issue" ? { borderLeft: "3px solid var(--ath-coral)" } : undefined
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: "var(--ath-mute)",
          }}
        >
          {dist.reference}
        </span>
        <StatusPill status={dist.status} />
      </div>

      <h3
        className="ath-serif"
        style={{ fontSize: 21, lineHeight: 1.2, margin: "10px 0 0" }}
      >
        {dist.title}
      </h3>

      <p
        className="flex flex-wrap items-center"
        style={{
          gap: "4px 14px",
          fontSize: 12.5,
          color: "var(--ath-mute)",
          margin: "7px 0 0",
        }}
      >
        <span className="flex items-center gap-1.5">
          <MapPin size={12} aria-hidden="true" />
          {dist.region}
        </span>
        <span className="flex items-center gap-1.5">
          <ClipboardList size={12} aria-hidden="true" />
          {dist.campaignTitle}
        </span>
      </p>

      <div style={{ display: "grid", gap: 7, marginTop: 14, fontSize: 13 }}>
        <span className="flex items-center gap-2">
          <Package size={14} color="var(--ath-mute)" aria-hidden="true" />
          {dist.items}
        </span>
        <span className="flex items-center gap-2">
          <FileText size={14} color="var(--ath-mute)" aria-hidden="true" />
          <span className="ath-tnum" style={{ fontWeight: 600 }}>
            {dist.quantity.toLocaleString("en-US")}
          </span>
          units
        </span>
        <span className="flex items-center gap-2">
          <Users size={14} color="var(--ath-mute)" aria-hidden="true" />
          <span className="ath-tnum" style={{ fontWeight: 600 }}>
            {dist.beneficiaries.toLocaleString("en-US")}
          </span>
          beneficiaries
        </span>
      </div>

      <div style={{ marginTop: 16 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
          <span className="ath-label">Progress</span>
          <span className="ath-tnum" style={{ fontSize: 12.5, fontWeight: 700 }}>
            {dist.progressPct}%
          </span>
        </div>
        <ProgressBar value={dist.progressPct} tone={progressTone(dist.status)} />
      </div>

      {dist.status === "issue" && blocker && (
        <div
          className="flex items-start gap-2"
          style={{
            marginTop: 14,
            padding: "10px 12px",
            borderRadius: 12,
            background: "var(--ath-coral-soft)",
            color: "#c2431f",
            fontSize: 12.5,
            lineHeight: 1.5,
          }}
        >
          <CircleAlert size={14} style={{ flex: "none", marginTop: 2 }} aria-hidden="true" />
          <span>{blocker}</span>
        </div>
      )}

      <div
        className="flex flex-wrap items-center justify-between gap-2"
        style={{
          marginTop: 14,
          paddingTop: 14,
          borderTop: "1px solid var(--ath-line)",
          fontSize: 12.5,
          color: "var(--ath-mute)",
        }}
      >
        <span>
          Coordinator ·{" "}
          <strong style={{ color: "var(--ath-ink)", fontWeight: 600 }}>
            {dist.coordinator}
          </strong>
        </span>
        <span className="flex items-center gap-1.5">
          <Calendar size={13} aria-hidden="true" />
          {shortTime(dist.plannedFor)}
        </span>
      </div>

      <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 16 }}>
        {step ? (
          <button
            type="button"
            className="ath-btn ath-btn-primary ath-btn-sm"
            onClick={() => onNext(dist)}
          >
            <StepIcon size={14} aria-hidden="true" />
            {step.label}
          </button>
        ) : (
          <span className="ath-tag neutral">
            <StepIcon size={12} aria-hidden="true" />
            {dist.status === "verified" ? "Completed" : "Cancelled"}
          </span>
        )}

        {reportable && (
          <button
            type="button"
            className="ath-btn ath-btn-ghost ath-btn-sm"
            onClick={() => onReport(dist)}
          >
            <CircleAlert size={14} aria-hidden="true" />
            Report issue
          </button>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function DistributionsPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  useSectionReveal(rootRef, { stagger: 0.06 });

  const activeStage = STAGES.find((s) => s.key === stage) ?? null;

  const visible = useMemo(
    () =>
      activeStage
        ? state.distributions.filter((d) => activeStage.match.includes(d.status))
        : state.distributions,
    [state.distributions, activeStage],
  );

  const completed = state.distributions.filter(
    (d) => d.status === "delivered" || d.status === "verified",
  ).length;
  const reached = state.distributions
    .filter((d) => d.status === "delivered" || d.status === "verified")
    .reduce((s, d) => s + d.beneficiaries, 0);
  const totalUnits = state.distributions.reduce((s, d) => s + d.quantity, 0);

  const reportIssue = (d: Distribution) =>
    setConfirm({
      title: "Report a distribution issue?",
      message: `${d.reference} — ${d.title} will be flagged as blocked and its progress paused until the problem is resolved.`,
      confirmLabel: "Report issue",
      tone: "danger",
      icon: "alert",
      reasonLabel: "What went wrong?",
      reasonRequired: true,
      reasonPlaceholder: "Checkpoint delay, shortage, cold-chain failure…",
      reasonHint: "The note is recorded on the delivery record.",
      onConfirm: (note) => {
        actions.setDistributionStatus(d.id, "issue", note);
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });

  const advance = (d: Distribution) => {
    const step = NEXT_STEP[d.status];
    if (step) actions.setDistributionStatus(d.id, step.next);
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Delivery pipeline"
        title="Distributions"
        description="Track every parcel from dispatch to verified handover — advance a stage, or flag a blocker the moment it appears."
        actions={
          <span className="ath-tag">
            <Truck size={12} aria-hidden="true" />
            {state.distributions.length} movements
          </span>
        }
      />

      {/* ============ REACHED BENEFICIARIES ============ */}
      <div
        data-enter
        className="flex flex-wrap items-baseline"
        style={{
          gap: "6px 28px",
          marginBottom: 20,
          fontSize: 13,
          color: "var(--ath-mute)",
        }}
      >
        <span>
          <strong
            className="ath-serif ath-tnum"
            style={{ fontSize: 26, color: "var(--ath-ink)", marginRight: 7 }}
          >
            {reached.toLocaleString("en-US")}
          </strong>
          beneficiaries reached
        </span>
        <span>
          <strong className="ath-tnum" style={{ color: "var(--ath-ink)" }}>
            {totalUnits.toLocaleString("en-US")}
          </strong>{" "}
          units in the pipeline
        </span>
        <span>
          {completed} of {state.distributions.length} deliveries completed
        </span>
      </div>

      {/* ============ STAGE SUMMARY ============ */}
      <div
        data-enter
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(154px, 1fr))",
          gap: 12,
          marginBottom: 24,
        }}
      >
        {STAGES.map((s) => {
          const active = stage === s.key;
          const count = state.distributions.filter((d) =>
            s.match.includes(d.status),
          ).length;
          const base = {
            padding: "16px 18px",
            textAlign: "left" as const,
            cursor: "pointer",
            background: "#fff",
          };
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => setStage(active ? null : s.key)}
              className="ath-card"
              style={
                active
                  ? {
                      ...base,
                      borderColor: "var(--ath-majorelle)",
                      background: "rgba(91, 75, 219, 0.07)",
                      boxShadow: "0 0 0 3px rgba(91, 75, 219, 0.14)",
                    }
                  : base
              }
            >
              <span
                className="flex items-center gap-2"
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: active ? "var(--ath-majorelle)" : "var(--ath-mute)",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 99,
                    background: s.color,
                    flex: "none",
                  }}
                  aria-hidden="true"
                />
                {s.label}
              </span>
              <span
                className="ath-serif ath-tnum"
                style={{ display: "block", fontSize: 34, lineHeight: 1, marginTop: 10 }}
              >
                <Counter value={count} duration={1.1} />
              </span>
            </button>
          );
        })}
      </div>

      {/* ============ GRID ============ */}
      <div className="ath-grid-12" data-reveal>
        {visible.map((d) => (
          <DistCard key={d.id} dist={d} onNext={advance} onReport={reportIssue} />
        ))}

        {visible.length === 0 && (
          <div className="ath-card ath-card-pad col-span-12">
            <EmptyState
              icon={<Package size={22} aria-hidden="true" />}
              title="No deliveries in this stage"
              description="Nothing is sitting in this stage right now. Pick another stage to inspect the rest of the pipeline."
            />
          </div>
        )}
      </div>

      <ConfirmDialog request={confirm} />
    </div>
  );
}
