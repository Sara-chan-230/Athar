import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  MapPin,
  Package,
  Plus,
  Truck,
  UserCheck,
} from "lucide-react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useAdmin } from "../state/AdminStore";
import type { Distribution, DistributionStatus } from "../types";
import {
  EmptyState,
  ProgressBar,
  SectionHeader,
  StatusPill,
  fullTime,
} from "../components/ui/primitives";
import Drawer from "../components/ui/Drawer";
import DocumentViewer, { type ViewableDocument } from "../components/ui/DocumentViewer";
import { useSectionReveal } from "../hooks/motion";
import { fetchAdminDistributionProof } from "../services/adminApi";

const DIST_TABS: Array<{ key: "all" | DistributionStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In Progress" },
  { key: "delivered", label: "Delivered" },
  { key: "issue", label: "Problem Reported" },
];

export default function DistributionsAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [perspective, setPerspective] = useState<"admin" | string>("admin");
  const [statusFilter, setStatusFilter] = useState<"all" | DistributionStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [proofUrl, setProofUrl] = useState<string>();
  const [loadingProof, setLoadingProof] = useState(false);

  // Create form state
  const [formReqId, setFormReqId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formRegion, setFormRegion] = useState("Marrakech-Safi");
  const [formLocation, setFormLocation] = useState("");
  const [formBeneficiary, setFormBeneficiary] = useState("");
  const [formItems, setFormItems] = useState("");
  const [formQty, setFormQty] = useState("100");
  const [formBenefCount, setFormBenefCount] = useState("100");
  const [formDate, setFormDate] = useState("2026-12-22");
  const [formDistributorId, setFormDistributorId] = useState("");

  // Note input inside drawer for problem/delivery confirmation
  const [statusNote, setStatusNote] = useState("");

  const distributors = useMemo(
    () => state.users.filter((u) => u.role === "distributor" && u.status === "active"),
    [state.users],
  );

  const approvedAidRequests = useMemo(
    () => state.aidRequests.filter((a) => a.status === "approved"),
    [state.aidRequests],
  );

  const filtered = useMemo(() => {
    return state.distributions.filter((d) => {
      if (perspective !== "admin" && d.distributorId !== perspective) return false;
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      return true;
    });
  }, [state.distributions, perspective, statusFilter]);

  const selected: Distribution | null = useMemo(
    () => state.distributions.find((d) => d.id === selectedId) ?? null,
    [state.distributions, selectedId],
  );

  useEffect(() => {
    if (proofUrl) return () => URL.revokeObjectURL(proofUrl);
    return undefined;
  }, [proofUrl]);

  const openProof = async () => {
    if (!selected?.proofId) return;
    setLoadingProof(true);
    try {
      setProofUrl(await fetchAdminDistributionProof(selected.id, selected.proofId));
    } catch (error) {
      actions.toast(
        "error",
        "Could not open delivery proof",
        error instanceof Error ? error.message : "The proof document could not be downloaded.",
      );
    } finally {
      setLoadingProof(false);
    }
  };

  const handleLinkApprovedRequest = (aidId: string) => {
    setFormReqId(aidId);
    const found = approvedAidRequests.find((a) => a.id === aidId);
    if (found) {
      setFormTitle(`Fulfillment for ${found.reference} — ${found.city}`);
      setFormLocation(found.address);
      setFormBeneficiary(found.beneficiary);
      setFormItems(found.requestedQuantity);
      setFormQty(String(found.affectedPeople));
      setFormBenefCount(String(found.household));
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const distUser = distributors.find((u) => u.id === formDistributorId);
    const linked = approvedAidRequests.find((a) => a.id === formReqId);
    actions.createDistribution({
      title: formTitle.trim(),
      region: formRegion,
      location: formLocation.trim(),
      campaignTitle: linked ? `Aid Request ${linked.reference}` : "Direct Humanitarian Dispatch",
      linkedRequestRef: linked?.reference,
      beneficiaryName: formBeneficiary.trim() || "Assigned Beneficiary Cohort",
      items: formItems.trim(),
      quantity: Math.max(1, Number(formQty) || 1),
      beneficiaries: Math.max(1, Number(formBenefCount) || 1),
      plannedFor: formDate,
      distributorId: distUser?.id,
      distributorName: distUser?.name ?? "Unassigned — awaiting distributor",
    });
    setCreateOpen(false);
    setFormTitle("");
    setFormItems("");
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Operations · Field Logistics"
        title="Distributions & Delivery Supervision"
        description="Coordinate parcel dispatches, assign active distributors, confirm handovers, and resolve checkpoint issues."
        actions={
          perspective === "admin" ? (
            <button type="button" className="ath-btn ath-btn-coral" onClick={() => setCreateOpen(true)}>
              <Plus size={16} />
              Schedule distribution
            </button>
          ) : undefined
        }
      />

      {/* Role perspective switcher + status filter */}
      <div
        data-enter
        className="ath-filter-toolbar"
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <UserCheck size={16} color="#5B4BDB" />
          <span className="ath-label">Visibility Mode:</span>
          <select
            className="ath-select"
            style={{ width: 250, height: 36 }}
            aria-label="Distribution visibility mode"
            value={perspective}
            onChange={(e) => setPerspective(e.target.value)}
          >
            <option value="admin">Administrator (All Distributions)</option>
            {distributors.map((dist) => (
              <option key={dist.id} value={dist.id}>
                Distributor View: {dist.name} (Assigned Only)
              </option>
            ))}
          </select>
        </div>

        <div className="ath-tabs" role="tablist" style={{ marginLeft: "auto" }}>
          {DIST_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.key}
              className={`ath-tab${statusFilter === t.key ? " is-active" : ""}`}
              onClick={() => setStatusFilter(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Distributions Grid */}
      {filtered.length === 0 ? (
        <div className="ath-card ath-card-flat">
          <EmptyState
            icon={<Package size={24} />}
            title="No distributions in this view"
            description={
              perspective === "admin"
                ? "Schedule a new distribution or clear active filters."
                : "No dispatches are currently assigned to this distributor."
            }
          />
        </div>
      ) : (
        <div
          data-enter
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
            gap: 18,
          }}
        >
          {filtered.map((d) => (
            <article key={d.id} className="ath-card ath-card-pad">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ fontFamily: "monospace", fontSize: 12.5, fontWeight: 600, color: "var(--ath-mute)" }}>
                  {d.reference} {d.linkedRequestRef ? `· ${d.linkedRequestRef}` : ""}
                </span>
                <StatusPill status={d.status} />
              </div>

              <h3 style={{ margin: "12px 0 4px", fontSize: 17 }}>{d.title}</h3>
              <div style={{ fontSize: 12.5, color: "var(--ath-mute)", display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span>
                  <MapPin size={12} style={{ display: "inline", marginRight: 3 }} />
                  {d.location}
                </span>
              </div>

              <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: "var(--ath-surface-2)", fontSize: 12.5 }}>
                <div>
                  <strong>Beneficiary:</strong> {d.beneficiaryName} ({d.beneficiaries} people)
                </div>
                <div style={{ marginTop: 3 }}>
                  <strong>Items:</strong> {d.items} ({d.quantity} units)
                </div>
                <div style={{ marginTop: 3 }}>
                  <strong>Distributor:</strong> {d.distributorName}
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                  <span>Delivery Progress</span>
                  <strong>{d.progressPct}%</strong>
                </div>
                <ProgressBar
                  value={d.progressPct}
                  tone={d.status === "issue" ? "coral" : d.status === "delivered" ? "success" : "majorelle"}
                  height={7}
                />
              </div>

              {d.status === "issue" && (d.reportedProblem || d.note) && (
                <div className="ath-protect" style={{ marginTop: 12, width: "100%" }}>
                  <AlertTriangle size={14} style={{ flex: "none" }} />
                  <span style={{ fontSize: 12 }}>{d.reportedProblem ?? d.note}</span>
                </div>
              )}

              <div style={{ marginTop: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "var(--ath-mute)" }}>Planned: {d.plannedFor}</span>
                <button
                  type="button"
                  className="ath-btn ath-btn-quiet ath-btn-sm"
                  onClick={() => {
                    setStatusNote("");
                    setProofUrl(undefined);
                    setSelectedId(d.id);
                  }}
                >
                  <Eye size={13} />
                  Supervise
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Distribution Detail Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => {
          setSelectedId(null);
          setProofUrl(undefined);
        }}
        labelledBy="dist-drawer-title"
      >
        {selected && (
          <div>
            <StatusPill status={selected.status} />
            <h2 id="dist-drawer-title" className="ath-serif" style={{ fontSize: 28, margin: "12px 0 4px" }}>
              {selected.title}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--ath-mute)" }}>
              {selected.reference} · {selected.region} · {selected.plannedFor}
            </p>

            <div className="ath-card ath-card-flat" style={{ padding: 16, marginTop: 16, background: "#fff" }}>
              <dl style={{ display: "grid", gap: 10, margin: 0 }}>
                <div>
                  <dt className="ath-label">Beneficiary / Cohort</dt>
                  <dd style={{ margin: "3px 0 0", fontSize: 14, fontWeight: 600 }}>
                    {selected.beneficiaryName} ({selected.beneficiaries} recipients)
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Location & Campaign</dt>
                  <dd style={{ margin: "3px 0 0", fontSize: 13.5 }}>
                    {selected.location} · {selected.campaignTitle}
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Items manifest</dt>
                  <dd style={{ margin: "3px 0 0", fontSize: 13.5 }}>
                    {selected.items} ({selected.quantity} units)
                  </dd>
                </div>
              </dl>
            </div>

            {perspective === "admin" && (
              <div style={{ marginTop: 18 }}>
                <label className="ath-label" style={{ display: "block", marginBottom: 6 }}>
                  Assign Field Distributor
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <select
                    className="ath-select"
                    value={selected.distributorId ?? ""}
                    onChange={(e) => {
                      const u = distributors.find((x) => x.id === e.target.value);
                      if (u) actions.assignDistributor(selected.id, u.id, u.name);
                    }}
                  >
                    <option value="">Select distributor…</option>
                    {distributors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.city})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div style={{ marginTop: 18 }}>
              <label className="ath-label" style={{ display: "block", marginBottom: 6 }}>
                Update Status / Field Note
              </label>
              <input
                className="ath-input"
                placeholder="Optional handover note or problem description…"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                style={{ marginBottom: 10 }}
              />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button
                  type="button"
                  className="ath-btn ath-btn-quiet ath-btn-sm"
                  onClick={() => actions.setDistributionStatus(selected.id, "in_progress", statusNote || "Dispatch en route")}
                >
                  <Truck size={13} />
                  In Progress
                </button>
                <button
                  type="button"
                  className="ath-btn ath-btn-primary ath-btn-sm"
                  onClick={() => actions.setDistributionStatus(selected.id, "delivered", statusNote || "Delivery confirmed")}
                >
                  <CheckCircle2 size={13} />
                  Confirm Delivered
                </button>
                <button
                  type="button"
                  className="ath-btn ath-btn-danger ath-btn-sm"
                  onClick={() => actions.setDistributionStatus(selected.id, "issue", statusNote || "Field issue reported")}
                >
                  <AlertTriangle size={13} />
                  Report Problem
                </button>
                {perspective === "admin" && (
                  <button
                    type="button"
                    className="ath-btn ath-btn-quiet ath-btn-sm"
                    onClick={() => actions.setDistributionStatus(selected.id, "cancelled", statusNote || "Cancelled by admin")}
                  >
                    Cancel Dispatch
                  </button>
                )}
              </div>
            </div>

            {selected.deliveryConfirmation && (
              <div className="ath-protect neutral" style={{ marginTop: 16, width: "100%" }}>
                <CheckCircle2 size={15} />
                <span>{selected.deliveryConfirmation}</span>
              </div>
            )}

            {selected.proofId && (
              <div style={{ marginTop: 16 }}>
                <div className="ath-label" style={{ marginBottom: 8 }}>Proof of Delivery</div>
                <button
                  type="button"
                  className="ath-btn ath-btn-primary ath-btn-sm"
                  disabled={loadingProof}
                  aria-label={loadingProof ? "Loading proof of delivery" : undefined}
                  onClick={() => void openProof()}
                >
                  {loadingProof ? <LoadingSpinner label="Loading proof of delivery" size="sm" /> : <><Download size={14} />{selected.proofName ?? "View delivery proof"}</>}
                </button>
                {selected.proofUploadedAt && (
                  <div style={{ marginTop: 6, color: "var(--ath-mute)", fontSize: 12 }}>
                    Uploaded {fullTime(selected.proofUploadedAt)}
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--ath-line)" }}>
              <div className="ath-label" style={{ marginBottom: 10 }}>
                Status Timeline
              </div>
              <div className="ath-feed">
                {selected.timeline.map((t) => (
                  <div key={t.id} className="ath-feed-item">
                    <span className="ath-feed-dot" style={{ width: 26, height: 26 }}>
                      <Package size={12} color="#5B4BDB" />
                    </span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{t.label}</div>
                      <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                        {fullTime(t.at)} · {t.by}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
      {selected && proofUrl && (
        <DocumentViewer
          open
          initialIndex={0}
          onClose={() => setProofUrl(undefined)}
          documents={[
            {
              id: selected.proofId ?? `proof-${selected.id}`,
              name: selected.proofName ?? `Proof-of-delivery-${selected.reference}`,
              docType: "Proof of Delivery",
              format: selected.proofMimeType === "application/pdf" ? "pdf" : "image",
              uploadedAt: selected.proofUploadedAt ?? selected.plannedFor,
              verified: selected.status === "verified",
              fileUrl: proofUrl,
              notes: `Delivery proof for ${selected.reference}.`,
            } satisfies ViewableDocument,
          ]}
        />
      )}

      {/* Schedule New Distribution Drawer */}
      <Drawer open={createOpen} onClose={() => setCreateOpen(false)} labelledBy="new-dist-title">
        <div className="ath-drawer-header">
          <h2 id="new-dist-title" className="ath-serif">
            Schedule Distribution
          </h2>
          <p>
            Link to an approved aid request or create a regional campaign shipment.
          </p>
        </div>

        <form className="ath-drawer-form" onSubmit={handleCreate}>
          <div className="ath-field">
            <label className="ath-label">Link Approved Aid Request (optional)</label>
            <select
              className="ath-select"
              value={formReqId}
              onChange={(e) => handleLinkApprovedRequest(e.target.value)}
            >
              <option value="">None (custom campaign batch)</option>
              {approvedAidRequests.map((req) => (
                <option key={req.id} value={req.id}>
                  {req.reference} — {req.beneficiary} ({req.city})
                </option>
              ))}
            </select>
          </div>

          <div className="ath-field">
            <label className="ath-label">Dispatch Title</label>
            <input
              className="ath-input"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Tailoring equipment handover — Al Haouz"
            />
          </div>

          <div className="ath-form-grid">
            <div className="ath-field">
              <label className="ath-label">Region</label>
              <input className="ath-input" value={formRegion} onChange={(e) => setFormRegion(e.target.value)} required />
            </div>
            <div className="ath-field">
              <label className="ath-label">Scheduled Date</label>
              <input type="date" className="ath-input" value={formDate} onChange={(e) => setFormDate(e.target.value)} required />
            </div>
          </div>

          <div className="ath-field">
            <label className="ath-label">Delivery Location</label>
            <input className="ath-input" required value={formLocation} onChange={(e) => setFormLocation(e.target.value)} placeholder="Street, douar, or hub address" />
          </div>

          <div className="ath-field">
            <label className="ath-label">Beneficiary / Recipient Name</label>
            <input className="ath-input" required value={formBeneficiary} onChange={(e) => setFormBeneficiary(e.target.value)} />
          </div>

          <div className="ath-field">
            <label className="ath-label">Items & Aid Details</label>
            <input className="ath-input" required value={formItems} onChange={(e) => setFormItems(e.target.value)} placeholder="e.g. Food baskets, winter coats" />
          </div>

          <div className="ath-form-grid">
            <div className="ath-field">
              <label className="ath-label">Item Quantity</label>
              <input type="number" min={1} className="ath-input" value={formQty} onChange={(e) => setFormQty(e.target.value)} />
            </div>
            <div className="ath-field">
              <label className="ath-label">Beneficiaries Count</label>
              <input type="number" min={1} className="ath-input" value={formBenefCount} onChange={(e) => setFormBenefCount(e.target.value)} />
            </div>
          </div>

          <div className="ath-field">
            <label className="ath-label">Assign Distributor</label>
            <select className="ath-select" value={formDistributorId} onChange={(e) => setFormDistributorId(e.target.value)}>
              <option value="">Assign later</option>
              {distributors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.city})
                </option>
              ))}
            </select>
          </div>

          <div className="ath-drawer-footer">
            <button type="button" className="ath-btn ath-btn-quiet" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="ath-btn ath-btn-coral">
              Schedule Distribution
            </button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
