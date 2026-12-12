import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Download, Printer, ShieldCheck, X } from "lucide-react";
import AtharLogo from "../../../components/ui/AtharLogo";
import { useAdmin } from "../../state/AdminStore";
import { downloadDonationReceiptPdf } from "../../services/pdfReceipt";
import type { DonationRecord } from "../../types";
import { fullTime, money } from "./primitives";

interface ReceiptPreviewProps {
  donation: DonationRecord | null;
  onClose: () => void;
}

export default function ReceiptPreview({ donation, onClose }: ReceiptPreviewProps) {
  const { state, actions } = useAdmin();
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!donation) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const ctx = gsap.context(() => {
        gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25 });
        gsap.fromTo(
          panelRef.current,
          { y: 24, scale: 0.96 },
          { y: 0, scale: 1, duration: 0.42, ease: "expo.out" },
        );
      });
      return () => {
        window.removeEventListener("keydown", onKey);
        ctx.revert();
      };
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [donation, onClose]);

  if (!donation) return null;

  const isCompleted = donation.status === "completed";
  const receiptNo = donation.receiptNumber ?? `RCP-${donation.reference}`;

  const handleDownload = () => {
    if (!isCompleted) return;
    downloadDonationReceiptPdf(donation, state.settings);
    actions.toast("success", "Receipt downloaded", `${receiptNo}.pdf saved locally.`);
  };

  return createPortal(
    <div
      ref={backdropRef}
      className="ath-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="ath-dialog"
        style={{ width: "min(680px, 100%)", padding: 0, overflow: "hidden" }}
        role="dialog"
        aria-modal="true"
        aria-label="Donation receipt preview"
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 24px",
            borderBottom: "1px solid var(--ath-line)",
            background: "var(--ath-surface-2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={18} color="#5B4BDB" aria-hidden="true" />
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>
              Official Receipt Preview · {receiptNo}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="ath-btn ath-btn-quiet ath-btn-sm"
              onClick={() => window.print()}
              disabled={!isCompleted}
            >
              <Printer size={14} aria-hidden="true" />
              Print
            </button>
            <button
              type="button"
              className="ath-btn ath-btn-coral ath-btn-sm"
              onClick={handleDownload}
              disabled={!isCompleted}
            >
              <Download size={14} aria-hidden="true" />
              Download PDF
            </button>
            <button
              type="button"
              className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
              onClick={onClose}
              aria-label="Close receipt preview"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Receipt document sheet */}
        <div style={{ padding: 24, maxHeight: "78vh", overflowY: "auto", background: "#f7f7fc" }}>
          <div
            style={{
              background: "#fff",
              borderRadius: 18,
              border: "1px solid var(--ath-line)",
              overflow: "hidden",
              boxShadow: "var(--ath-shadow-2)",
            }}
          >
            {/* Brand header */}
            <div
              style={{
                background: "#12102B",
                color: "#fff",
                padding: "24px 28px",
                borderBottom: "4px solid #FF6B4A",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <AtharLogo size={40} variant="light" />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "0.14em" }}>
                    ATHAR
                  </div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,.65)" }}>
                    {state.settings.platformName}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "#FF6B4A", fontWeight: 600 }}>
                  Donation Receipt
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>
                  {receiptNo}
                </div>
              </div>
            </div>

            <div style={{ padding: "26px 28px" }}>
              {/* Highlight amount */}
              <div
                style={{
                  background: "#f7f7fc",
                  border: "1px solid rgba(91,75,219,.16)",
                  borderRadius: 14,
                  padding: "18px 20px",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div>
                  <div className="ath-eyebrow">Verified Contribution</div>
                  <div className="ath-serif ath-tnum" style={{ fontSize: 36, marginTop: 4 }}>
                    {money(donation.amount)}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className={`ath-pill ${donation.status}`}>{donation.status}</span>
                  <div style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 6 }}>
                    Donation ID: {donation.reference}
                  </div>
                </div>
              </div>

              {/* Detail grid */}
              <dl
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: 16,
                  marginTop: 22,
                }}
              >
                <div>
                  <dt className="ath-label">Donor Name</dt>
                  <dd style={{ margin: "4px 0 0", fontSize: 14, fontWeight: 600 }}>{donation.donorName}</dd>
                </div>
                <div>
                  <dt className="ath-label">Donor Email</dt>
                  <dd style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--ath-ink-2)" }}>
                    {donation.donorEmail}
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Campaign Supported</dt>
                  <dd style={{ margin: "4px 0 0", fontSize: 14, fontWeight: 600 }}>
                    {donation.campaignTitle}
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Payment Method</dt>
                  <dd style={{ margin: "4px 0 0", fontSize: 13.5, textTransform: "uppercase" }}>
                    {donation.method}
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Transaction Reference</dt>
                  <dd style={{ margin: "4px 0 0", fontSize: 13, fontFamily: "monospace" }}>
                    {donation.transactionRef}
                  </dd>
                </div>
                <div>
                  <dt className="ath-label">Donation Date</dt>
                  <dd style={{ margin: "4px 0 0", fontSize: 13.5 }}>{fullTime(donation.date)}</dd>
                </div>
              </dl>

              {/* Thank you banner */}
              <div
                style={{
                  marginTop: 24,
                  padding: "16px 18px",
                  borderRadius: 14,
                  background: "var(--ath-coral-soft)",
                  border: "1px solid rgba(255,107,74,.28)",
                }}
              >
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: "#a83314" }}>
                  {state.settings.receiptThankYou}
                </p>
              </div>

              {/* Footer info */}
              <div
                style={{
                  marginTop: 20,
                  paddingTop: 16,
                  borderTop: "1px solid var(--ath-line)",
                  fontSize: 12,
                  color: "var(--ath-mute)",
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span>
                  {state.settings.hqAddress} · {state.settings.contactEmail} ·{" "}
                  {state.settings.contactPhone}
                </span>
                <span>Mock receipt preview</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
