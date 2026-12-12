import { useRef, useState } from "react";
import {
  Archive,
  Ban,
  Calendar,
  Check,
  Clock,
  Lock,
  MapPin,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal } from "../hooks/motion";
import type {
  AdminCampaign,
  CampaignAction,
  VolunteerApplicationRecord,
} from "../types";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import {
  actionCopy,
  availableActions,
  evaluateDelete,
  requiresReason,
} from "../services/campaignIntegrity";
import {
  CampaignStatusPill,
  EmptyState,
  SectionHeader,
  StatusPill,
  fullTime,
  shortTime,
} from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function dayOnly(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/* ------------------------------------------------------------------ */
/* Volunteer campaign card — integrity rules surface here              */
/* ------------------------------------------------------------------ */

function VolunteerCampaignCard({
  campaign,
  onAction,
  onDelete,
}: {
  campaign: AdminCampaign;
  onAction: (campaign: AdminCampaign, action: CampaignAction) => void;
  onDelete: (campaign: AdminCampaign) => void;
}) {
  const decision = evaluateDelete(campaign);
  const hasHistory =
    campaign.participantCount > 0 || campaign.completedSessionCount > 0;
  const locked = hasHistory && !decision.allowed;
  const actionsFor = availableActions(campaign);

  return (
    <article
      className="ath-card ath-card-pad"
      style={{ display: "flex", flexDirection: "column", gap: 14 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div style={{ minWidth: 0 }}>
          <h3
            className="ath-serif"
            style={{ fontSize: 21, margin: 0, lineHeight: 1.18 }}
          >
            {campaign.title}
          </h3>
          <p
            className="flex items-center gap-1.5"
            style={{ fontSize: 12.5, color: "var(--ath-mute)", margin: "7px 0 0" }}
          >
            <MapPin size={13} aria-hidden="true" />
            {campaign.city} · {campaign.category}
          </p>
        </div>
        <CampaignStatusPill status={campaign.status} />
      </div>

      <div className="flex flex-wrap" style={{ gap: 18 }}>
        <span
          className="flex items-center gap-2"
          style={{ fontSize: 12.5, color: "var(--ath-ink-2)" }}
        >
          <Users size={14} aria-hidden="true" />
          <strong className="ath-num">{campaign.participantCount}</strong> participants
        </span>
        <span
          className="flex items-center gap-2"
          style={{ fontSize: 12.5, color: "var(--ath-ink-2)" }}
        >
          <Calendar size={14} aria-hidden="true" />
          <strong className="ath-num">
            {campaign.completedSessionCount}/{campaign.sessionCount}
          </strong>{" "}
          sessions
        </span>
      </div>

      {locked && (
        <div className="ath-protect">
          <Lock size={14} aria-hidden="true" />
          <span>
            This campaign has participants and cannot be deleted. Close or archive it
            instead.
          </span>
        </div>
      )}

      <div
        className="flex flex-wrap items-center"
        style={{ gap: 8, marginTop: "auto" }}
      >
        {actionsFor.includes("close") && (
          <button
            type="button"
            className="ath-btn ath-btn-quiet ath-btn-sm"
            onClick={() => onAction(campaign, "close")}
          >
            <Ban size={14} aria-hidden="true" />
            Close
          </button>
        )}
        {actionsFor.includes("archive") && (
          <button
            type="button"
            className="ath-btn ath-btn-quiet ath-btn-sm"
            onClick={() => onAction(campaign, "archive")}
          >
            <Archive size={14} aria-hidden="true" />
            Archive
          </button>
        )}
        {locked ? (
          <button
            type="button"
            className="ath-btn ath-btn-danger ath-btn-sm"
            disabled
            title={decision.message}
          >
            <Lock size={14} aria-hidden="true" />
            Delete
          </button>
        ) : (
          <button
            type="button"
            className="ath-btn ath-btn-danger ath-btn-sm"
            onClick={() => onDelete(campaign)}
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function VolunteeringPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  useSectionReveal(rootRef, { stagger: 0.07, start: "top 86%" });

  const volunteerCampaigns = state.campaigns.filter((c) => c.kind === "volunteer");
  const pendingApplications = state.applications.filter((a) => a.status === "pending");
  const decidedApplications = state.applications.filter((a) => a.status !== "pending");
  const sessions = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date));

  /* — confirmation builders (every mutation goes through actions.*) — */
  const openActionConfirm = (campaign: AdminCampaign, action: CampaignAction) => {
    const copy = actionCopy(campaign, action);
    const needsReason = requiresReason(action);
    setConfirm({
      title: copy.title,
      message: copy.message,
      confirmLabel: copy.confirmLabel,
      tone: copy.tone,
      reasonLabel: needsReason ? "Administrative explanation" : undefined,
      reasonPlaceholder: needsReason ? "Why is this campaign ending early?" : undefined,
      reasonRequired: needsReason,
      reasonHint: needsReason ? "This note stays on the campaign record." : undefined,
      onConfirm: (note) => {
        setConfirm(null);
        actions.runCampaignAction(campaign.id, action, { note });
      },
      onCancel: () => setConfirm(null),
    });
  };

  const openDeleteConfirm = (campaign: AdminCampaign) => {
    const copy = actionCopy(campaign, "delete");
    setConfirm({
      title: copy.title,
      message: copy.message,
      confirmLabel: copy.confirmLabel,
      tone: copy.tone,
      onConfirm: (note) => {
        setConfirm(null);
        actions.runCampaignAction(campaign.id, "delete", { note });
      },
      onCancel: () => setConfirm(null),
    });
  };

  const openRejectConfirm = (app: VolunteerApplicationRecord) => {
    setConfirm({
      title: `Reject the application of ${app.name}?`,
      message: `${app.name} applied for “${app.campaignTitle}”. The application is marked as rejected and kept in the decided list — nothing is erased.`,
      confirmLabel: "Reject application",
      tone: "danger",
      onConfirm: () => {
        setConfirm(null);
        actions.setApplicationStatus(app.id, "rejected");
      },
      onCancel: () => setConfirm(null),
    });
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Participation"
        title="Volunteering"
        description="Volunteer campaigns, applicant decisions and session attendance. Participation history is protected — campaigns with participants can be closed or archived, never deleted."
        actions={
          <span className="ath-tag coral">
            <UserCheck size={12} aria-hidden="true" />
            {pendingApplications.length} pending
          </span>
        }
      />

      {/* ================= A · CAMPAIGNS ================= */}
      <section data-enter style={{ marginBottom: 32 }}>
        <div
          className="flex flex-wrap items-end justify-between gap-4"
          style={{ marginBottom: 16 }}
        >
          <div>
            <p className="ath-eyebrow" style={{ marginBottom: 8 }}>
              Campaigns
            </p>
            <h2 className="ath-serif" style={{ fontSize: 26, margin: 0 }}>
              Volunteer campaigns
            </h2>
            <p style={{ fontSize: 13, color: "var(--ath-mute)", marginTop: 6, maxWidth: 620 }}>
              Participants and completed sessions lock permanent deletion — close or archive
              instead to preserve the history.
            </p>
          </div>
          <span className="ath-tag">
            <Users size={12} aria-hidden="true" />
            {volunteerCampaigns.length} campaigns
          </span>
        </div>

        {volunteerCampaigns.length === 0 ? (
          <div className="ath-card ath-card-pad">
            <EmptyState
              icon={<Users size={22} aria-hidden="true" />}
              title="No volunteer campaigns"
              description="Volunteer campaigns created in the campaign manager will appear here with their participants and sessions."
            />
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gap: 18,
              gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            }}
          >
            {volunteerCampaigns.map((campaign) => (
              <VolunteerCampaignCard
                key={campaign.id}
                campaign={campaign}
                onAction={openActionConfirm}
                onDelete={openDeleteConfirm}
              />
            ))}
          </div>
        )}
      </section>

      {/* ================= B · APPLICATIONS ================= */}
      <section data-reveal className="ath-card ath-card-pad" style={{ marginBottom: 32 }}>
        <div
          className="flex flex-wrap items-end justify-between gap-4"
          style={{ marginBottom: 16 }}
        >
          <div>
            <p className="ath-eyebrow" style={{ marginBottom: 8 }}>
              Applications
            </p>
            <h2 className="ath-serif" style={{ fontSize: 26, margin: 0 }}>
              Volunteer applications
            </h2>
            <p style={{ fontSize: 13, color: "var(--ath-mute)", marginTop: 6, maxWidth: 620 }}>
              Approve or reject each pending applicant. Decisions stay on the record.
            </p>
          </div>
          <span className="ath-tag neutral">{pendingApplications.length} awaiting review</span>
        </div>

        {pendingApplications.length === 0 ? (
          <EmptyState
            icon={<Check size={22} aria-hidden="true" />}
            title="No pending applications"
            description="Every application has been decided. Approved and rejected records are kept in the list below."
          />
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {pendingApplications.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4"
                style={{
                  padding: "16px 18px",
                  border: "1px solid var(--ath-line)",
                  borderRadius: 16,
                  background: "var(--ath-surface-2)",
                }}
              >
                <div style={{ minWidth: 0, flex: "1 1 280px" }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{app.name}</span>
                    <span className="ath-tag neutral">{app.city}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: "var(--ath-mute)", margin: "5px 0 0" }}>
                    {app.email}
                  </p>
                  <p style={{ fontSize: 13, color: "var(--ath-ink-2)", margin: "6px 0 0" }}>
                    {app.campaignTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 9 }}>
                    <span className="ath-tag">
                      <Clock size={11} aria-hidden="true" />
                      {app.availability}
                    </span>
                    <span className="ath-tag neutral">{app.skills}</span>
                    <span style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                      Applied {fullTime(app.appliedAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center" style={{ gap: 8 }}>
                  <button
                    type="button"
                    className="ath-btn ath-btn-primary ath-btn-sm"
                    onClick={() => actions.setApplicationStatus(app.id, "approved")}
                  >
                    <Check size={14} aria-hidden="true" />
                    Approve
                  </button>
                  <button
                    type="button"
                    className="ath-btn ath-btn-danger ath-btn-sm"
                    onClick={() => openRejectConfirm(app)}
                  >
                    <X size={14} aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {decidedApplications.length > 0 && (
          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: "1px solid var(--ath-line)",
            }}
          >
            <p className="ath-eyebrow" style={{ marginBottom: 10 }}>
              Decided
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              {decidedApplications.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-3"
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: "var(--ath-surface-2)",
                    border: "1px solid var(--ath-line)",
                    opacity: 0.82,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ath-ink-2)" }}>
                      {app.name}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        color: "var(--ath-mute)",
                        marginLeft: 10,
                      }}
                    >
                      {app.campaignTitle}
                    </span>
                  </div>
                  <div className="flex items-center" style={{ gap: 12 }}>
                    <span style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                      {shortTime(app.appliedAt)}
                    </span>
                    <StatusPill status={app.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ================= C · SESSIONS ================= */}
      <section data-reveal className="ath-card">
        <div
          className="ath-card-pad flex flex-wrap items-end justify-between gap-4"
          style={{ paddingBottom: 16 }}
        >
          <div>
            <p className="ath-eyebrow" style={{ marginBottom: 8 }}>
              Attendance
            </p>
            <h2 className="ath-serif" style={{ fontSize: 26, margin: 0 }}>
              Sessions
            </h2>
            <p style={{ fontSize: 13, color: "var(--ath-mute)", marginTop: 6 }}>
              Scheduled and completed sessions across every volunteer campaign.
            </p>
          </div>
          <span className="ath-tag">
            <Calendar size={12} aria-hidden="true" />
            {sessions.length} sessions
          </span>
        </div>

        <div className="ath-table-wrap">
          <table className="ath-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Date</th>
                <th>Location</th>
                <th style={{ textAlign: "right" }}>Capacity</th>
                <th style={{ textAlign: "right" }}>Attended</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td style={{ fontWeight: 600 }}>{session.title}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{dayOnly(session.date)}</td>
                  <td>{session.location}</td>
                  <td className="ath-num" style={{ textAlign: "right" }}>
                    {session.capacity}
                  </td>
                  <td className="ath-num" style={{ textAlign: "right" }}>
                    {session.attended}
                  </td>
                  <td>
                    <StatusPill
                      status={session.completed ? "completed" : "pending"}
                      label={session.completed ? "Completed" : "Scheduled"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog request={confirm} />
    </div>
  );
}
