import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import { useBeneficiary } from "../BeneficiaryStore";
import type { AidRequest } from "../../admin/types";

const REQUEST_LABELS: Record<AidRequest["status"], string> = {
  pending: "Submitted",
  in_review: "Under Review",
  need_info: "Information Needed",
  approved: "Approved",
  rejected: "Rejected",
  fulfilled: "Completed",
};

const REQUEST_TONES: Record<AidRequest["status"], string> = {
  pending: "pending",
  in_review: "in_review",
  need_info: "need_info",
  approved: "approved",
  rejected: "rejected",
  fulfilled: "completed",
};

export function BeneficiaryPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return <SectionHeader eyebrow={eyebrow} title={title} description={description} actions={actions} />;
}

export function BeneficiaryNotice({ children }: { children: ReactNode }) {
  return <div className="beneficiary-notice" role="note"><Info size={14} /><span>{children}</span></div>;
}

export function RequestStatus({ status }: { status: AidRequest["status"] }) {
  return <StatusPill status={REQUEST_TONES[status]} label={REQUEST_LABELS[status]} />;
}

export function requestStatusLabel(status: AidRequest["status"]) {
  return REQUEST_LABELS[status];
}

export function BeneficiaryToastRegion() {
  const { toast, dismissToast } = useBeneficiary();
  if (!toast) return null;
  const glyph = toast.tone === "success" ? "✓" : toast.tone === "error" ? "!" : "i";
  return <div className="ath-toasts" aria-live="polite" aria-atomic="true">
    <div className={`ath-toast ${toast.tone}`}><span className="beneficiary-toast-glyph">{glyph}</span><div><p className="ath-toast-title">{toast.title}</p>{toast.message && <p className="ath-toast-message">{toast.message}</p>}</div><button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss message">×</button></div>
  </div>;
}

export function formatBeneficiaryDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value || "Date unavailable"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatBeneficiaryDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value || "Date unavailable"
    : date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatBeneficiaryMoney(amount: number) {
  return `${amount.toLocaleString("en-US")} MAD`;
}
