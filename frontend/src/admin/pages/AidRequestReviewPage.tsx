import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import type { AidStatus } from "../types";
import { EmptyState, StatusPill, fullTime, money } from "../components/ui/primitives";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import DocumentViewer, { type ViewableDocument } from "../components/ui/DocumentViewer";
import { useSectionReveal } from "../hooks/motion";

const AID_TRANSITIONS: Record<AidStatus, AidStatus[]> = {
  pending: ["in_review", "need_info", "approved", "rejected"],
  in_review: ["need_info", "approved", "rejected"],
  need_info: ["in_review", "approved", "rejected"],
  approved: ["fulfilled"],
  rejected: [],
  fulfilled: [],
};

export default function AidRequestReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const req = useMemo(
    () => state.aidRequests.find((a) => a.id === id) ?? null,
    [state.aidRequests, id],
  );
  const canTransitionTo = (status: AidStatus) =>
    req ? AID_TRANSITIONS[req.status].includes(status) : false;

  if (!req) {
    return (
      <div className="ath-card ath-card-flat ath-card-pad">
        <EmptyState
          icon={<ShieldCheck size={24} />}
          title="Aid request not found"
          description="This reference does not match an active or archived request in this session."
          action={
            <Link to="/admin/aid-requests" className="ath-btn ath-btn-primary">
              Return to Aid Requests
            </Link>
          }
        />
      </div>
    );
  }

  const viewableDocs: ViewableDocument[] = req.documents.map((d) => ({
    id: d.id,
    name: d.name,
    docType: d.docType,
    format: d.format,
    uploadedAt: d.uploadedAt,
    size: d.size,
    verified: d.verified,
    previewUrl: d.previewUrl,
    notes: d.notes,
  }));

  const triggerDecision = (mode: "approved" | "rejected" | "need_info" | "in_review") => {
    if (mode === "in_review") {
      actions.setAidStatus(req.id, "in_review", "Opened for formal field review and evidence verification.");
      return;
    }

    if (mode === "approved") {
      setConfirmReq({
        title: `Approve aid request ${req.reference}?`,
        message: `Confirms assistance eligibility for ${req.beneficiary} (${money(req.amount)} · ${req.category}). You can immediately schedule a distribution afterward.`,
        confirmLabel: "Approve Aid Request",
        tone: "primary",
        icon: "alert",
        reasonLabel: "Approval note (optional)",
        reasonPlaceholder: "Document verification summary or disbursement instructions…",
        reasonRequired: false,
        onConfirm: (note) => {
          setConfirmReq(null);
          actions.setAidStatus(req.id, "approved", note);
        },
        onCancel: () => setConfirmReq(null),
      });
      return;
    }

    setConfirmReq({
      title:
        mode === "rejected"
          ? `Reject request ${req.reference}?`
          : `Request additional information from ${req.beneficiary}`,
      message:
        mode === "rejected"
          ? "Rejecting ends this aid application. You must record a clear, respectful administrative explanation."
          : "Specify which missing supporting document or household detail the beneficiary should upload.",
      confirmLabel: mode === "rejected" ? "Confirm Rejection" : "Send Information Request",
      tone: mode === "rejected" ? "danger" : "neutral",
      icon: "alert",
      reasonLabel: mode === "rejected" ? "Mandatory Rejection Reason" : "Message to Beneficiary",
      reasonPlaceholder:
        mode === "rejected"
          ? "Provide clear explanation saved in the permanent decision history…"
          : "e.g. Please upload the signed second page of your tenancy agreement…",
      reasonRequired: true,
      onConfirm: (note) => {
        setConfirmReq(null);
        actions.setAidStatus(req.id, mode, note);
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  return (
    <div ref={rootRef}>
      <div data-enter style={{ marginBottom: 18 }}>
        <Link
          to="/admin/aid-requests"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: "var(--ath-majorelle)",
          }}
        >
          <ArrowLeft size={15} />
          Back to Aid Requests
        </Link>
      </div>

      {/* Header Banner */}
      <div
        data-enter
        className="ath-card ath-card-dark ath-card-pad"
        style={{ marginBottom: 24, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 18 }}
      >
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "monospace", fontSize: 13, color: "#a9a3d6" }}>
              {req.reference}
            </span>
            <StatusPill status={req.status} />
            <span className={`ath-tag ${req.urgency === "critical" ? "coral" : ""}`}>
              Urgency: {req.urgency.toUpperCase()}
            </span>
          </div>
          <h1 className="ath-serif" style={{ fontSize: "clamp(26px, 3vw, 38px)", margin: "12px 0 6px" }}>
            {req.title}
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "rgba(244,243,255,.72)" }}>
            Submitted by <strong>{req.beneficiary}</strong> · {fullTime(req.submittedAt)} ·{" "}
            {req.category}
          </p>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.14em", color: "rgba(244,243,255,.6)" }}>
            Requested Assistance Value
          </div>
          <div className="ath-serif ath-tnum" style={{ fontSize: 34, color: "#FF6B4A", marginTop: 4 }}>
            {money(req.amount)}
          </div>
        </div>
      </div>

      {/* Main 12-col layout */}
      <div className="ath-grid-12" style={{ alignItems: "start" }}>
        {/* Left 8 columns: Complete Beneficiary Profile, Original Request, Documents */}
        <div className="col-span-12 lg:col-span-8" style={{ display: "grid", gap: 20 }}>
          {/* B. Complete Beneficiary Profile */}
          <section data-enter className="ath-card ath-card-flat ath-card-pad">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <p className="ath-eyebrow">Section A</p>
                <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 0" }}>
                  Complete Beneficiary Profile
                </h2>
              </div>
              <span className={`ath-pill ${req.verificationStatus}`}>
                Account {req.verificationStatus}
              </span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", paddingBottom: 18, borderBottom: "1px solid var(--ath-line)" }}>
              <span className="ath-avatar" style={{ width: 54, height: 54, fontSize: 18 }}>
                {req.beneficiary
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 18, fontWeight: 600 }}>{req.beneficiary}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 6, fontSize: 13, color: "var(--ath-mute)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Mail size={13} /> {req.beneficiaryEmail}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Phone size={13} /> {req.beneficiaryPhone}
                  </span>
                </div>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--ath-mute)", background: "var(--ath-surface-2)", padding: "6px 10px", borderRadius: 10 }}>
                <Lock size={12} color="#5B4BDB" />
                National ID: {req.nationalIdMasked}
              </div>
            </div>

            <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 14, marginTop: 18, marginBottom: 0 }}>
              <div>
                <dt className="ath-label">City</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 14, fontWeight: 600 }}>
                  <MapPin size={13} style={{ display: "inline", marginRight: 4, color: "#FF6B4A" }} />
                  {req.city}
                </dd>
              </div>
              <div>
                <dt className="ath-label">Address</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 13.5 }}>{req.address}</dd>
              </div>
              <div>
                <dt className="ath-label">Household Size</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 14, fontWeight: 600 }}>
                  <Users size={13} style={{ display: "inline", marginRight: 4, color: "#5B4BDB" }} />
                  {req.household} members
                </dd>
              </div>
              <div>
                <dt className="ath-label">Member Since</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 13.5 }}>{req.registeredAt}</dd>
              </div>
            </dl>
          </section>

          {/* C. Complete Original Request Story */}
          <section data-enter className="ath-card ath-card-flat ath-card-pad">
            <p className="ath-eyebrow">Section B · Unedited Submission</p>
            <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 16px" }}>
              Original Beneficiary Request & Story
            </h2>

            <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, padding: 16, borderRadius: 14, background: "var(--ath-surface-2)", border: "1px solid var(--ath-line)" }}>
              <div>
                <dt className="ath-label">Assistance Type</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 13.5, fontWeight: 600 }}>{req.assistanceType}</dd>
              </div>
              <div>
                <dt className="ath-label">Requested Quantity / Scope</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 13.5 }}>{req.requestedQuantity}</dd>
              </div>
              <div>
                <dt className="ath-label">People Directly Affected</dt>
                <dd style={{ margin: "4px 0 0", fontSize: 13.5, fontWeight: 600 }}>
                  {req.affectedPeople} person(s)
                </dd>
              </div>
            </dl>

            <div style={{ marginTop: 18 }}>
              <div className="ath-label">Personal Situation</div>
              <p style={{ marginTop: 6, fontSize: 14.5, lineHeight: 1.7, color: "var(--ath-ink)" }}>
                {req.situation}
              </p>
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="ath-label">Why Assistance Is Needed</div>
              <p style={{ marginTop: 6, fontSize: 14.5, lineHeight: 1.7, color: "var(--ath-ink-2)" }}>
                {req.whyNeeded}
              </p>
            </div>

            {req.additionalInfo && (
              <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: "var(--ath-majorelle-soft)" }}>
                <div className="ath-label" style={{ color: "#5B4BDB" }}>
                  Additional Context
                </div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55 }}>{req.additionalInfo}</p>
              </div>
            )}
          </section>

          {/* D. Supporting Documents & Attachments */}
          <section data-enter className="ath-card ath-card-flat ath-card-pad">
            <p className="ath-eyebrow">Section C · Evidence</p>
            <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 16px" }}>
              Supporting Documents ({req.documents.length})
            </h2>

            <div style={{ display: "grid", gap: 10 }}>
              {req.documents.map((doc, idx) => (
                <div
                  key={doc.id}
                  style={{
                    border: "1px solid var(--ath-line)",
                    borderRadius: 16,
                    padding: "14px 16px",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    background: "#fff",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        display: "grid",
                        placeItems: "center",
                        background: doc.format === "pdf" ? "var(--ath-coral-soft)" : "var(--ath-majorelle-soft)",
                        color: doc.format === "pdf" ? "#FF6B4A" : "#5B4BDB",
                        flex: "none",
                      }}
                    >
                      <FileText size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{doc.name}</div>
                      <div style={{ fontSize: 12, color: "var(--ath-mute)" }}>
                        {doc.docType} · {doc.format.toUpperCase()} · {doc.size} · Uploaded{" "}
                        {fullTime(doc.uploadedAt)}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--ath-ink-2)", marginTop: 4 }}>
                        {doc.notes}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      type="button"
                      className={`ath-btn ath-btn-sm ${doc.verified ? "ath-btn-quiet" : "ath-btn-ghost"}`}
                      onClick={() => actions.verifyAidDocument(req.id, doc.id, !doc.verified)}
                    >
                      <CheckCircle2 size={13} color={doc.verified ? "#0e9f6e" : "currentColor"} />
                      {doc.verified ? "Verified" : "Verify"}
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-primary ath-btn-sm"
                      onClick={() => setViewerIndex(idx)}
                    >
                      <Eye size={13} />
                      Preview
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
                      aria-label={`Download ${doc.name}`}
                      onClick={() => setViewerIndex(idx)}
                    >
                      <Download size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 4 columns: Review Actions & Decision History */}
        <div className="col-span-12 lg:col-span-4" style={{ display: "grid", gap: 20 }}>
          <section data-enter className="ath-card ath-card-flat ath-card-pad">
            <p className="ath-eyebrow">Section D</p>
            <h2 className="ath-serif" style={{ fontSize: 22, margin: "4px 0 14px" }}>
              Administrative Decision
            </h2>

            <div style={{ display: "grid", gap: 10 }}>
              <button
                type="button"
                className="ath-btn ath-btn-primary ath-btn-block"
                disabled={!canTransitionTo("approved")}
                onClick={() => triggerDecision("approved")}
              >
                <CheckCircle2 size={16} />
                Approve Request
              </button>

              <button
                type="button"
                className="ath-btn ath-btn-ghost ath-btn-block"
                disabled={!canTransitionTo("in_review")}
                onClick={() => triggerDecision("in_review")}
              >
                <Clock size={16} />
                Mark Under Review
              </button>

              <button
                type="button"
                className="ath-btn ath-btn-quiet ath-btn-block"
                disabled={!canTransitionTo("need_info")}
                onClick={() => triggerDecision("need_info")}
              >
                <HelpCircle size={16} />
                Request Additional Info
              </button>

              <button
                type="button"
                className="ath-btn ath-btn-danger ath-btn-block"
                disabled={!canTransitionTo("rejected")}
                onClick={() => triggerDecision("rejected")}
              >
                <XCircle size={16} />
                Reject Request
              </button>

              {req.status === "approved" && (
                <button
                  type="button"
                  className="ath-btn ath-btn-coral ath-btn-block"
                  style={{ marginTop: 6 }}
                  onClick={() => navigate("/admin/distributions")}
                >
                  <Package size={16} />
                  Assign Field Distribution
                </button>
              )}
            </div>
          </section>

          <section data-enter className="ath-card ath-card-flat ath-card-pad">
            <p className="ath-eyebrow">Audit Trail</p>
            <h2 className="ath-serif" style={{ fontSize: 22, margin: "4px 0 14px" }}>
              Decision History
            </h2>

            <div className="ath-feed">
              {req.decisionHistory.map((h) => (
                <div key={h.id} className="ath-feed-item">
                  <span className="ath-feed-dot">
                    <ShieldCheck size={14} color="#5B4BDB" />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{h.decision}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                      {h.previousStatus.replace("_", " ")} → {h.newStatus.replace("_", " ")} ·{" "}
                      {h.admin}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--ath-mute)" }}>{fullTime(h.at)}</div>
                    <p style={{ margin: "5px 0 0", fontSize: 12.5, lineHeight: 1.5, color: "var(--ath-ink-2)" }}>
                      {h.note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <DocumentViewer
        open={viewerIndex !== null}
        documents={viewableDocs}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
        onToggleVerify={(docId, nextVal) => actions.verifyAidDocument(req.id, docId, nextVal)}
      />

      <ConfirmDialog request={confirmReq} />
    </div>
  );
}
