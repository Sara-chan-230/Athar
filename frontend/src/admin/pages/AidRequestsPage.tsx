import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  FileText,
  Info,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal } from "../hooks/motion";
import type { AidRequest, AidStatus, AidUrgency } from "../types";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import {
  Counter,
  EmptyState,
  SectionHeader,
  StatusPill,
  fullTime,
  money,
  shortTime,
} from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* Local helpers                                                       */
/* ------------------------------------------------------------------ */

type ListFilter = "all" | AidStatus;

const FILTERS: { key: ListFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "in_review", label: "In review" },
  { key: "need_info", label: "Need info" },
  { key: "approved", label: "Approved" },
  { key: "fulfilled", label: "Fulfilled" },
  { key: "rejected", label: "Rejected" },
];

type AidAction = "approve" | "reject" | "info" | "review";

function UrgencyTag({ urgency }: { urgency: AidUrgency }) {
  if (urgency === "critical") {
    return (
      <span className="ath-tag coral">
        <ShieldAlert size={11} aria-hidden="true" />
        Critical
      </span>
    );
  }
  if (urgency === "high") {
    return (
      <span
        className="ath-tag"
        style={{ background: "var(--ath-warning-soft)", color: "var(--ath-warning)" }}
      >
        <AlertTriangle size={11} aria-hidden="true" />
        High
      </span>
    );
  }
  return <span className="ath-tag neutral">Standard</span>;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AidRequestsPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<ListFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    state.aidRequests[0]?.id ?? null,
  );
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  useSectionReveal(rootRef, { stagger: 0.07 });

  const counts = useMemo(() => {
    const c: Record<ListFilter, number> = {
      all: state.aidRequests.length,
      pending: 0,
      in_review: 0,
      need_info: 0,
      approved: 0,
      fulfilled: 0,
      rejected: 0,
    };
    state.aidRequests.forEach((a) => {
      c[a.status] += 1;
    });
    return c;
  }, [state.aidRequests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.aidRequests.filter((a) => {
      if (filter !== "all" && a.status !== filter) return false;
      if (!q) return true;
      return [a.reference, a.beneficiary, a.city, a.category].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [state.aidRequests, filter, search]);

  const selected = state.aidRequests.find((a) => a.id === selectedId) ?? null;

  const monthPrefix = new Date().toISOString().slice(0, 7);
  const monthLabel = new Date().toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const pendingCount = counts.pending;
  const inReviewCount = counts.in_review;
  const approvedThisMonth = state.aidRequests.filter(
    (a) => a.status === "approved" && a.submittedAt.startsWith(monthPrefix),
  ).length;
  const totalRequested = state.aidRequests.reduce((s, a) => s + a.amount, 0);

  const buildRequest = (kind: AidAction, r: AidRequest): ConfirmRequest => {
    const done =
      (status: AidStatus) =>
      (note: string) => {
        actions.setAidStatus(r.id, status, note);
        setConfirm(null);
      };
    const cancel = () => setConfirm(null);

    switch (kind) {
      case "approve":
        return {
          title: "Approve this aid request?",
          message: `${r.reference} for ${r.beneficiary} — ${money(
            r.amount,
          )} will be approved for disbursement in ${r.city}.`,
          confirmLabel: "Approve request",
          tone: "primary",
          onConfirm: done("approved"),
          onCancel: cancel,
        };
      case "reject":
        return {
          title: "Reject this aid request?",
          message: `Rejecting ${r.reference} closes the file for ${r.beneficiary}. The beneficiary is notified of the decision.`,
          confirmLabel: "Reject request",
          tone: "danger",
          reasonLabel: "Administrative note",
          reasonRequired: false,
          reasonPlaceholder: "Optional note recorded with the decision…",
          onConfirm: done("rejected"),
          onCancel: cancel,
        };
      case "info":
        return {
          title: "Request more information?",
          message: `${r.reference} moves to “Need info” until ${r.beneficiary} completes the file.`,
          confirmLabel: "Send request",
          tone: "neutral",
          reasonLabel: "Administrative note",
          reasonRequired: false,
          reasonPlaceholder: "Which document or detail is missing?",
          onConfirm: done("need_info"),
          onCancel: cancel,
        };
      case "review":
        return {
          title: "Move to review?",
          message: `${r.reference} will be placed back in the review queue for ${r.beneficiary}.`,
          confirmLabel: "Move to review",
          tone: "primary",
          onConfirm: done("in_review"),
          onCancel: cancel,
        };
    }
  };

  const info: { label: string; value: string }[] = selected
    ? [
        { label: "Household size", value: `${selected.household} people` },
        { label: "City", value: selected.city },
        { label: "Category", value: selected.category },
        { label: "Amount requested", value: money(selected.amount) },
        { label: "Submitted", value: fullTime(selected.submittedAt) },
        { label: "Assigned to", value: selected.assignedTo ?? "Unassigned" },
      ]
    : [];

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Beneficiary review"
        title="Aid requests"
        description="A careful review desk: read the household file, verify the documents, then approve, reject or ask for more information."
        actions={
          <span className="ath-tag coral">
            <ShieldAlert size={12} aria-hidden="true" />
            {pendingCount} awaiting first review
          </span>
        }
      />

      {/* ================= KPIs ================= */}
      <section
        data-enter
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(232px, 1fr))",
          gap: 18,
          marginBottom: 26,
        }}
      >
        <div className="ath-kpi">
          <p className="ath-kpi-label">Pending first review</p>
          <div className="ath-kpi-value">
            <Counter value={pendingCount} />
          </div>
          <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 10 }}>
            awaiting a first decision
          </p>
        </div>

        <div className="ath-kpi">
          <p className="ath-kpi-label">In review</p>
          <div className="ath-kpi-value">
            <Counter value={inReviewCount} />
          </div>
          <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 10 }}>
            with a case officer right now
          </p>
        </div>

        <div className="ath-kpi">
          <p className="ath-kpi-label">Approved this month</p>
          <div className="ath-kpi-value">
            <Counter value={approvedThisMonth} />
          </div>
          <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 10 }}>
            decisions issued in {monthLabel}
          </p>
        </div>

        <div className="ath-kpi tone-coral">
          <p className="ath-kpi-label">Total requested</p>
          <div className="ath-kpi-value">
            <Counter value={totalRequested} />
            <span className="ath-kpi-unit">MAD</span>
          </div>
          <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 10 }}>
            {money(totalRequested)} across {state.aidRequests.length} households
          </p>
        </div>
      </section>

      {/* ================= MASTER · DETAIL ================= */}
      <div className="ath-grid-12" style={{ alignItems: "start" }}>
        {/* -------- left: queue -------- */}
        <section
          data-reveal
          className="ath-card ath-card-pad col-span-12 lg:col-span-5"
        >
          <div
            className="flex flex-wrap items-end justify-between gap-3"
            style={{ marginBottom: 14 }}
          >
            <div>
              <p className="ath-eyebrow">Review queue</p>
              <h3 className="ath-serif" style={{ fontSize: 22, margin: "6px 0 0" }}>
                {filtered.length} request{filtered.length === 1 ? "" : "s"}
              </h3>
            </div>
            <span className="ath-tag neutral">
              <Search size={12} aria-hidden="true" />
              {search.trim() ? "filtered" : "live"}
            </span>
          </div>

          <div
            className="ath-tabs"
            role="tablist"
            aria-label="Aid request status"
            style={{ flexWrap: "wrap" }}
          >
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`ath-tab${filter === f.key ? " is-active" : ""}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
                <span className="ath-tab-count">{counts[f.key]}</span>
              </button>
            ))}
          </div>

          <div className="ath-search" style={{ maxWidth: "none", marginTop: 12 }}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="ath-input"
              placeholder="Search reference, beneficiary, city…"
              aria-label="Search aid requests"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <div style={{ marginTop: 8 }}>
              <EmptyState
                icon={<Search size={22} aria-hidden="true" />}
                title="No requests found"
                description="Nothing matches this filter. Clear the search or pick another status to see the queue again."
              />
            </div>
          ) : (
            <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
              {filtered.map((r) => {
                const isActive = r.id === selectedId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`ath-task ${r.urgency}`}
                    aria-pressed={isActive}
                    onClick={() => setSelectedId(r.id)}
                    style={
                      isActive
                        ? {
                            borderColor: "var(--ath-majorelle)",
                            background: "rgba(91, 75, 219, 0.07)",
                            boxShadow: "0 0 0 3px rgba(91, 75, 219, 0.14)",
                          }
                        : undefined
                    }
                  >
                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "grid",
                        gap: 6,
                        textAlign: "left",
                      }}
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            color: "var(--ath-mute)",
                          }}
                        >
                          {r.reference}
                        </span>
                        <StatusPill status={r.status} />
                      </span>

                      <span style={{ fontSize: 14.5, fontWeight: 600 }}>
                        {r.beneficiary}
                      </span>

                      <span
                        className="flex flex-wrap items-center"
                        style={{ gap: 10, fontSize: 12, color: "var(--ath-mute)" }}
                      >
                        <span className="flex items-center gap-1">
                          <MapPin size={12} aria-hidden="true" />
                          {r.city}
                        </span>
                        <span className="ath-tag">{r.category}</span>
                        <UrgencyTag urgency={r.urgency} />
                      </span>

                      <span
                        className="flex flex-wrap items-center justify-between gap-2"
                        style={{ fontSize: 12.5 }}
                      >
                        <span className="ath-tnum" style={{ fontWeight: 700 }}>
                          {money(r.amount)}
                        </span>
                        <span style={{ color: "var(--ath-mute)" }}>
                          Submitted {shortTime(r.submittedAt)}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* -------- right: detail -------- */}
        <div
          data-reveal
          className="col-span-12 lg:col-span-7"
          style={{ position: "sticky", top: 92, alignSelf: "start" }}
        >
          {selected ? (
            <div className="ath-card ath-card-pad">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div style={{ minWidth: 0 }}>
                  <p className="ath-eyebrow">{selected.reference}</p>
                  <h3
                    className="ath-serif"
                    style={{ fontSize: "clamp(24px, 2.2vw, 30px)", margin: "6px 0 0" }}
                  >
                    {selected.beneficiary}
                  </h3>
                  <p
                    style={{
                      fontSize: 13,
                      color: "var(--ath-mute)",
                      marginTop: 5,
                      lineHeight: 1.5,
                    }}
                  >
                    {selected.title}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={selected.status} />
                  <UrgencyTag urgency={selected.urgency} />
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(158px, 1fr))",
                  gap: 14,
                  marginTop: 20,
                  paddingTop: 18,
                  borderTop: "1px solid var(--ath-line)",
                }}
              >
                {info.map((cell) => (
                  <div key={cell.label}>
                    <p className="ath-label">{cell.label}</p>
                    <p
                      className="ath-tnum"
                      style={{ fontSize: 13.5, fontWeight: 600, marginTop: 5 }}
                    >
                      {cell.value}
                    </p>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 20 }}>
                <p className="ath-eyebrow">Situation</p>
                <p
                  style={{
                    fontSize: 14,
                    lineHeight: 1.7,
                    color: "var(--ath-ink-2)",
                    margin: "8px 0 0",
                  }}
                >
                  {selected.situation}
                </p>

                {selected.whyNeeded && (
                  <>
                    <p className="ath-eyebrow" style={{ marginTop: 14 }}>
                      Why it is needed
                    </p>
                    <p
                      style={{
                        fontSize: 14,
                        lineHeight: 1.7,
                        color: "var(--ath-ink-2)",
                        margin: "8px 0 0",
                      }}
                    >
                      {selected.whyNeeded}
                    </p>
                  </>
                )}

                <div
                  style={{
                    marginTop: 14,
                    padding: "12px 14px",
                    borderRadius: 14,
                    background: "var(--ath-majorelle-soft)",
                    color: "var(--ath-majorelle)",
                    fontSize: 13.5,
                    lineHeight: 1.6,
                    fontWeight: 600,
                  }}
                >
                  {selected.summary}
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <p className="ath-eyebrow">Documents</p>
                <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                  {selected.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center gap-3"
                      style={{
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: "1px solid var(--ath-line)",
                        background: "var(--ath-surface-2)",
                      }}
                    >
                      <FileText size={15} color="var(--ath-mute)" aria-hidden="true" />
                      <span style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
                        {doc.name}
                        <span style={{ color: "var(--ath-mute)", marginLeft: 8 }}>
                          {doc.size}
                        </span>
                      </span>
                      {doc.verified ? (
                        <span
                          className="flex items-center gap-1.5"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: "var(--ath-success)",
                          }}
                        >
                          <CheckCheck size={14} aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span
                          className="flex items-center gap-1.5"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: "var(--ath-warning)",
                          }}
                        >
                          <AlertTriangle size={14} aria-hidden="true" />
                          Pending
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="flex flex-wrap items-center"
                style={{
                  gap: 10,
                  marginTop: 22,
                  paddingTop: 18,
                  borderTop: "1px solid var(--ath-line)",
                }}
              >
                <button
                  type="button"
                  className="ath-btn ath-btn-primary"
                  onClick={() => setConfirm(buildRequest("approve", selected))}
                >
                  <Check size={15} aria-hidden="true" />
                  Approve
                </button>
                <button
                  type="button"
                  className="ath-btn ath-btn-danger"
                  onClick={() => setConfirm(buildRequest("reject", selected))}
                >
                  <X size={15} aria-hidden="true" />
                  Reject
                </button>
                <button
                  type="button"
                  className="ath-btn ath-btn-ghost"
                  onClick={() => setConfirm(buildRequest("info", selected))}
                >
                  <Info size={15} aria-hidden="true" />
                  Request more info
                </button>
                <button
                  type="button"
                  className="ath-btn ath-btn-quiet"
                  onClick={() => setConfirm(buildRequest("review", selected))}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Move to review
                </button>
              </div>
            </div>
          ) : (
            <div className="ath-card ath-card-pad">
              <EmptyState
                icon={<ShieldCheck size={22} aria-hidden="true" />}
                title="No request selected"
                description="Pick a request from the queue to read the household file, check the documents and take a decision."
              />
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog request={confirm} />
    </div>
  );
}
