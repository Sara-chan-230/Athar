import { useEffect, useMemo, useState } from "react";
import { Download, Eye, Search } from "lucide-react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import Drawer from "../../admin/components/ui/Drawer";
import { useDistributor } from "../DistributorStore";
import type { DistributorDistribution } from "../types";
import DocumentViewer, { type ViewableDocument } from "../../admin/components/ui/DocumentViewer";

export default function DeliveryHistoryPage() {
  const { distributions, fetchProofUrl, toast } = useDistributor();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<DistributorDistribution | null>(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [proofUrl, setProofUrl] = useState<string | undefined>();
  const [loadingProof, setLoadingProof] = useState(false);

  useEffect(() => () => {
    if (proofUrl) URL.revokeObjectURL(proofUrl);
  }, [proofUrl]);

  const openProof = async () => {
    if (!selected?.proofId) return;
    setLoadingProof(true);
    try {
      setProofUrl(await fetchProofUrl(selected.id, selected.proofId));
      setProofOpen(true);
    } catch (error) {
      toast("error", "Could not open proof", error instanceof Error ? error.message : "The proof file could not be downloaded.");
    } finally {
      setLoadingProof(false);
    }
  };
  const history = useMemo(() => {
    const q = query.trim().toLowerCase();
    return distributions.filter((item) =>
      item.status === "completed" &&
      (!q || `${item.reference} ${item.title} ${item.city}`.toLowerCase().includes(q)),
    );
  }, [distributions, query]);

  return (
    <div>
      <SectionHeader eyebrow="My Work · Completed" title="Delivery History" description="Review validated deliveries and proof of delivery without modifying completed records." />
      <div className="ath-filter-toolbar">
        <div className="ath-search" style={{ marginLeft: 0, maxWidth: 420 }}>
          <Search size={15} />
          <input className="ath-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search completed deliveries" />
        </div>
      </div>
      <div className="ath-card ath-card-flat" style={{ overflow: "hidden" }}>
        <div className="ath-table-wrap">
          <table className="ath-table">
            <thead><tr><th>Reference</th><th>Delivery</th><th>Location</th><th>Completed</th><th>Validation</th><th></th></tr></thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td><span className="ath-tag neutral">{item.reference}</span></td>
                  <td><strong>{item.title}</strong><div style={{ fontSize: 11.5, color: "var(--ath-mute)", marginTop: 3 }}>{item.items.reduce((sum, entry) => sum + entry.delivered, 0)} units delivered</div></td>
                  <td>{item.city}<div style={{ fontSize: 11.5, color: "var(--ath-mute)", marginTop: 3 }}>{item.location}</div></td>
                  <td>{new Date(item.scheduledAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</td>
                  <td><StatusPill status={item.validationStatus === "validated" ? "approved" : "pending"} label={item.validationStatus === "validated" ? "Validated" : "Pending"} /></td>
                  <td style={{ textAlign: "right" }}><button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setSelected(item)}><Eye size={13} /> View record</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} labelledBy="history-detail-title">
        {selected && (
          <div>
            <span className="ath-tag neutral">{selected.reference}</span>
            <h2 id="history-detail-title" className="ath-serif" style={{ fontSize: 22, margin: "10px 0 4px" }}>{selected.title}</h2>
            <p style={{ margin: 0, color: "var(--ath-mute)", fontSize: 13 }}>{selected.location}</p>
            <div className="distributor-detail-section" style={{ marginTop: 16 }}>
              <h3>Delivered quantities</h3>
              <div className="distributor-manifest">
                {selected.items.map((item) => (
                  <div key={item.id} className="distributor-manifest-row">
                    <div><strong>{item.name}</strong><span>{item.unit}</span></div>
                    <span>{item.delivered} / {item.expected}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button type="button" className="ath-btn ath-btn-primary" disabled={!selected.proofId || loadingProof} aria-label={loadingProof ? "Loading proof of delivery" : undefined} onClick={() => void openProof()}>
                {loadingProof ? <LoadingSpinner label="Loading proof of delivery" size="sm" /> : <><Download size={14} /> Open proof</>}
              </button>
            </div>
          </div>
        )}
      </Drawer>
      {selected && (
        <DocumentViewer
          open={proofOpen}
          initialIndex={0}
          onClose={() => setProofOpen(false)}
          documents={[
            {
              id: `proof-${selected.id}`,
              name: selected.proofName ?? `Proof-of-delivery-${selected.reference}`,
              docType: "Proof of Delivery",
              format: selected.proofMimeType === "application/pdf" ? "pdf" : "image",
              uploadedAt: selected.scheduledAt,
              size: undefined,
              verified: selected.validationStatus === "validated",
              fileUrl: proofUrl,
              notes: `Delivered quantities and signed handover record for ${selected.reference}.`,
            } satisfies ViewableDocument,
          ]}
        />
      )}
    </div>
  );
}
