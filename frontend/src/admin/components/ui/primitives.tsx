import type { ReactNode } from "react";
import { useCountUp } from "../../hooks/motion";
import type { CampaignStatus } from "../../types";

/* ------------------------------------------------------------------ */
/* Status pill                                                          */
/* ------------------------------------------------------------------ */

const STATUS_CLASS: Record<string, string> = {
  draft: "draft",
  active: "active",
  closed: "closed",
  cancelled: "cancelled",
  archived: "archived",
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
  in_review: "in_review",
  need_info: "need_info",
  preparing: "preparing",
  in_transit: "in_transit",
  delivered: "delivered",
  verified: "verified",
  issue: "issue",
  published: "published",
  hidden: "hidden",
  suspended: "suspended",
  completed: "approved",
  refunded: "rejected",
  demo: "in_review",
};

export function StatusPill({
  status,
  label,
  className = "",
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const tone = STATUS_CLASS[status] ?? "ghost";
  const text =
    label ??
    status
      .replace(/_/g, " ")
      .replace(/\b\w/g, (m) => m.toUpperCase());
  return <span className={`ath-pill ${tone} ${className}`}>{text}</span>;
}

export function CampaignStatusPill({ status }: { status: CampaignStatus }) {
  const labels: Record<CampaignStatus, string> = {
    draft: "Draft",
    active: "Active",
    closed: "Closed",
    cancelled: "Cancelled",
    archived: "Archived",
  };
  return <StatusPill status={status} label={labels[status]} />;
}

/* ------------------------------------------------------------------ */
/* Section header                                                       */
/* ------------------------------------------------------------------ */

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  dark = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  dark?: boolean;
}) {
  return (
    <div
      data-enter
      className="ath-section-header flex flex-wrap items-end justify-between gap-4"
      style={{ marginBottom: 20 }}
    >
      <div style={{ minWidth: 0 }}>
        {eyebrow && (
          <p className="ath-eyebrow" style={{ marginBottom: 8 }}>
            {eyebrow}
          </p>
        )}
        <h2
          className="ath-serif"
          style={{
            fontSize: "clamp(24px, 1.9vw, 28px)",
            lineHeight: 1.12,
            color: dark ? "#f4f3ff" : "var(--ath-ink)",
            margin: 0,
          }}
        >
          {title}
        </h2>
        {description && (
          <p
            style={{
              marginTop: 8,
              fontSize: 13,
              lineHeight: 1.55,
              maxWidth: 620,
              color: dark ? "rgba(244,243,255,.62)" : "var(--ath-mute)",
            }}
          >
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center" style={{ gap: 10 }}>
          {actions}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress bar                                                         */
/* ------------------------------------------------------------------ */

export function ProgressBar({
  value,
  tone = "majorelle",
  height = 8,
  animated = true,
}: {
  value: number;
  tone?: "majorelle" | "coral" | "success";
  height?: number;
  animated?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`ath-progress ${tone === "majorelle" ? "" : tone}`}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span
        style={{
          width: `${pct}%`,
          transition: animated ? "width 1.1s cubic-bezier(.2,.8,.25,1)" : "none",
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Animated counter                                                     */
/* ------------------------------------------------------------------ */

export function Counter({
  value,
  decimals = 0,
  duration = 1.5,
  className = "",
}: {
  value: number;
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const display = useCountUp(value, { duration, decimals });
  return <span className={`ath-tnum ${className}`}>{display}</span>;
}

/* ------------------------------------------------------------------ */
/* Empty state                                                          */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="ath-empty">
      <div
        style={{
          width: 54,
          height: 54,
          borderRadius: 18,
          display: "grid",
          placeItems: "center",
          background: "var(--ath-majorelle-soft)",
          color: "var(--ath-majorelle)",
        }}
      >
        {icon}
      </div>
      <h3 className="ath-serif" style={{ fontSize: 22, color: "var(--ath-ink)", margin: "6px 0 0" }}>
        {title}
      </h3>
      <p style={{ fontSize: 13.5, maxWidth: 420, margin: 0, lineHeight: 1.6 }}>{description}</p>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Money formatting                                                     */
/* ------------------------------------------------------------------ */

export function money(amount: number, currency = "MAD"): string {
  return `${amount.toLocaleString("en-US")} ${currency}`;
}

export function shortTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function fullTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
