import { useMemo, useRef, useState } from "react";
import { Download, Eye, FileText, RotateCcw, Search } from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import {
  downloadDemoDonationConfirmationPdf,
  downloadDonationReceiptPdf,
} from "../services/pdfReceipt";
import type { DonationRecord, DonationStatus } from "../types";
import {
  EmptyState,
  SectionHeader,
  StatusPill,
  fullTime,
  money,
  shortTime,
} from "../components/ui/primitives";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import Drawer from "../components/ui/Drawer";
import ReceiptPreview from "../components/ui/ReceiptPreview";
import { useSectionReveal } from "../hooks/motion";

export default function DonationsAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>("all");
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [minAmount, setMinAmount] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<DonationRecord | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minVal = minAmount ? Number(minAmount) : 0;
    return state.donations.filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (campaignFilter !== "all" && d.campaignId !== campaignFilter) return false;
      if (minVal > 0 && d.amount < minVal) return false;
      if (
        q &&
        !d.donorName.toLowerCase().includes(q) &&
        !d.reference.toLowerCase().includes(q) &&
        !d.campaignTitle.toLowerCase().includes(q) &&
        !d.transactionRef.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.donations, query, statusFilter, campaignFilter, minAmount]);

  const selected = useMemo(
    () => state.donations.find((d) => d.id === selectedId) ?? null,
    [state.donations, selectedId],
  );

  const totals = useMemo(() => {
    const completed = state.donations.filter((d) => d.status === "completed");
    return {
      completedSum: completed.reduce((s, d) => s + d.amount, 0),
      completedCount: completed.length,
      pendingCount: state.donations.filter((d) => d.status === "pending").length,
      refundedCount: state.donations.filter((d) => d.status === "refunded").length,
      demoCount: state.donations.filter((d) => d.status === "demo").length,
    };
  }, [state.donations]);

  const triggerRefund = (donation: DonationRecord) => {
    setConfirmReq({
      title: `Simulate refund for ${donation.reference}?`,
      message: `Records a refund for ${money(donation.amount)} from ${donation.donorName}. This records the administrative outcome; it does not initiate a payment-gateway transfer.`,
      confirmLabel: "Record simulated refund",
      tone: "danger",
      icon: "alert",
      reasonLabel: "Refund explanation",
      reasonPlaceholder: "State why this donation is being refunded…",
      reasonRequired: true,
      onConfirm: (reason) => {
        setConfirmReq(null);
        actions.refundDonation(donation.id, reason);
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Operations · Financial Ledger"
        title="Donations & PDF Receipts"
        description="Review the donation ledger and local academic-demo submissions. Demo records do not represent payments or transfers."
      />

      {/* Summary strip */}
      <div
        data-enter
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div className="ath-card ath-card-flat ath-card-pad">
          <div className="ath-kpi-label">Completed Volume</div>
          <div className="ath-serif ath-tnum" style={{ fontSize: 30, marginTop: 6 }}>
            {money(totals.completedSum)}
          </div>
        </div>
        <div className="ath-card ath-card-flat ath-card-pad">
          <div className="ath-kpi-label">Valid Receipts Ready</div>
          <div className="ath-serif ath-tnum" style={{ fontSize: 30, marginTop: 6, color: "#0e9f6e" }}>
            {totals.completedCount}
          </div>
        </div>
        <div className="ath-card ath-card-flat ath-card-pad">
          <div className="ath-kpi-label">Pending Clearing</div>
          <div className="ath-serif ath-tnum" style={{ fontSize: 30, marginTop: 6, color: "#d98324" }}>
            {totals.pendingCount}
          </div>
        </div>
        <div className="ath-card ath-card-flat ath-card-pad">
          <div className="ath-kpi-label">Refunded Records</div>
          <div className="ath-serif ath-tnum" style={{ fontSize: 30, marginTop: 6, color: "#e5484d" }}>
            {totals.refundedCount}
          </div>
        </div>
        <div className="ath-card ath-card-flat ath-card-pad">
          <div className="ath-kpi-label">Demo Submissions · Not Payments</div>
          <div className="ath-serif ath-tnum" style={{ fontSize: 30, marginTop: 6, color: "#5B4BDB" }}>
            {totals.demoCount}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div
        data-enter
        className="ath-card ath-card-flat ath-card-pad"
        style={{ marginBottom: 22, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}
      >
        <div className="ath-search">
          <Search size={15} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, donor, campaign, transaction ref…"
          />
        </div>

        <select
          className="ath-select"
          style={{ width: 220 }}
          value={campaignFilter}
          aria-label="Filter by campaign"
          onChange={(e) => setCampaignFilter(e.target.value)}
        >
          <option value="all">All campaigns</option>
          {Array.from(new Map([
            ...state.campaigns
            .filter((c) => c.kind === "financial")
            .map((c) => [c.id, c.title] as const),
            ...state.donations.map((donation) => [donation.campaignId, donation.campaignTitle] as const),
          ])).map(([id, title]) => (
            <option key={id} value={id}>{title}</option>
          ))}
        </select>

        <select
          className="ath-select"
          style={{ width: 150 }}
          value={statusFilter}
          aria-label="Filter by status"
          onChange={(e) => setStatusFilter(e.target.value as "all" | DonationStatus)}
        >
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
          <option value="demo">Demo mode · no payment</option>
        </select>

        <input
          type="number"
          className="ath-input"
          style={{ width: 150 }}
          min={0}
          placeholder="Min MAD…"
          value={minAmount}
          onChange={(e) => setMinAmount(e.target.value)}
        />
      </div>

      {/* Donations table */}
      <div data-enter className="ath-card ath-card-flat">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="No donations match your filters"
            description="Adjust the status, amount threshold, or search keywords."
          />
        ) : (
          <div className="ath-table-wrap">
            <table className="ath-table">
              <thead>
                <tr>
                  <th>Donation ID</th>
                  <th>Donor</th>
                  <th>Campaign</th>
                  <th>Amount</th>
                  <th>Method / type</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => {
                  const canReceipt = d.status === "completed" || d.status === "demo";
                  const isDemoRecord = d.status === "demo";
                  return (
                    <tr key={d.id}>
                      <td style={{ fontFamily: "monospace", fontSize: 12.5, fontWeight: 600 }}>
                        {d.reference}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.donorName}</div>
                        <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                          {d.donorEmail}
                        </div>
                      </td>
                      <td style={{ maxWidth: 230 }}>{d.campaignTitle}</td>
                      <td className="ath-num">{money(d.amount)}</td>
                      <td style={{ textTransform: "uppercase", fontSize: 11.5, fontWeight: 600 }}>
                        {isDemoRecord ? "DEMO MODE" : d.method}
                      </td>
                      <td style={{ color: "var(--ath-mute)", fontSize: 12.5 }}>
                        {shortTime(d.date)}
                      </td>
                      <td>
                        <StatusPill status={d.status} />
                      </td>
                      <td>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                          <button
                            type="button"
                            className="ath-btn ath-btn-quiet ath-btn-sm"
                            onClick={() => setSelectedId(d.id)}
                          >
                            <Eye size={13} aria-hidden="true" />
                            Details
                          </button>
                          <button
                            type="button"
                            className="ath-btn ath-btn-coral ath-btn-sm ath-btn-icon"
                            disabled={!canReceipt}
                            title={
                              d.status === "completed"
                                ? `Download PDF receipt (${d.receiptNumber})`
                                : isDemoRecord
                                  ? "Download academic demo confirmation"
                                  : "Valid receipts are only issued for completed donations"
                            }
                            aria-label={`Download ${isDemoRecord ? "demo confirmation" : "PDF receipt"} for ${d.reference}`}
                            onClick={() => {
                              if (isDemoRecord) {
                                downloadDemoDonationConfirmationPdf(d);
                              } else {
                                downloadDonationReceiptPdf(d, state.settings);
                              }
                              actions.toast(
                                "success",
                                isDemoRecord ? "Demo confirmation downloaded" : "PDF receipt downloaded",
                                isDemoRecord ? `${d.reference} confirmation saved.` : `${d.receiptNumber}.pdf saved.`,
                              );
                            }}
                          >
                            <Download size={14} />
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

      {/* Donation Detail Drawer */}
      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} labelledBy="don-drawer-title">
        {selected && (
          <div>
            <StatusPill status={selected.status} />
            <h2 id="don-drawer-title" className="ath-serif" style={{ fontSize: 32, margin: "12px 0 4px" }}>
              {money(selected.amount)}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--ath-mute)" }}>
              Donation {selected.reference} · {fullTime(selected.date)}
            </p>

            <div className="ath-card ath-card-flat" style={{ padding: 18, marginTop: 18, background: "#fff" }}>
              <dl style={{ display: "grid", gap: 12, margin: 0 }}>
                <div>
                  <dt className="ath-label">Donor</dt>
                  <dd style={{ margin: "3px 0 0", fontSize: 14, fontWeight: 600 }}>
                    {selected.donorName} ({selected.donorEmail})
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Campaign</dt>
                  <dd style={{ margin: "3px 0 0", fontSize: 14 }}>{selected.campaignTitle}</dd>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <dt className="ath-label">Payment Method</dt>
                    <dd style={{ margin: "3px 0 0", fontSize: 13.5, textTransform: "uppercase" }}>
                      {selected.status === "demo" ? "Not applicable — no payment was processed" : selected.method}
                    </dd>
                  </div>
                  <div>
                    <dt className="ath-label">Receipt Status</dt>
                    <dd style={{ margin: "3px 0 0", fontSize: 13.5, fontWeight: 600 }}>
                      {selected.status === "demo"
                        ? "Demo confirmation available"
                        : selected.status === "completed"
                        ? `Issued (${selected.receiptNumber})`
                        : "Unavailable (not completed)"}
                    </dd>
                  </div>
                </div>
                <div>
                  <dt className="ath-label">{selected.status === "demo" ? "Transaction" : "Transaction Reference"}</dt>
                  <dd style={{ margin: "3px 0 0", fontSize: 13, fontFamily: "monospace" }}>
                    {selected.status === "demo" ? "Not applicable — demo only" : selected.transactionRef}
                  </dd>
                </div>
                {selected.message && (
                  <div>
                    <dt className="ath-label">Donor message</dt>
                    <dd style={{ margin: "3px 0 0", fontSize: 13.5 }}>{selected.message}</dd>
                  </div>
                )}
              </dl>
            </div>

            {selected.status === "demo" && (
              <p className="ath-protect" style={{ marginTop: 16, width: "100%" }}>
                Academic demonstration only. No real payment was collected or transferred.
              </p>
            )}

            {selected.status === "refunded" && selected.refundReason && (
              <div className="ath-protect" style={{ marginTop: 16, width: "100%" }}>
                <RotateCcw size={15} style={{ flex: "none" }} />
                <div>
                  <div style={{ fontWeight: 700 }}>Refund Recorded (Simulated)</div>
                  <div style={{ fontWeight: 400 }}>{selected.refundReason}</div>
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
              <button
                type="button"
                className="ath-btn ath-btn-primary"
                disabled={selected.status !== "completed"}
                onClick={() => setReceiptTarget(selected)}
              >
                <FileText size={15} />
                Preview PDF Receipt
              </button>
              <button
                type="button"
                className="ath-btn ath-btn-coral"
                disabled={selected.status !== "completed" && selected.status !== "demo"}
                onClick={() => {
                  if (selected.status === "demo") {
                    downloadDemoDonationConfirmationPdf(selected);
                    actions.toast("success", "Demo confirmation downloaded", `${selected.reference} confirmation saved.`);
                  } else {
                    downloadDonationReceiptPdf(selected, state.settings);
                    actions.toast("success", "PDF downloaded", `${selected.receiptNumber}.pdf`);
                  }
                }}
              >
                <Download size={15} />
                {selected.status === "demo" ? "Download demo confirmation" : "Download PDF"}
              </button>
              {selected.status === "completed" && (
                <button
                  type="button"
                  className="ath-btn ath-btn-quiet"
                  style={{ color: "#e5484d", borderColor: "rgba(229,72,77,.35)" }}
                  onClick={() => triggerRefund(selected)}
                >
                  <RotateCcw size={14} />
                  Simulate Refund
                </button>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ReceiptPreview donation={receiptTarget} onClose={() => setReceiptTarget(null)} />
      <ConfirmDialog request={confirmReq} />
    </div>
  );
}
