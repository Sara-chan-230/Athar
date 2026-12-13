import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export interface ViewableDocument {
  id: string;
  name: string;
  docType: string;
  format: "pdf" | "image";
  uploadedAt: string;
  size?: string;
  verified: boolean;
  previewUrl?: string;
  fileUrl?: string;
  notes: string;
}

interface DocumentViewerProps {
  documents: ViewableDocument[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
  onToggleVerify?: (docId: string, nextVerified: boolean) => void;
}

export default function DocumentViewer({
  documents,
  initialIndex,
  open,
  onClose,
  onToggleVerify,
}: DocumentViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setIndex(initialIndex);
    setZoom(1);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(documents.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, documents.length, onClose]);

  if (!open || documents.length === 0) return null;

  const doc = documents[index] ?? documents[0];

  const handleDownloadMock = () => {
    if (doc.fileUrl) {
      const link = document.createElement("a");
      link.href = doc.fileUrl;
      link.download = doc.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }
    const content = [
      `ATHAR SUPPORTING DOCUMENT (PROTOTYPE PREVIEW)`,
      `File Name: ${doc.name}`,
      `Document Type: ${doc.docType}`,
      `Format: ${doc.format.toUpperCase()}`,
      `Uploaded: ${doc.uploadedAt}`,
      `Verified: ${doc.verified ? "Yes" : "Pending"}`,
      `Notes: ${doc.notes}`,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.name.replace(/\.(pdf|jpg|png)$/i, "") + "-preview.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return createPortal(
    <div
      className="ath-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ath-dialog"
        style={{ width: "min(860px, 100%)", padding: 0, overflow: "hidden" }}
        role="dialog"
        aria-modal="true"
        aria-label={`Document viewer: ${doc.name}`}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "14px 20px",
            background: "#12102B",
            color: "#fff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            {doc.format === "pdf" ? (
              <FileText size={18} color="#FF6B4A" aria-hidden="true" />
            ) : (
              <ImageIcon size={18} color="#8b7bff" aria-hidden="true" />
            )}
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13.5,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {doc.name}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,.65)" }}>
                {doc.docType} · {doc.format.toUpperCase()} {doc.size ? `· ${doc.size}` : ""}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              className="ath-btn ath-btn-light ath-btn-sm ath-btn-icon"
              onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
              aria-label="Zoom out"
            >
              <ZoomOut size={14} aria-hidden="true" />
            </button>
            <span style={{ fontSize: 12, minWidth: 42, textAlign: "center" }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              className="ath-btn ath-btn-light ath-btn-sm ath-btn-icon"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))}
              aria-label="Zoom in"
            >
              <ZoomIn size={14} aria-hidden="true" />
            </button>

            {onToggleVerify && (
              <button
                type="button"
                className="ath-btn ath-btn-coral ath-btn-sm"
                onClick={() => onToggleVerify(doc.id, !doc.verified)}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {doc.verified ? "Verified" : "Mark verified"}
              </button>
            )}

            <button
              type="button"
              className="ath-btn ath-btn-light ath-btn-sm"
              onClick={handleDownloadMock}
            >
              <Download size={14} aria-hidden="true" />
              Download
            </button>

            <button
              type="button"
              className="ath-btn ath-btn-light ath-btn-sm ath-btn-icon"
              onClick={onClose}
              aria-label="Close document viewer"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Preview viewport */}
        <div
          style={{
            background: "#eceaf4",
            height: "54vh",
            overflow: "auto",
            display: "grid",
            placeItems: "center",
            padding: 24,
          }}
        >
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "center center",
              transition: "transform 0.2s ease",
              maxWidth: 600,
              width: "100%",
            }}
          >
            {doc.format === "pdf" && doc.fileUrl ? (
              <iframe
                src={doc.fileUrl}
                title={doc.name}
                style={{ width: "100%", height: "48vh", border: 0, borderRadius: 10, background: "#fff" }}
              />
            ) : doc.format === "image" && doc.fileUrl ? (
              <div
                style={{
                  borderRadius: 14,
                  overflow: "hidden",
                  background: "#fff",
                  padding: 8,
                  boxShadow: "var(--ath-shadow-3)",
                }}
              >
                <img
                  src={doc.fileUrl}
                  alt={doc.name}
                  style={{ width: "100%", height: "auto", maxHeight: "44vh", objectFit: "cover", borderRadius: 10 }}
                />
              </div>
            ) : (
              <div
                style={{
                  background: "#fff",
                  borderRadius: 14,
                  padding: 28,
                  boxShadow: "var(--ath-shadow-3)",
                  border: "1px solid var(--ath-line)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #5B4BDB", paddingBottom: 14 }}>
                  <div>
                    <div className="ath-eyebrow">Submitted {doc.docType} Document</div>
                    <h3 style={{ margin: "6px 0 0", fontSize: 18 }}>{doc.name}</h3>
                  </div>
                  <span className={`ath-pill ${doc.verified ? "verified" : "pending"}`}>
                    {doc.verified ? "Verified" : "Unchecked"}
                  </span>
                </div>

                <div style={{ marginTop: 18, fontSize: 14, lineHeight: 1.7, color: "var(--ath-ink-2)" }}>
                  <p style={{ margin: 0 }}>{doc.notes}</p>
                </div>

                <div
                  style={{
                    marginTop: 22,
                    padding: 14,
                    borderRadius: 10,
                    background: "var(--ath-surface-2)",
                    border: "1px dashed var(--ath-line-strong)",
                    fontSize: 12,
                    color: "var(--ath-mute)",
                  }}
                >
                  Mock PDF Document Sheet · Uploaded {new Date(doc.uploadedAt).toLocaleString("en-GB")}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer nav */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 20px",
            background: "#fff",
            borderTop: "1px solid var(--ath-line)",
          }}
        >
          <span style={{ fontSize: 12.5, color: "var(--ath-mute)" }}>
            Attachment {index + 1} of {documents.length} · {doc.notes}
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="ath-btn ath-btn-quiet ath-btn-sm"
              onClick={() => {
                setIndex((i) => Math.max(0, i - 1));
                setZoom(1);
              }}
              disabled={index === 0}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              className="ath-btn ath-btn-quiet ath-btn-sm"
              onClick={() => {
                setIndex((i) => Math.min(documents.length - 1, i + 1));
                setZoom(1);
              }}
              disabled={index === documents.length - 1}
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
