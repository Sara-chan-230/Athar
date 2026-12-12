import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Archive, Lock, ShieldAlert, X } from "lucide-react";

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: "danger" | "primary" | "neutral";
  /** When set, a written administrative explanation is mandatory. */
  reasonLabel?: string;
  reasonPlaceholder?: string;
  reasonRequired?: boolean;
  reasonHint?: string;
  /** Protected-by-history banner (campaign integrity rules). */
  protectionNotice?: string;
  icon?: "lock" | "archive" | "alert";
  onConfirm: (note: string) => void;
  onCancel: () => void;
}

interface ConfirmDialogProps {
  request: ConfirmRequest | null;
}

const ICONS = {
  lock: Lock,
  archive: Archive,
  alert: ShieldAlert,
};

/**
 * Premium confirmation dialog used for every destructive or final campaign
 * operation (delete / close / cancel / archive / restore / publish).
 * Animates in with GSAP, closes with a short exit timeline.
 */
export default function ConfirmDialog({ request }: ConfirmDialogProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // Reset local state whenever a new request opens
  useEffect(() => {
    if (request) {
      setReason("");
      setError("");
      setClosing(false);
    }
  }, [request]);

  // Entrance animation
  useEffect(() => {
    if (!request || closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        backdropRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: "power2.out" },
      );
      gsap.fromTo(
        panelRef.current,
        { y: 26, scale: 0.955 },
        { y: 0, scale: 1, duration: 0.45, ease: "expo.out" },
      );
    });
    const t = window.setTimeout(() => confirmRef.current?.focus(), 260);
    return () => {
      window.clearTimeout(t);
      ctx.revert();
    };
  }, [request, closing]);

  // Escape to cancel
  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, closing]);

  const close = () => {
    if (closing) return;
    setClosing(true);
    const done = () => request?.onCancel();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    const ctx = gsap.context(() => {
      gsap.to(panelRef.current, {
        y: 14,
        scale: 0.97,
        duration: 0.2,
        ease: "power2.in",
      });
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.24,
        ease: "power2.in",
        onComplete: done,
      });
    });
    window.setTimeout(() => ctx.revert(), 400);
  };

  const confirm = () => {
    if (request?.reasonRequired && !reason.trim()) {
      setError("An administrative explanation is required.");
      return;
    }
    const note = reason.trim();
    setClosing(true);
    const done = () => request?.onConfirm(note);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    const ctx = gsap.context(() => {
      gsap.to(panelRef.current, {
        y: -12,
        scale: 0.975,
        duration: 0.19,
        ease: "power2.in",
      });
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.22,
        ease: "power2.in",
        onComplete: done,
      });
    });
    window.setTimeout(() => ctx.revert(), 400);
  };

  if (!request) return null;

  const tone = request.tone ?? "primary";
  const Icon = ICONS[request.icon ?? (tone === "danger" ? "alert" : "archive")];
  const confirmClass =
    tone === "danger"
      ? "ath-btn ath-btn-danger"
      : tone === "primary"
        ? "ath-btn ath-btn-primary"
        : "ath-btn ath-btn-coral";

  return createPortal(
    <div
      ref={backdropRef}
      className="ath-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={panelRef}
        className="ath-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ath-confirm-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div
            className={`ath-dialog-icon ${tone === "danger" ? "danger" : tone === "neutral" ? "coral" : ""}`}
          >
            <Icon size={22} aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close dialog"
            className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <h2 id="ath-confirm-title" className="ath-dialog-title">
          {request.title}
        </h2>
        <p className="ath-dialog-body">{request.message}</p>

        {request.protectionNotice && (
          <div className="ath-protect mt-4">
            <Lock size={14} aria-hidden="true" />
            <span>{request.protectionNotice}</span>
          </div>
        )}

        {request.reasonLabel && (
          <div className="ath-field mt-5">
            <label className="ath-label" htmlFor="ath-confirm-reason">
              {request.reasonLabel}
              {request.reasonRequired && (
                <span style={{ color: "var(--ath-coral)" }}> *</span>
              )}
            </label>
            <textarea
              id="ath-confirm-reason"
              className="ath-textarea"
              placeholder={request.reasonPlaceholder}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
            />
            {error ? (
              <span style={{ fontSize: 12, color: "var(--ath-danger)" }}>{error}</span>
            ) : (
              request.reasonHint && (
                <span style={{ fontSize: 12, color: "var(--ath-mute)" }}>
                  {request.reasonHint}
                </span>
              )
            )}
          </div>
        )}

        <div className="ath-dialog-actions">
          <button type="button" className="ath-btn ath-btn-quiet" onClick={close}>
            Keep as is
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={confirmClass}
            onClick={confirm}
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
