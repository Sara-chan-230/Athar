import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CircleDollarSign, Download, FileText, Search } from "lucide-react";
import { EmptyState, StatusPill } from "../../admin/components/ui/primitives";
import { DEFAULT_PLATFORM_SETTINGS } from "../../admin/state/AdminStore";
import {
  downloadDemoDonationConfirmationPdf,
  downloadDonationReceiptPdf,
} from "../../admin/services/pdfReceipt";
import type { DonationRecord } from "../../admin/types";
import { useHelper } from "../HelperStore";
import { formatDateTime, formatMoney, HelperModal, HelperPageHeader, PrototypeNotice } from "../components/HelperPageParts";

const PAGE_SIZE = 6;

export default function HelperDonationsPage() {
  const { donations, notify } = useHelper();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DonationRecord | null>(null);
  const filtered = useMemo(() => donations.filter((item) => {
    const matchesText = `${item.campaignTitle} ${item.reference} ${item.method}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesText && (status === "all" || item.status === status);
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [donations, query, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const downloadReceipt = () => {
    if (selected?.status === "demo") {
      downloadDemoDonationConfirmationPdf(selected);
      notify("success", "Demo confirmation downloaded", `${selected.reference} confirmation saved locally.`);
      return;
    }
    if (!selected?.receiptIssued || selected.status !== "completed") return;
    downloadDonationReceiptPdf(selected, DEFAULT_PLATFORM_SETTINGS);
    notify("success", "Receipt downloaded", `${selected.receiptNumber ?? `RCP-${selected.reference}`}.pdf saved locally.`);
  };

  return <div className="helper-page">
    <HelperPageHeader eyebrow="MY CONTRIBUTIONS" title="My Donations" description="Review your donation history and demo confirmations. Demo submissions do not represent payments or transfers." />
    <PrototypeNotice />
    {donations.length > 0 ? <>
      <section data-enter className="ath-card ath-card-flat helper-data-card">
        <div className="helper-table-toolbar">
          <label className="helper-filter-search"><Search size={15} /><input className="ath-input" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search by campaign or reference" aria-label="Search donations" /></label>
          <label className="helper-filter-select"><span>Record status</span><select className="ath-input" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All statuses</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="refunded">Refunded</option><option value="failed">Failed</option><option value="demo">Demo mode · no payment</option></select></label>
        </div>
        {visible.length ? <div className="ath-table-wrap">
          <table className="ath-table helper-donations-table">
            <thead><tr><th>Campaign</th><th>Donation date</th><th>Amount</th><th>Record type</th><th>Status</th><th>Details</th></tr></thead>
            <tbody>{visible.map((item) => <tr key={item.id}>
              <td><strong className="helper-table-primary">{item.campaignTitle}</strong><small className="helper-table-secondary">{item.reference}</small></td>
              <td>{formatDateTime(item.date)}</td>
              <td><strong>{formatMoney(item.amount, item.currency)}</strong></td>
              <td className="helper-method">{item.status === "demo" ? "Demo record" : item.method.replace("_", " ")}</td>
              <td><StatusPill status={item.status} /></td>
              <td><button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setSelected(item)}><FileText size={14} /> {item.status === "demo" ? "View confirmation" : item.receiptIssued ? "Preview receipt" : "View details"}</button></td>
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState icon={<Search size={21} />} title="No donations match those filters" description="Try a different search term or payment status." action={<button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => { setQuery(""); setStatus("all"); }}>Clear filters</button>} />}
        <div className="helper-table-footer"><span>{filtered.length ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)} of ${filtered.length} donations` : "No results"}</span><div><button type="button" className="ath-btn ath-btn-quiet ath-btn-icon" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} aria-label="Previous page"><ArrowLeft size={14} /></button><span>Page {currentPage} of {pages}</span><button type="button" className="ath-btn ath-btn-quiet ath-btn-icon" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)} aria-label="Next page"><ArrowRight size={14} /></button></div></div>
      </section>
    </> : <section data-enter className="ath-card ath-card-pad"><EmptyState icon={<CircleDollarSign size={22} />} title="No donations recorded yet" description="When a donation is linked to your account, you’ll find its campaign, payment status, and receipt details here." /></section>}
    {selected && <HelperModal title={selected.status === "demo" ? "Demo donation confirmation" : selected.receiptIssued ? "Donation receipt preview" : "Donation details"} description={selected.campaignTitle} icon={<CircleDollarSign size={22} />} onClose={() => setSelected(null)}>
      {selected.status === "demo" ? <>
        <article className="helper-receipt-preview" aria-label="Demo donation confirmation">
          <header className="helper-receipt-header">
            <div><strong>ATHAR</strong><span>Academic demonstration</span></div>
            <div><span>Demo reference</span><strong>{selected.reference}</strong></div>
          </header>
          <div className="helper-receipt-content">
            <div className="helper-receipt-total"><span>Demo donation amount</span><strong>{formatMoney(selected.amount, selected.currency)}</strong></div>
            <div className="helper-detail-list">
              <div><span>Donor</span><strong>{selected.isAnonymous ? "Anonymous" : selected.donorName}</strong></div>
              <div><span>Campaign</span><strong>{selected.campaignTitle}</strong></div>
              <div><span>Status</span><strong>Demo Donation – No Payment Processed</strong></div>
              <div><span>Submission date</span><strong>{formatDateTime(selected.date)}</strong></div>
            </div>
            <p className="helper-modal-note">This local demo record did not collect, process, or transfer real money. This is not an official tax receipt or proof of a financial transaction.</p>
          </div>
        </article>
        <div className="ath-dialog-actions">
          <button type="button" className="ath-btn ath-btn-quiet" onClick={() => setSelected(null)}>Close</button>
          <button type="button" className="ath-btn ath-btn-coral" onClick={downloadReceipt}><Download size={14} /> Download demo confirmation</button>
        </div>
      </> : selected.receiptIssued && selected.status === "completed" ? <>
        <article className="helper-receipt-preview" aria-label="Donation receipt preview">
          <header className="helper-receipt-header">
            <div><strong>ATHAR</strong><span>{DEFAULT_PLATFORM_SETTINGS.platformName}</span></div>
            <div><span>Donation receipt</span><strong>{selected.receiptNumber ?? `RCP-${selected.reference}`}</strong></div>
          </header>
          <div className="helper-receipt-content">
            <div className="helper-receipt-total"><span>Verified contribution</span><strong>{formatMoney(selected.amount, selected.currency)}</strong></div>
            <div className="helper-detail-list">
              <div><span>Donor</span><strong>{selected.donorName}</strong></div>
              <div><span>Email</span><strong>{selected.donorEmail}</strong></div>
              <div><span>Campaign</span><strong>{selected.campaignTitle}</strong></div>
              <div><span>Payment method</span><strong>{selected.method.replace("_", " ")}</strong></div>
              <div><span>Transaction reference</span><strong>{selected.transactionRef}</strong></div>
              <div><span>Donation date</span><strong>{formatDateTime(selected.date)}</strong></div>
            </div>
            <p className="helper-receipt-thanks">{DEFAULT_PLATFORM_SETTINGS.receiptThankYou}</p>
            <p className="helper-receipt-contact">{DEFAULT_PLATFORM_SETTINGS.hqAddress}<br />{DEFAULT_PLATFORM_SETTINGS.contactEmail} · {DEFAULT_PLATFORM_SETTINGS.contactPhone}</p>
          </div>
        </article>
        <p className="helper-modal-note">This local preview is generated from the donation record. The PDF download is a prototype receipt.</p>
        <div className="ath-dialog-actions">
          <button type="button" className="ath-btn ath-btn-quiet" onClick={() => setSelected(null)}>Close</button>
          <button type="button" className="ath-btn ath-btn-coral" onClick={downloadReceipt}><Download size={14} /> Download PDF</button>
        </div>
      </> : <>
        <div className="helper-detail-list">
          <div><span>Amount</span><strong>{formatMoney(selected.amount, selected.currency)}</strong></div>
          <div><span>Record status</span><StatusPill status={selected.status} /></div>
          <div><span>Record type</span><strong>{selected.method.replace("_", " ")}</strong></div>
          <div><span>Date</span><strong>{formatDateTime(selected.date)}</strong></div>
          <div><span>Reference</span><strong>{selected.reference}</strong></div>
          {selected.refundedAt && <div><span>Refund date</span><strong>{formatDateTime(selected.refundedAt)}</strong></div>}
          {selected.refundReason && <div><span>Refund reason</span><strong>{selected.refundReason}</strong></div>}
        </div>
        <p className="helper-modal-note">A payment receipt is available only for completed donation records.</p>
        <div className="ath-dialog-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={() => setSelected(null)}>Close</button></div>
      </>}
    </HelperModal>}
  </div>;
}
