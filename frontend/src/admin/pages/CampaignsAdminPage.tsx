import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import {
  actionCopy,
  availableActions,
  evaluateDelete,
  requiresReason,
} from "../services/campaignIntegrity";
import type { AdminCampaign, CampaignAction, CampaignKind, CampaignStatus } from "../types";
import {
  CampaignStatusPill,
  EmptyState,
  ProgressBar,
  SectionHeader,
  StatusPill,
  fullTime,
  money,
} from "../components/ui/primitives";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import Drawer from "../components/ui/Drawer";
import { useSectionReveal } from "../hooks/motion";
import { fetchPlatformMeta } from "../../services/apiClient";

const STATUS_TABS: Array<{ key: "all" | CampaignStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "draft", label: "Drafts" },
  { key: "closed", label: "Closed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "archived", label: "Archived" },
];

export default function CampaignsAdminPage() {
  const { state, actions } = useAdmin();
  const { toast } = actions;
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [statusFilter, setStatusFilter] = useState<"all" | CampaignStatus>("all");
  const [kindFilter, setKindFilter] = useState<"all" | CampaignKind>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  // Create / Edit campaign modal
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formKind, setFormKind] = useState<CampaignKind>("financial");
  const [formCity, setFormCity] = useState("Marrakech");
  const [formCategory, setFormCategory] = useState("Emergency Relief");
  const [formGoal, setFormGoal] = useState("30000");
  const [formDesc, setFormDesc] = useState("");
  const [formReqs, setFormReqs] = useState("Minimum age 18 · Weekend commitment.");
  const [formCoverImage, setFormCoverImage] = useState("");
  const [formCoverVideo, setFormCoverVideo] = useState("");
  const [formCoverImageFile, setFormCoverImageFile] = useState<File>();
  const [formCoverVideoFile, setFormCoverVideoFile] = useState<File>();
  const [campaignCategories, setCampaignCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [formVolunteersNeeded, setFormVolunteersNeeded] = useState("15");
  const [formMinimumAge, setFormMinimumAge] = useState("18");
  const [formMinimumInterval, setFormMinimumInterval] = useState("7");
  const [formRequiresApproval, setFormRequiresApproval] = useState(true);

  useEffect(() => {
    const previewUrls = [formCoverImage, formCoverVideo].filter((value) => value.startsWith("blob:"));
    return () => previewUrls.forEach((value) => URL.revokeObjectURL(value));
  }, [formCoverImage, formCoverVideo]);

  useEffect(() => {
    let active = true;
    void fetchPlatformMeta()
      .then((meta) => {
        if (!active) return;
        setCampaignCategories(meta.campaign_categories);
        setFormCategory((current) =>
          meta.campaign_categories.some((category) => category.name === current)
            ? current
            : meta.campaign_categories[0]?.name ?? "",
        );
      })
      .catch((error: unknown) => {
        if (active) {
          toast(
            "error",
            "Could not load campaign categories",
            error instanceof Error ? error.message : "The campaign categories could not be loaded.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [toast]);

  // Session creation form inside drawer
  const [sesTitle, setSesTitle] = useState("");
  const [sesDate, setSesDate] = useState("2027-01-24");
  const [sesLocation, setSesLocation] = useState("");
  const [sesCap, setSesCap] = useState("15");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.campaigns.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (kindFilter !== "all" && c.kind !== kindFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.city.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.campaigns, statusFilter, kindFilter, query]);

  const selected = useMemo(
    () => state.campaigns.find((c) => c.id === selectedId) ?? null,
    [state.campaigns, selectedId],
  );

  const selectedDonations = useMemo(
    () => (selected ? state.donations.filter((d) => d.campaignId === selected.id) : []),
    [state.donations, selected],
  );

  const selectedSessions = useMemo(
    () => (selected ? state.sessions.filter((s) => s.campaignId === selected.id) : []),
    [state.sessions, selected],
  );

  const triggerCampaignAction = (campaign: AdminCampaign, action: CampaignAction) => {
    const copy = actionCopy(campaign, action);
    const delDecision = evaluateDelete(campaign);
    setConfirmReq({
      title: copy.title,
      message: copy.message,
      confirmLabel: copy.confirmLabel,
      tone: copy.tone,
      icon: action === "archive" ? "archive" : action === "delete" ? "lock" : "alert",
      protectionNotice:
        action === "close" || action === "cancel" || action === "archive"
          ? `Collected total (${money(campaign.raisedAmount)}), ${campaign.donationCount} donation record(s), and receipts will stay permanently preserved.`
          : delDecision.allowed
            ? delDecision.message
            : undefined,
      reasonLabel:
        action === "cancel"
          ? "Mandatory Cancellation Reason (preserved publicly)"
          : action === "close" || action === "archive"
            ? "Administrative Note (optional)"
            : undefined,
      reasonPlaceholder:
        action === "cancel"
          ? "Explain why this initiative was ended early and how donors were notified…"
          : "Add internal audit context…",
      reasonRequired: requiresReason(action),
      reasonHint:
        action === "cancel"
          ? "Required for donor trust & historical transparency."
          : undefined,
      onConfirm: async (note) => {
        setConfirmReq(null);
        const ok = await actions.runCampaignAction(campaign.id, action, { note });
        if (ok && action === "delete") {
          setSelectedId(null);
        }
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  const openCreate = () => {
    setEditingId(null);
    setFormTitle("");
    setFormKind("financial");
    setFormCity("Marrakech");
    setFormCategory(
      campaignCategories.find((category) => category.name === "Emergency Relief")?.name ??
      campaignCategories[0]?.name ??
      "",
    );
    setFormGoal("30000");
    setFormDesc("");
    setFormReqs("Minimum age 18 · Moroccan residency.");
    setFormVolunteersNeeded("15");
    setFormMinimumAge("18");
    setFormMinimumInterval("7");
    setFormRequiresApproval(true);
    setFormCoverImage("");
    setFormCoverVideo("");
    setFormCoverImageFile(undefined);
    setFormCoverVideoFile(undefined);
    setCreateOpen(true);
  };

  const openEdit = (c: AdminCampaign) => {
    setEditingId(c.id);
    setFormTitle(c.title);
    setFormKind(c.kind);
    setFormCity(c.city);
    setFormCategory(c.category);
    setFormGoal(String(c.goalAmount));
    setFormDesc(c.description);
    setFormReqs(c.volunteerRequirements ?? "");
    setFormVolunteersNeeded(String(c.volunteersNeeded ?? 15));
    setFormMinimumAge(String(c.volunteerMinimumAge ?? 18));
    setFormMinimumInterval(String(c.volunteerMinimumIntervalDays ?? 7));
    setFormRequiresApproval(c.volunteerRequiresApproval ?? true);
    setFormCoverImage(c.coverImage ?? "");
    setFormCoverVideo(c.coverVideo ?? "");
    setFormCoverImageFile(undefined);
    setFormCoverVideoFile(undefined);
    setCreateOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await actions.editCampaign(editingId, {
        title: formTitle.trim(),
        city: formCity,
        category: formCategory,
        goalAmount: formKind === "financial" ? Number(formGoal) || 0 : 0,
        description: formDesc.trim(),
        volunteerRequirements: formKind === "volunteer" ? formReqs.trim() : undefined,
        volunteersNeeded: formKind === "volunteer" ? Number(formVolunteersNeeded) : undefined,
        volunteerMinimumAge: formKind === "volunteer" ? Number(formMinimumAge) : undefined,
        volunteerMinimumIntervalDays: formKind === "volunteer" ? Number(formMinimumInterval) : undefined,
        volunteerRequiresApproval: formKind === "volunteer" ? formRequiresApproval : undefined,
        coverImage: formCoverImage || undefined,
        coverVideo: formCoverVideo || undefined,
        coverImageFile: formCoverImageFile,
        coverVideoFile: formCoverVideoFile,
      });
      setCreateOpen(false);
    } else {
      const id = await actions.createDraftCampaign({
        title: formTitle,
        kind: formKind,
        city: formCity,
        category: formCategory,
        goalAmount: Number(formGoal) || 0,
        description: formDesc,
        volunteerRequirements: formReqs,
        volunteersNeeded: formKind === "volunteer" ? Number(formVolunteersNeeded) : undefined,
        volunteerMinimumAge: formKind === "volunteer" ? Number(formMinimumAge) : undefined,
        volunteerMinimumIntervalDays: formKind === "volunteer" ? Number(formMinimumInterval) : undefined,
        volunteerRequiresApproval: formKind === "volunteer" ? formRequiresApproval : undefined,
        coverImage: formCoverImage || undefined,
        coverVideo: formCoverVideo || undefined,
        coverImageFile: formCoverImageFile,
        coverVideoFile: formCoverVideoFile,
      });
      if (id) {
        setCreateOpen(false);
        setSelectedId(id);
      }
    }
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !sesTitle.trim()) return;
    actions.createSession({
      campaignId: selected.id,
      title: sesTitle.trim(),
      date: sesDate,
      location: sesLocation.trim() || `${selected.city} Athar Hub`,
      capacity: Math.max(1, Number(sesCap) || 12),
    });
    setSesTitle("");
    setSesLocation("");
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Operations · Campaigns"
        title="Campaign Portfolio & Integrity"
        description="Manage financial and volunteering campaigns. Donations and participant histories are protected against permanent deletion."
        actions={
          <button type="button" className="ath-btn ath-btn-coral" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" />
            New draft campaign
          </button>
        }
      />

      {/* Filter & search strip */}
      <div
        data-enter
        className="ath-filter-toolbar"
      >
        <div className="ath-tabs" role="tablist" aria-label="Status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className={`ath-tab${statusFilter === tab.key ? " is-active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
              <span className="ath-tab-count">
                {tab.key === "all"
                  ? state.campaigns.length
                  : state.campaigns.filter((c) => c.status === tab.key).length}
              </span>
            </button>
          ))}
        </div>

        <select
          className="ath-select"
          style={{ width: 170 }}
          aria-label="Filter by campaign type"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as "all" | CampaignKind)}
        >
          <option value="all">All types</option>
          <option value="financial">Financial</option>
          <option value="volunteer">Volunteering</option>
        </select>

        <div className="ath-search" style={{ marginLeft: "auto" }}>
          <Search size={15} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, city, category…"
          />
        </div>
      </div>

      {/* Integrity reminder notice */}
      <div data-enter className="ath-protect neutral" style={{ marginBottom: 22, width: "100%" }}>
        <Lock size={15} aria-hidden="true" />
        <span>
          <strong>Campaign Integrity Policy:</strong> Drafts or zero-record campaigns can be deleted.
          Once a campaign receives at least one donation or volunteer participant, deletion is locked to protect accountability — use Close, Cancel (reason required), or Archive instead.
        </span>
      </div>

      {/* Campaigns table */}
      <div data-enter className="ath-card ath-card-flat">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search size={22} />}
            title="No campaigns match these filters"
            description="Try clearing the search query or switching to All statuses."
          />
        ) : (
          <div className="ath-table-wrap">
            <table className="ath-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Progress / Attendance</th>
                  <th>Integrity</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const del = evaluateDelete(c);
                  const pct =
                    c.kind === "financial" && c.goalAmount > 0
                      ? Math.round((c.raisedAmount / c.goalAmount) * 100)
                      : (c.volunteersNeeded ?? 0) > 0
                        ? Math.round((c.participantCount / (c.volunteersNeeded ?? 1)) * 100)
                        : 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          {c.coverImage && (
                            <img
                              src={c.coverImage}
                              alt=""
                              style={{
                                width: 48,
                                height: 38,
                                objectFit: "cover",
                                borderRadius: 10,
                                flex: "none",
                              }}
                            />
                          )}
                          <div>
                            <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                              <span>{c.title}</span>
                              {c.isFeatured && (
                                <Star size={13} fill="#FF6B4A" color="#FF6B4A" aria-label="Featured" />
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--ath-mute)" }}>
                              {c.category} · {c.city}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`ath-tag ${c.kind === "financial" ? "coral" : ""}`}>
                          {c.kind === "financial" ? "Financial" : "Volunteering"}
                        </span>
                      </td>
                      <td>
                        <CampaignStatusPill status={c.status} />
                      </td>
                      <td style={{ minWidth: 200 }}>
                        {c.kind === "financial" ? (
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                              <strong>{money(c.raisedAmount)}</strong>
                              <span style={{ color: "var(--ath-mute)" }}>of {money(c.goalAmount)}</span>
                            </div>
                            <ProgressBar value={pct} tone="coral" height={6} />
                            <div style={{ fontSize: 11, color: "var(--ath-mute)", marginTop: 4 }}>
                              {c.donationCount} donation record(s)
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                              <strong>{c.participantCount} / {c.volunteersNeeded ?? "—"} volunteers</strong>
                              <span style={{ color: "var(--ath-mute)" }}>
                                {c.completedSessionCount}/{c.sessionCount} sessions
                              </span>
                            </div>
                            <ProgressBar value={pct} tone="majorelle" height={6} />
                          </div>
                        )}
                      </td>
                      <td>
                        {del.allowed ? (
                          <span className="ath-tag neutral">Deletable (0 records)</span>
                        ) : (
                          <span className="ath-tag coral" title={del.message}>
                            <Lock size={11} aria-hidden="true" />
                            {del.short}
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                          <button
                            type="button"
                            className="ath-btn ath-btn-quiet ath-btn-sm"
                            onClick={() => setSelectedId(c.id)}
                          >
                            <Eye size={13} aria-hidden="true" />
                            Manage
                          </button>
                          <button
                            type="button"
                            className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
                            disabled={!del.allowed}
                            title={del.allowed ? "Permanently delete campaign" : del.message}
                            aria-label={del.allowed ? `Delete ${c.title}` : `Delete locked: ${del.short}`}
                            onClick={() => triggerCampaignAction(c, "delete")}
                          >
                            <Trash2 size={14} color={del.allowed ? "#e5484d" : undefined} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Campaign detail, integrity lifecycle & session manager drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        labelledBy="camp-drawer-title"
      >
        {selected && (
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              <CampaignStatusPill status={selected.status} />
              <span className={`ath-tag ${selected.kind === "financial" ? "coral" : ""}`}>
                {selected.kind === "financial" ? "Financial Campaign" : "Volunteering Campaign"}
              </span>
              <button
                type="button"
                className="ath-btn ath-btn-quiet ath-btn-sm"
                style={{ marginLeft: "auto" }}
                onClick={() =>
                  actions.editCampaign(selected.id, { isFeatured: !selected.isFeatured })
                }
              >
                <Star
                  size={13}
                  fill={selected.isFeatured ? "#FF6B4A" : "none"}
                  color={selected.isFeatured ? "#FF6B4A" : "currentColor"}
                />
                {selected.isFeatured ? "Featured" : "Feature"}
              </button>
              <button
                type="button"
                className="ath-btn ath-btn-quiet ath-btn-sm"
                onClick={() => openEdit(selected)}
              >
                <Edit3 size={13} />
                Edit
              </button>
            </div>

            <h2 id="camp-drawer-title" className="ath-serif" style={{ fontSize: 30, margin: "14px 0 8px" }}>
              {selected.title}
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--ath-mute)" }}>
              {selected.category} · {selected.city} · Created {fullTime(selected.createdAt)}
            </p>
            <p style={{ marginTop: 14, fontSize: 14, lineHeight: 1.6 }}>{selected.description}</p>

            {/* Cancel / Close / Integrity banners */}
            {selected.cancelReason && (
              <div className="ath-protect" style={{ marginTop: 14, width: "100%" }}>
                <XCircle size={16} style={{ flex: "none" }} />
                <div>
                  <div style={{ fontWeight: 700 }}>Cancelled with preserved records</div>
                  <div style={{ fontWeight: 400 }}>{selected.cancelReason}</div>
                </div>
              </div>
            )}

            {selected.closeNote && (
              <div className="ath-protect neutral" style={{ marginTop: 14, width: "100%" }}>
                <CheckCircle2 size={16} style={{ flex: "none" }} />
                <div>
                  <div style={{ fontWeight: 700 }}>Closed summary</div>
                  <div style={{ fontWeight: 400 }}>{selected.closeNote}</div>
                </div>
              </div>
            )}

            {/* Stats box */}
            <div
              className="ath-card ath-card-flat"
              style={{ padding: 16, marginTop: 18, background: "#fff" }}
            >
              {selected.kind === "financial" ? (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <div>
                      <div className="ath-kpi-label">Collected Amount (Preserved)</div>
                      <div className="ath-serif" style={{ fontSize: 28, marginTop: 4 }}>
                        {money(selected.raisedAmount)}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="ath-kpi-label">Goal</div>
                      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>
                        {money(selected.goalAmount)}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <ProgressBar
                      value={
                        selected.goalAmount > 0
                          ? (selected.raisedAmount / selected.goalAmount) * 100
                          : 0
                      }
                      tone="coral"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div>
                      <div className="ath-kpi-label">Registered Participants</div>
                      <div className="ath-serif" style={{ fontSize: 28, marginTop: 4 }}>
                        {selected.participantCount} / {selected.volunteersNeeded ?? "—"}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="ath-kpi-label">Minimum age</div>
                      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>
                        {selected.volunteerMinimumAge ?? "No minimum"}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="ath-kpi-label">Sessions</div>
                      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>
                        {selected.completedSessionCount} completed / {selectedSessions.length} total
                      </div>
                    </div>
                  </div>
                  {selected.volunteerRequirements && (
                    <p style={{ margin: "10px 0 0", fontSize: 12.5, color: "var(--ath-mute)" }}>
                      Requirements: {selected.volunteerRequirements}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Lifecycle action buttons */}
            <div style={{ marginTop: 20 }}>
              <div className="ath-label" style={{ marginBottom: 10 }}>
                Lifecycle & Integrity Actions
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {availableActions(selected)
                  .filter((a) => a !== "delete")
                  .map((action) => (
                    <button
                      key={action}
                      type="button"
                      className={`ath-btn ath-btn-sm ${
                        action === "publish"
                          ? "ath-btn-primary"
                          : action === "cancel"
                            ? "ath-btn-danger"
                            : action === "restore"
                              ? "ath-btn-coral"
                              : "ath-btn-quiet"
                      }`}
                      onClick={() => triggerCampaignAction(selected, action)}
                    >
                      {action === "archive" && <Archive size={13} />}
                      {action === "restore" && <RotateCcw size={13} />}
                      {actionCopy(selected, action).verb}
                    </button>
                  ))}

                {(() => {
                  const del = evaluateDelete(selected);
                  return (
                    <button
                      type="button"
                      disabled={!del.allowed}
                      className="ath-btn ath-btn-danger ath-btn-sm"
                      title={del.message}
                      onClick={() => triggerCampaignAction(selected, "delete")}
                    >
                      <Trash2 size={13} />
                      {del.allowed ? "Delete permanently" : "Delete locked"}
                    </button>
                  );
                })()}
              </div>
              {!evaluateDelete(selected).allowed && (
                <p style={{ marginTop: 8, fontSize: 12, color: "var(--ath-mute)", lineHeight: 1.5 }}>
                  {evaluateDelete(selected).message}
                </p>
              )}
            </div>

            {/* Session Management for Volunteer Campaigns */}
            {selected.kind === "volunteer" && (
              <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--ath-line)" }}>
                <div className="ath-label" style={{ marginBottom: 10 }}>
                  Session Management ({selectedSessions.length})
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  {selectedSessions.map((ses) => (
                    <div
                      key={ses.id}
                      style={{
                        background: "#fff",
                        border: "1px solid var(--ath-line)",
                        borderRadius: 14,
                        padding: "12px 14px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{ses.title}</div>
                        <div style={{ fontSize: 12, color: "var(--ath-mute)", display: "flex", gap: 10, marginTop: 3 }}>
                          <span>
                            <Calendar size={11} style={{ display: "inline", marginRight: 4 }} />
                            {ses.date}
                          </span>
                          <span>
                            <Users size={11} style={{ display: "inline", marginRight: 4 }} />
                            {ses.attended}/{ses.capacity} attended
                          </span>
                        </div>
                      </div>
                      <select
                        className="ath-select"
                        style={{ width: 120, height: 32, fontSize: 12 }}
                        value={ses.status}
                        aria-label={`Session status for ${ses.title}`}
                        onChange={(e) =>
                          actions.updateSessionStatus(
                            ses.id,
                            e.target.value as "upcoming" | "completed" | "cancelled",
                          )
                        }
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddSession}
                  style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 14,
                    background: "#fff",
                    border: "1px dashed var(--ath-line-strong)",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>Add field session</div>
                  <input
                    className="ath-input"
                    placeholder="Session title (e.g. Saturday reading workshop)"
                    value={sesTitle}
                    onChange={(e) => setSesTitle(e.target.value)}
                    required
                  />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px", gap: 8 }}>
                    <input
                      type="date"
                      className="ath-input"
                      value={sesDate}
                      onChange={(e) => setSesDate(e.target.value)}
                    />
                    <input
                      className="ath-input"
                      placeholder="Location"
                      value={sesLocation}
                      onChange={(e) => setSesLocation(e.target.value)}
                    />
                    <input
                      type="number"
                      min={1}
                      className="ath-input"
                      placeholder="Cap"
                      value={sesCap}
                      onChange={(e) => setSesCap(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="ath-btn ath-btn-primary ath-btn-sm">
                    <Plus size={13} />
                    Schedule session
                  </button>
                </form>
              </div>
            )}

            {/* Preserved Donations list for financial campaigns */}
            {selected.kind === "financial" && selectedDonations.length > 0 && (
              <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--ath-line)" }}>
                <div className="ath-label" style={{ marginBottom: 10 }}>
                  Attached Donations ({selectedDonations.length} preserved)
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {selectedDonations.slice(0, 5).map((d) => (
                    <div
                      key={d.id}
                      style={{
                        background: "#fff",
                        border: "1px solid var(--ath-line)",
                        borderRadius: 12,
                        padding: "10px 14px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{d.donorName}</div>
                        <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                          {d.reference} · {fullTime(d.date)}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{money(d.amount)}</div>
                        <StatusPill status={d.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Audit log */}
            <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--ath-line)" }}>
              <div className="ath-label" style={{ marginBottom: 10 }}>
                Campaign Audit Log
              </div>
              <div className="ath-feed">
                {selected.events.map((evt) => (
                  <div key={evt.id} className="ath-feed-item">
                    <span className="ath-feed-dot" style={{ width: 26, height: 26 }}>
                      <CheckCircle2 size={12} color="#5B4BDB" />
                    </span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{evt.label}</div>
                      <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                        {fullTime(evt.date)} {evt.by ? `· ${evt.by}` : ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create / Edit Draft Campaign Drawer */}
      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        labelledBy="create-camp-title"
      >
        <h2 id="create-camp-title" className="ath-serif" style={{ fontSize: 28, margin: "0 0 6px" }}>
          {editingId ? "Edit Campaign" : "Create Draft Campaign"}
        </h2>
        <p style={{ fontSize: 13.5, color: "var(--ath-mute)", margin: "0 0 20px" }}>
          {editingId
            ? "Changes are saved to the database."
            : "Starts cleanly as a Draft with zero donations or participation records."}
        </p>

        <form onSubmit={handleSaveCampaign} style={{ display: "grid", gap: 16 }}>
          <div className="ath-field">
            <label className="ath-label">Campaign Title</label>
            <input
              className="ath-input"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Clean water cisterns — Azilal"
            />
          </div>

          <div className="ath-form-grid">
            <div className="ath-field">
              <label className="ath-label">Campaign Photo</label>
              <input
                type="file"
                accept="image/*"
                className="ath-input ath-file-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFormCoverImageFile(file);
                    setFormCoverImage(URL.createObjectURL(file));
                  }
                  e.currentTarget.value = "";
                }}
              />
            </div>
            <div className="ath-field">
              <label className="ath-label">Campaign Video (optional)</label>
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                className="ath-input ath-file-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFormCoverVideoFile(file);
                    setFormCoverVideo(URL.createObjectURL(file));
                  }
                  e.currentTarget.value = "";
                }}
              />
            </div>
          </div>

          {formCoverImage && (
            <div style={{ height: 120, overflow: "hidden", borderRadius: 12, border: "1px solid var(--ath-line)" }}>
              <img
                src={formCoverImage}
                alt="Campaign media preview"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          )}

          {formCoverVideo && (
            <video
              src={formCoverVideo}
              controls
              style={{ width: "100%", maxHeight: 180, borderRadius: 12, border: "1px solid var(--ath-line)" }}
            />
          )}

          {!editingId && (
            <div className="ath-field">
              <label className="ath-label">Campaign Type</label>
              <select
                className="ath-select"
                value={formKind}
                onChange={(e) => setFormKind(e.target.value as CampaignKind)}
              >
                <option value="financial">Financial / Donation</option>
                <option value="volunteer">Volunteering Initiative</option>
              </select>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="ath-field">
              <label className="ath-label">Category</label>
              <select
                className="ath-select"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                required
                disabled={campaignCategories.length === 0}
              >
                {campaignCategories.map((category) => (
                  <option key={category.id} value={category.name}>{category.name}</option>
                ))}
              </select>
            </div>
            <div className="ath-field">
              <label className="ath-label">Moroccan City</label>
              <input
                className="ath-input"
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                required
              />
            </div>
          </div>

          {formKind === "financial" ? (
            <div className="ath-field">
              <label className="ath-label">Goal Amount (MAD)</label>
              <input
                type="number"
                min={500}
                className="ath-input"
                value={formGoal}
                onChange={(e) => setFormGoal(e.target.value)}
              />
            </div>
          ) : (
            <>
              <div className="ath-form-grid">
                <div className="ath-field">
                  <label className="ath-label">Volunteers Needed</label>
                  <input
                    className="ath-input"
                    type="number"
                    min={1}
                    max={65535}
                    step={1}
                    required
                    value={formVolunteersNeeded}
                    onChange={(e) => setFormVolunteersNeeded(e.target.value)}
                  />
                </div>
                <div className="ath-field">
                  <label className="ath-label">Minimum Age</label>
                  <input
                    className="ath-input"
                    type="number"
                    min={0}
                    max={120}
                    value={formMinimumAge}
                    onChange={(e) => setFormMinimumAge(e.target.value)}
                  />
                </div>
              </div>
              <div className="ath-form-grid">
                <div className="ath-field">
                  <label className="ath-label">Minimum Interval Between Sessions (Days)</label>
                  <input
                    className="ath-input"
                    type="number"
                    min={0}
                    max={3650}
                    value={formMinimumInterval}
                    onChange={(e) => setFormMinimumInterval(e.target.value)}
                  />
                </div>
                <label className="ath-field" style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={formRequiresApproval}
                    onChange={(e) => setFormRequiresApproval(e.target.checked)}
                  />
                  <span><strong>Require volunteer approval</strong><br /><small>Review applicants before confirming participation.</small></span>
                </label>
              </div>
              <div className="ath-field">
                <label className="ath-label">Volunteer Requirements</label>
                <textarea
                  className="ath-textarea"
                  required
                  value={formReqs}
                  onChange={(e) => setFormReqs(e.target.value)}
                  placeholder="Skills, availability, languages, or other eligibility requirements."
                />
              </div>
            </>
          )}

          <div className="ath-field">
            <label className="ath-label">Description</label>
            <textarea
              className="ath-textarea"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Describe the local need and expected humanitarian impact…"
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="ath-btn ath-btn-quiet" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="ath-btn ath-btn-coral" disabled={campaignCategories.length === 0}>
              {editingId ? "Save Changes" : "Create Draft"}
            </button>
          </div>
        </form>
      </Drawer>

      <ConfirmDialog request={confirmReq} />
    </div>
  );
}
