import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, PackageCheck, Search } from "lucide-react";
import { SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import Drawer from "../../admin/components/ui/Drawer";
import ConfirmDialog, { type ConfirmRequest } from "../../admin/components/ui/ConfirmDialog";
import { useDistributor } from "../DistributorStore";
import type { DeliveryStatus } from "../types";

const FILTERS: Array<{ key: "all" | DeliveryStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "awaiting_pickup", label: "Awaiting Pickup" },
  { key: "in_progress", label: "In Progress" },
  { key: "awaiting_validation", label: "Awaiting Validation" },
  { key: "completed", label: "Completed" },
  { key: "issue", label: "Issues" },
];

export default function MyDistributionsPage() {
  const { distributions, updateStatus, updateDeliveredQuantity, confirmDelivery, reportIssue, toast } = useDistributor();
  const [filter, setFilter] = useState<"all" | DeliveryStatus>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"date" | "title" | "progress">("date");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [proofName, setProofName] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const selected = distributions.find((item) => item.id === selectedId) ?? null;
  const filtered = useMemo(() => {
    const list = distributions.filter((item) => {
      if (filter !== "all" && item.status !== filter) return false;
      const q = query.trim().toLowerCase();
      return !q || `${item.reference} ${item.title} ${item.city}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : sort === "progress"
          ? b.progress - a.progress
          : a.scheduledAt.localeCompare(b.scheduledAt),
    );
  }, [distributions, filter, query, sort]);

  const confirmDeliveryAction = () => {
    if (!selected || !confirmed) return;
    setConfirm({
      title: `Confirm delivery for ${selected.reference}?`,
      message: "The delivery will remain pending until an administrator validates the submitted proof and quantities.",
      confirmLabel: "Confirm Delivery",
      tone: "primary",
      reasonLabel: "Delivery notes",
      reasonPlaceholder: "Optional handover notes",
      onConfirm: (note) => {
        confirmDelivery(selected.id, note, proofName);
        setConfirm(null);
        toast("success", "Delivery submitted", `${selected.reference} is awaiting administrator validation.`);
      },
      onCancel: () => setConfirm(null),
    });
  };

  const openIssueDialog = () => {
    if (!selected) return;
    setConfirm({
      title: `Report an issue for ${selected.reference}?`,
      message: "The report will be sent to the administrator. The distribution status will be marked as an issue.",
      confirmLabel: "Submit Report",
      tone: "danger",
      reasonLabel: "Issue description",
      reasonPlaceholder: "Describe the route, quantity, access or recipient issue…",
      reasonRequired: true,
      onConfirm: (reason) => {
        reportIssue(selected.id, reason);
        setConfirm(null);
        toast("success", "Issue report submitted", `${selected.reference} was marked as an issue.`);
      },
      onCancel: () => setConfirm(null),
    });
  };

  return (
    <div>
      <SectionHeader
        eyebrow="My Work · Field Operations"
        title="My Distributions"
        description="View assigned deliveries, update permitted stages, and submit proof for administrator validation."
      />
      <div className="ath-filter-toolbar">
        <div className="ath-tabs" role="tablist" aria-label="Distribution status">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              className={`ath-tab${filter === item.key ? " is-active" : ""}`}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="ath-search">
          <Search size={15} />
          <input className="ath-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference, title or city" />
        </div>
        <select className="ath-select" value={sort} onChange={(event) => setSort(event.target.value as "date" | "title" | "progress")} aria-label="Sort distributions">
          <option value="date">Soonest first</option>
          <option value="title">Title A–Z</option>
          <option value="progress">Highest progress</option>
        </select>
      </div>

      <div className="distributor-list">
        {filtered.map((item) => (
          <article key={item.id} className="distributor-list-row" data-enter>
            <div className="distributor-list-main">
              <span className="ath-tag neutral">{item.reference}</span>
              <strong>{item.title}</strong>
              <span>{item.city} · {item.location}</span>
            </div>
            <div className="distributor-list-meta">
              <span>{new Date(item.scheduledAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
              <StatusPill status={item.status} />
            </div>
            <div className={`distributor-progress ${item.status}`}><span style={{ width: `${item.progress}%` }} /></div>
            <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setSelectedId(item.id)}>
              <Eye size={13} /> View details
            </button>
          </article>
        ))}
        {filtered.length === 0 && (
          <div className="ath-card ath-card-flat" style={{ padding: 30, textAlign: "center", color: "var(--ath-mute)" }}>No distributions match these filters.</div>
        )}
      </div>

      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} labelledBy="dist-detail-title">
        {selected && (
          <div className="distributor-detail">
            <div className="distributor-detail-header">
              <StatusPill status={selected.status} />
              <span className="ath-tag neutral">{selected.reference}</span>
              <h2 id="dist-detail-title">{selected.title}</h2>
              <p>{selected.linked}: {selected.campaignTitle ?? selected.aidRequestRef}</p>
            </div>
            <section className="distributor-detail-section">
              <h3>Delivery overview</h3>
              <dl>
                <div><dt>Scheduled</dt><dd>{new Date(selected.scheduledAt).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</dd></div>
                <div><dt>Location</dt><dd>{selected.location}</dd></div>
                <div><dt>Recipient</dt><dd>{selected.recipient}</dd></div>
                <div><dt>Distributor</dt><dd>Karim Zemmouri</dd></div>
              </dl>
            </section>
            <section className="distributor-detail-section">
              <h3>Items manifest</h3>
              <div className="distributor-manifest">
                {selected.items.map((item) => (
                  <div key={item.id} className="distributor-manifest-row">
                    <div><strong>{item.name}</strong><span>{item.unit}</span></div>
                    <span>{item.expected} expected</span>
                    <input
                      className="ath-input"
                      type="number"
                      min={0}
                      max={item.expected}
                      value={item.delivered}
                      disabled={selected.status === "completed" || selected.status === "awaiting_validation"}
                      onChange={(event) => updateDeliveredQuantity(selected.id, item.id, Number(event.target.value))}
                      aria-label={`Delivered quantity for ${item.name}`}
                    />
                  </div>
                ))}
              </div>
            </section>
            <section className="distributor-detail-section">
              <h3>Delivery workflow</h3>
              <div className="distributor-timeline">
                {selected.timeline.map((step) => (
                  <div key={step.id} className={step.completed ? "completed" : ""}>
                    <span>{step.completed ? <CheckCircle2 size={13} /> : <span />}</span>
                    <div><strong>{step.label}</strong>{step.at && <small>{step.at}</small>}</div>
                  </div>
                ))}
              </div>
            </section>
            {selected.status === "in_progress" && (
              <section className="distributor-detail-section">
                <h3>Proof of delivery</h3>
                <input type="file" accept="image/*,application/pdf" className="ath-input ath-file-input" onChange={(event) => setProofName(event.target.files?.[0]?.name ?? "")} />
                <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, fontSize: 12.5 }}>
                  <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                  Quantities and delivery details are confirmed
                </label>
              </section>
            )}
            <div className="distributor-detail-actions">
              {selected.status === "awaiting_pickup" && (
                <button type="button" className="ath-btn ath-btn-primary" onClick={() => {
                  updateStatus(selected.id, "picked_up", "Assignment accepted and dispatch prepared");
                  toast("success", "Assignment accepted", `${selected.reference} was marked as picked up.`);
                }}>Accept & Mark Picked Up</button>
              )}
              {selected.status === "picked_up" && (
                <button type="button" className="ath-btn ath-btn-primary" onClick={() => {
                  updateStatus(selected.id, "in_progress", "Delivery started");
                  toast("success", "Delivery started", `${selected.reference} is now in progress.`);
                }}>Start Delivery</button>
              )}
              {selected.status === "in_progress" && (
                <button type="button" className="ath-btn ath-btn-primary" disabled={!confirmed} onClick={confirmDeliveryAction}>
                  <PackageCheck size={15} /> Confirm Delivery
                </button>
              )}
              {selected.status !== "completed" && selected.status !== "awaiting_validation" && (
                <button type="button" className="ath-btn ath-btn-quiet" onClick={openIssueDialog}><AlertTriangle size={15} /> Report issue</button>
              )}
            </div>
          </div>
        )}
      </Drawer>
      <ConfirmDialog request={confirm} />
    </div>
  );
}
