import { useMemo, useRef, useState } from "react";
import {
  Archive,
  Ban,
  Check,
  Flag,
  Lock,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal, useTilt } from "../hooks/motion";
import {
  actionCopy,
  availableActions,
  evaluateDelete,
  isHistorical,
  requiresReason,
  type DeleteDecision,
} from "../services/campaignIntegrity";
import type { AdminCampaign, CampaignAction } from "../types";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import Drawer from "../components/ui/Drawer";
import {
  CampaignStatusPill,
  EmptyState,
  ProgressBar,
  SectionHeader,
  StatusPill,
  fullTime,
  money,
  shortTime,
} from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

type TabKey = "all" | "active" | "drafts" | "historical" | "protected";

const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "drafts", label: "Drafts" },
  { key: "historical", label: "Historical" },
  { key: "protected", label: "Protected" },
];

const ACTION_ICONS: Record<CampaignAction, typeof Send> = {
  publish: Send,
  close: Ban,
  cancel: X,
  archive: Archive,
  restore: RotateCcw,
  delete: Trash2,
};

const ACTION_TITLES: Record<CampaignAction, string> = {
  publish: "Publish campaign",
  close: "Close campaign",
  cancel: "Cancel campaign",
  archive: "Archive campaign",
  restore: "Restore campaign",
  delete: "Delete permanently",
};

function kindTag(c: AdminCampaign) {
  return c.kind === "financial" ? (
    <span className="ath-tag coral">Financial</span>
  ) : (
    <span className="ath-tag">Volunteering</span>
  );
}

/* ------------------------------------------------------------------ */
/* Campaign card                                                       */
/* ------------------------------------------------------------------ */

function CampaignCard({
  campaign,
  decision,
  onOpen,
  onAction,
}: {
  campaign: AdminCampaign;
  decision: DeleteDecision;
  onOpen: () => void;
  onAction: (action: CampaignAction) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  useTilt(cardRef, { max: 4.5, scale: 1.008 });

  const actions = availableActions(campaign);
  const pct =
    campaign.kind === "financial" && campaign.goalAmount > 0
      ? Math.min(100, Math.round((campaign.raisedAmount / campaign.goalAmount) * 100))
      : 0;

  return (
    <article
      ref={cardRef}
      data-enter
      className="ath-card"
      style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}
    >
      {/* cover */}
      <div
        style={{
          position: "relative",
          aspectRatio: "16 / 9",
          background:
            "linear-gradient(135deg, rgba(91,75,219,.16), rgba(255,107,74,.14)), #f2f1f8",
          overflow: "hidden",
        }}
      >
        {campaign.coverImage && (
          <img
            src={campaign.coverImage}
            alt={campaign.coverAlt ?? campaign.title}
            loading="lazy"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              filter: campaign.status === "archived" ? "grayscale(.55)" : undefined,
            }}
          />
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(18,16,43,.42) 0%, rgba(18,16,43,0) 42%, rgba(18,16,43,.35) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            right: 12,
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <CampaignStatusPill status={campaign.status} />
          {kindTag(campaign)}
        </div>
      </div>

      {/* body */}
      <div style={{ padding: 20, display: "flex", flexDirection: "column", flex: 1 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--ath-mute)",
            display: "flex",
            gap: 10,
          }}
        >
          <span style={{ color: "var(--ath-majorelle)" }}>{campaign.category}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <MapPin size={11} color="var(--ath-coral)" aria-hidden="true" />
            {campaign.city}
          </span>
        </div>

        <h3
          className="ath-serif"
          style={{ fontSize: 21, lineHeight: 1.2, margin: "9px 0 0" }}
        >
          {campaign.title}
        </h3>

        <p
          style={{
            fontSize: 13,
            lineHeight: 1.6,
            color: "var(--ath-mute)",
            margin: "8px 0 0",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {campaign.description}
        </p>

        {/* progress / participation */}
        <div style={{ marginTop: 16 }}>
          {campaign.kind === "financial" ? (
            <>
              <div
                className="flex items-baseline justify-between"
                style={{ fontSize: 12.5, marginBottom: 7 }}
              >
                <span className="ath-tnum" style={{ fontWeight: 600 }}>
                  {money(campaign.raisedAmount)}
                </span>
                <span style={{ color: "var(--ath-mute)" }}>
                  of {money(campaign.goalAmount)} · {pct}%
                </span>
              </div>
              <ProgressBar value={pct} tone="coral" />
              <div
                style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: "var(--ath-mute)",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>
                  {campaign.donationCount} donation
                  {campaign.donationCount === 1 ? "" : "s"} recorded
                </span>
                <span>Receipts preserved</span>
              </div>
            </>
          ) : (
            <>
              <div
                className="flex items-baseline justify-between"
                style={{ fontSize: 12.5, marginBottom: 7 }}
              >
                <span
                  style={{ fontWeight: 600, display: "inline-flex", gap: 6, alignItems: "center" }}
                >
                  <Users size={13} color="var(--ath-majorelle)" aria-hidden="true" />
                  {campaign.participantCount} participants
                </span>
                <span style={{ color: "var(--ath-mute)" }}>
                  {campaign.completedSessionCount}/{campaign.sessionCount} sessions
                </span>
              </div>
              <ProgressBar
                value={
                  campaign.sessionCount > 0
                    ? (campaign.completedSessionCount / campaign.sessionCount) * 100
                    : 0
                }
              />
              <div style={{ marginTop: 8, fontSize: 12, color: "var(--ath-mute)" }}>
                Attendance history preserved
              </div>
            </>
          )}
        </div>

        {/* integrity notice */}
        {!decision.allowed && (
          <div className="ath-protect" style={{ marginTop: 14 }}>
            <Lock size={13} aria-hidden="true" />
            <span>
              {decision.reason === "donations"
                ? "This campaign has received donations and cannot be deleted."
                : "This campaign has participants or completed sessions and cannot be deleted."}
            </span>
          </div>
        )}

        {/* actions */}
        <div
          style={{
            marginTop: "auto",
            paddingTop: 16,
            display: "flex",
            alignItems: "center",
            gap: 7,
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            className="ath-btn ath-btn-ghost ath-btn-sm"
            onClick={onOpen}
            style={{ flex: 1, minWidth: 108 }}
          >
            <Pencil size={13} aria-hidden="true" />
            Details
          </button>

          {actions
            .filter((a) => a !== "delete")
            .map((a) => {
              const Icon = ACTION_ICONS[a];
              return (
                <button
                  key={a}
                  type="button"
                  className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
                  title={ACTION_TITLES[a]}
                  aria-label={`${ACTION_TITLES[a]} — ${campaign.title}`}
                  onClick={() => onAction(a)}
                >
                  <Icon size={14} aria-hidden="true" />
                </button>
              );
            })}

          {decision.allowed ? (
            <button
              type="button"
              className="ath-btn ath-btn-danger ath-btn-sm ath-btn-icon"
              title="Delete permanently"
              aria-label={`Delete permanently — ${campaign.title}`}
              onClick={() => onAction("delete")}
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="ath-btn ath-btn-ghost ath-btn-sm ath-btn-icon"
              disabled
              title={decision.message}
              aria-label={`Delete unavailable — ${decision.message}`}
            >
              <Lock size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* New campaign dialog                                                 */
/* ------------------------------------------------------------------ */

function CreateDialog({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: {
    title: string;
    kind: "financial" | "volunteer";
    city: string;
    category: string;
    goalAmount: number;
    description: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"financial" | "volunteer">("financial");
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("Community");
  const [goal, setGoal] = useState("");
  const [description, setDescription] = useState("");

  if (!open) return null;

  const submit = () => {
    onCreate({
      title,
      kind,
      city: city || "Morocco",
      category,
      goalAmount: Number(goal) || 0,
      description,
    });
    setTitle("");
    setCity("");
    setGoal("");
    setDescription("");
  };

  return (
    <div
      className="ath-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ath-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ath-create-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="ath-eyebrow">New record</p>
            <h2 id="ath-create-title" className="ath-dialog-title" style={{ marginTop: 8 }}>
              Create a campaign draft
            </h2>
          </div>
          <button
            type="button"
            className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <p className="ath-dialog-body">
          Drafts start with zero donations — they stay deletable until helpers start giving.
          After the first donation, permanent deletion is forbidden forever.
        </p>

        <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
          <div className="ath-field">
            <label className="ath-label" htmlFor="c-title">
              Title *
            </label>
            <input
              id="c-title"
              className="ath-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Winter kits for eastern families"
            />
          </div>

          <div className="ath-field">
            <span className="ath-label">Type</span>
            <div className="ath-tabs" style={{ alignSelf: "flex-start" }}>
              <button
                type="button"
                className={`ath-tab${kind === "financial" ? " is-active" : ""}`}
                onClick={() => setKind("financial")}
              >
                Financial
              </button>
              <button
                type="button"
                className={`ath-tab${kind === "volunteer" ? " is-active" : ""}`}
                onClick={() => setKind("volunteer")}
              >
                Volunteering
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="ath-field">
              <label className="ath-label" htmlFor="c-city">
                City
              </label>
              <input
                id="c-city"
                className="ath-input"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Oujda"
              />
            </div>
            <div className="ath-field">
              <label className="ath-label" htmlFor="c-cat">
                Category
              </label>
              <select
                id="c-cat"
                className="ath-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {["Community", "Education", "Healthcare", "Emergency Relief", "Living Water", "Environment"].map(
                  (c) => (
                    <option key={c}>{c}</option>
                  ),
                )}
              </select>
            </div>
          </div>

          {kind === "financial" && (
            <div className="ath-field">
              <label className="ath-label" htmlFor="c-goal">
                Goal (MAD)
              </label>
              <input
                id="c-goal"
                className="ath-input"
                inputMode="numeric"
                value={goal}
                onChange={(e) => setGoal(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="25000"
              />
            </div>
          )}

          <div className="ath-field">
            <label className="ath-label" htmlFor="c-desc">
              Description
            </label>
            <textarea
              id="c-desc"
              className="ath-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will this campaign deliver, and to whom?"
            />
          </div>
        </div>

        <div className="ath-dialog-actions">
          <button type="button" className="ath-btn ath-btn-quiet" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ath-btn ath-btn-primary"
            onClick={submit}
            disabled={!title.trim()}
          >
            <Plus size={15} aria-hidden="true" />
            Create draft
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Detail drawer content                                               */
/* ------------------------------------------------------------------ */

function CampaignDetail({
  campaign,
  donations,
  decision,
  onAction,
}: {
  campaign: AdminCampaign;
  donations: ReturnType<typeof useAdmin>["state"]["donations"];
  decision: DeleteDecision;
  onAction: (action: CampaignAction) => void;
}) {
  const ledger = donations.filter((d) => d.campaignId === campaign.id);
  const actions = availableActions(campaign);
  const pct =
    campaign.kind === "financial" && campaign.goalAmount > 0
      ? Math.min(100, Math.round((campaign.raisedAmount / campaign.goalAmount) * 100))
      : 0;

  return (
    <div>
      <p className="ath-eyebrow">Campaign record</p>
      <h2 className="ath-serif" style={{ fontSize: 30, lineHeight: 1.1, margin: "10px 0 0" }}>
        {campaign.title}
      </h2>

      <div className="flex flex-wrap items-center" style={{ gap: 8, marginTop: 12 }}>
        <CampaignStatusPill status={campaign.status} />
        {kindTag(campaign)}
        <span className="ath-tag neutral">
          {campaign.city} · {campaign.category}
        </span>
      </div>

      <p style={{ fontSize: 14, lineHeight: 1.65, color: "var(--ath-mute)", marginTop: 14 }}>
        {campaign.description}
      </p>

      {/* integrity decision */}
      {decision.allowed ? (
        <div className="ath-protect neutral" style={{ marginTop: 16 }}>
          <Check size={14} aria-hidden="true" />
          <span>
            No donations or participation records attached — permanent deletion is permitted
            with confirmation.
          </span>
        </div>
      ) : (
        <div className="ath-protect" style={{ marginTop: 16 }}>
          <Lock size={14} aria-hidden="true" />
          <span>{decision.message}</span>
        </div>
      )}

      {/* financial / participation summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 12,
          marginTop: 18,
        }}
      >
        {(campaign.kind === "financial"
          ? [
              { k: "Collected", v: money(campaign.raisedAmount) },
              { k: "Goal", v: money(campaign.goalAmount) },
              { k: "Donations", v: String(campaign.donationCount) },
              { k: "Progress", v: `${pct}%` },
            ]
          : [
              { k: "Participants", v: String(campaign.participantCount) },
              { k: "Sessions", v: `${campaign.completedSessionCount}/${campaign.sessionCount}` },
              { k: "Status", v: campaign.status },
              { k: "Created", v: shortTime(campaign.createdAt) },
            ]
        ).map((s) => (
          <div
            key={s.k}
            style={{
              background: "#fff",
              border: "1px solid var(--ath-line)",
              borderRadius: 16,
              padding: "13px 15px",
            }}
          >
            <div className="ath-kpi-label">{s.k}</div>
            <div className="ath-serif ath-tnum" style={{ fontSize: 21, marginTop: 6 }}>
              {s.v}
            </div>
          </div>
        ))}
      </div>

      {campaign.kind === "financial" && (
        <div style={{ marginTop: 16 }}>
          <ProgressBar value={pct} tone="coral" />
        </div>
      )}

      {/* administrative explanation for ended campaigns */}
      {(campaign.cancelReason || campaign.closeNote || campaign.archiveNote) && (
        <div
          style={{
            marginTop: 18,
            padding: "15px 17px",
            borderRadius: 16,
            background: "var(--ath-majorelle-soft)",
            border: "1px solid rgba(91,75,219,.22)",
          }}
        >
          <div className="ath-label" style={{ color: "var(--ath-majorelle)" }}>
            Administrative explanation
          </div>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: "8px 0 0", color: "var(--ath-ink-2)" }}>
            {campaign.cancelReason ?? campaign.closeNote ?? campaign.archiveNote}
          </p>
          {campaign.endedAt && (
            <p style={{ fontSize: 12, margin: "8px 0 0", color: "var(--ath-mute)" }}>
              Recorded {fullTime(campaign.endedAt)}
            </p>
          )}
        </div>
      )}

      {/* actions */}
      <div style={{ marginTop: 22 }}>
        <div className="ath-label" style={{ marginBottom: 10 }}>
          Available actions
        </div>
        <div className="flex flex-wrap" style={{ gap: 8 }}>
          {actions.map((a) => {
            const Icon = ACTION_ICONS[a];
            const destructive = a === "delete" || a === "cancel";
            return (
              <button
                key={a}
                type="button"
                className={`ath-btn ath-btn-sm ${
                  a === "delete"
                    ? "ath-btn-danger"
                    : destructive
                      ? "ath-btn-quiet"
                      : a === "publish"
                        ? "ath-btn-primary"
                        : "ath-btn-ghost"
                }`}
                onClick={() => onAction(a)}
              >
                <Icon size={14} aria-hidden="true" />
                {ACTION_TITLES[a]}
              </button>
            );
          })}
          {actions.length === 0 && (
            <span style={{ fontSize: 13, color: "var(--ath-mute)" }}>
              No further actions are available for this record.
            </span>
          )}
        </div>
      </div>

      {/* donation history */}
      {campaign.kind === "financial" && (
        <div style={{ marginTop: 26 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
            <div className="ath-label">Donation history</div>
            <span style={{ fontSize: 12, color: "var(--ath-mute)" }}>
              {ledger.length} record{ledger.length === 1 ? "" : "s"}
            </span>
          </div>

          {ledger.length === 0 ? (
            <div
              style={{
                padding: "22px 18px",
                borderRadius: 16,
                background: "#fff",
                border: "1px dashed var(--ath-line-strong)",
                fontSize: 13,
                color: "var(--ath-mute)",
                textAlign: "center",
              }}
            >
              No donations received yet — this campaign can still be deleted.
            </div>
          ) : (
            <div
              className="ath-table-wrap"
              style={{ background: "#fff", border: "1px solid var(--ath-line)", borderRadius: 16 }}
            >
              <table className="ath-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Donor</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((d) => (
                    <tr key={d.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{shortTime(d.date)}</td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{d.donorName}</div>
                        <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                          {d.reference}
                        </div>
                      </td>
                      <td className="ath-num" style={{ textAlign: "right" }}>
                        {money(d.amount)}
                      </td>
                      <td>
                        <StatusPill status={d.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 10, lineHeight: 1.6 }}>
            Closing, cancelling or archiving never erases these records or their receipts.
          </p>
        </div>
      )}

      {/* timeline */}
      <div style={{ marginTop: 26 }}>
        <div className="ath-label" style={{ marginBottom: 12 }}>
          Record timeline
        </div>
        <div className="ath-feed">
          {campaign.events.map((e) => (
            <div key={e.id} className="ath-feed-item" style={{ padding: "9px 0" }}>
              <span
                className="ath-feed-dot"
                style={{
                  color:
                    e.type === "cancelled"
                      ? "var(--ath-coral)"
                      : e.type === "closed"
                        ? "var(--ath-majorelle)"
                        : e.type === "donation"
                          ? "var(--ath-success)"
                          : "var(--ath-mute)",
                }}
              >
                <Flag size={13} aria-hidden="true" />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{e.label}</div>
                <div style={{ fontSize: 11.5, color: "var(--ath-mute)", marginTop: 2 }}>
                  {fullTime(e.date)}
                  {e.by ? ` · ${e.by}` : ""}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function CampaignsPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [creating, setCreating] = useState(false);

  useSectionReveal(rootRef, { stagger: 0.05, start: "top 90%" });

  const decisions = useMemo(() => {
    const map = new Map<string, DeleteDecision>();
    state.campaigns.forEach((c) => map.set(c.id, evaluateDelete(c)));
    return map;
  }, [state.campaigns]);

  const counts = useMemo(
    () => ({
      all: state.campaigns.length,
      active: state.campaigns.filter((c) => c.status === "active").length,
      drafts: state.campaigns.filter((c) => c.status === "draft").length,
      historical: state.campaigns.filter((c) => isHistorical(c)).length,
      protected: state.campaigns.filter((c) => !evaluateDelete(c).allowed).length,
    }),
    [state.campaigns],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.campaigns.filter((c) => {
      const decision = decisions.get(c.id)!;
      const matchesTab =
        tab === "all"
          ? true
          : tab === "active"
            ? c.status === "active"
            : tab === "drafts"
              ? c.status === "draft"
              : tab === "historical"
                ? isHistorical(c)
                : !decision.allowed;
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [state.campaigns, tab, query, decisions]);

  const selected = state.campaigns.find((c) => c.id === selectedId) ?? null;

  /* — confirmation flow for every lifecycle action — */
  const requestAction = (campaign: AdminCampaign, action: CampaignAction) => {
    const decision = evaluateDelete(campaign);

    if (action === "delete" && !decision.allowed) {
      actions.toast("error", "Deletion blocked", decision.message);
      return;
    }

    const copy = actionCopy(campaign, action);
    setConfirm({
      title: copy.title,
      message: copy.message,
      confirmLabel: copy.confirmLabel,
      tone: copy.tone,
      icon: action === "delete" ? "lock" : action === "archive" ? "archive" : "alert",
      reasonLabel:
        action === "cancel"
          ? "Administrative explanation"
          : action === "close" || action === "archive"
            ? "Note (optional)"
            : undefined,
      reasonRequired: requiresReason(action),
      reasonPlaceholder:
        action === "cancel"
          ? "Why is this campaign being cancelled? This explanation stays on the record."
          : action === "close"
            ? "e.g. Goal reached — records preserved for the historical list."
            : "e.g. Season closed — preserved for next year.",
      reasonHint:
        action === "cancel"
          ? undefined
          : "Donations, receipts and collected amounts are never erased by this action.",
      onConfirm: (note) => {
        actions.runCampaignAction(campaign.id, action, { note });
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Campaign integrity"
        title="Campaigns"
        description="Campaigns are humanitarian commitments. Financial history and participation records are protected from destructive deletion — close, cancel or archive instead."
        actions={
          <>
            <span className="ath-protect neutral">
              <Lock size={13} aria-hidden="true" />
              {counts.protected} protected from deletion
            </span>
            <button
              type="button"
              className="ath-btn ath-btn-primary"
              onClick={() => setCreating(true)}
            >
              <Plus size={16} aria-hidden="true" />
              New campaign
            </button>
          </>
        }
      />

      {/* filters */}
      <div
        data-enter
        className="ath-card ath-card-pad"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div className="ath-tabs" role="tablist" aria-label="Campaign filters">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`ath-tab${tab === t.key ? " is-active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <span className="ath-tab-count">{counts[t.key]}</span>
            </button>
          ))}
        </div>

        <div className="ath-search" style={{ marginLeft: "auto" }}>
          <Search size={15} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, city or category…"
            aria-label="Search campaigns"
          />
        </div>
      </div>

      {/* grid */}
      {filtered.length === 0 ? (
        <div data-enter className="ath-card">
          <EmptyState
            icon={<Flag size={22} />}
            title="No campaigns match this view"
            description="Try another filter, clear the search, or create a new draft campaign."
            action={
              <button
                type="button"
                className="ath-btn ath-btn-ghost ath-btn-sm"
                onClick={() => {
                  setTab("all");
                  setQuery("");
                }}
              >
                Reset filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="ath-grid-12">
          {filtered.map((c) => (
            <div key={c.id} className="col-span-12 md:col-span-6 xl:col-span-4">
              <CampaignCard
                campaign={c}
                decision={decisions.get(c.id)!}
                onOpen={() => setSelectedId(c.id)}
                onAction={(a) => requestAction(c, a)}
              />
            </div>
          ))}
        </div>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        labelledBy="ath-campaign-detail-title"
      >
        {selected && (
          <CampaignDetail
            campaign={selected}
            donations={state.donations}
            decision={decisions.get(selected.id)!}
            onAction={(a) => requestAction(selected, a)}
          />
        )}
      </Drawer>

      <ConfirmDialog request={confirm} />

      <CreateDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(input) => {
          actions.createDraftCampaign(input);
          setCreating(false);
        }}
      />
    </div>
  );
}
