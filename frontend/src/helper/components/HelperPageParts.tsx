import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import gsap from "gsap";
import { SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import { useHelper } from "../HelperStore";

export function HelperPageHeader({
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

export function PrototypeNotice({ children }: { children?: ReactNode }) {
  const { demoData } = useHelper();
  const message = children ?? (demoData
    ? "Prototype data: only local sample records matching your account email are shown. Changes are not sent to Athar."
    : "Live contribution records are not connected in this build. Empty states do not mean your account has no impact.");
  return <div className="helper-prototype-notice" role="note"><Info size={14} /><span>{message}</span></div>;
}

export function HelperToastRegion() {
  const { toast } = useHelper();
  if (!toast) return null;
  const Icon = toast.tone === "success" ? CheckCircle2 : toast.tone === "error" ? TriangleAlert : Info;
  return <div className="ath-toasts" aria-live="polite" aria-atomic="true">
    <div key={toast.id} className={`ath-toast ${toast.tone}`}><Icon size={17} aria-hidden="true" /><div><div className="ath-toast-title">{toast.title}</div>{toast.message && <div className="ath-toast-message">{toast.message}</div>}</div></div>
  </div>;
}

export function HelperModal({
  title,
  description,
  icon,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  description?: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const dialog = dialogRef.current;
    if (!dialog || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onCloseRef.current();
      return;
    }
    gsap.to(dialog, { opacity: 0, y: 7, scale: 0.99, duration: 0.14, ease: "power1.in", onComplete: () => onCloseRef.current() });
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLButtonElement>(".helper-dialog-close")?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [close]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = gsap.context(() => {
      gsap.fromTo(dialog, { opacity: 0, y: 12, scale: 0.985 }, {
        opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out", clearProps: "transform",
      });
    }, dialog);
    return () => context.revert();
  }, []);

  return <div className="ath-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
    <section ref={dialogRef} className={`ath-dialog${wide ? " helper-dialog-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="helper-dialog-title">
      <button type="button" className="helper-dialog-close" onClick={close} aria-label="Close dialog"><X size={16} /></button>
      <div className="ath-dialog-icon">{icon}</div>
      <h2 className="ath-dialog-title" id="helper-dialog-title">{title}</h2>
      {description && <p className="ath-dialog-body">{description}</p>}
      {children}
    </section>
  </div>;
}

export function Status({ status }: { status: string }) {
  return <StatusPill status={status.toLowerCase().replace(/\s+/g, "_")} label={status} />;
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "Date unavailable";
  return date.toLocaleDateString("en-GB", options ?? { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "Date unavailable";
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatMoney(value: number, currency = "MAD") {
  return `${value.toLocaleString("en-US")} ${currency}`;
}
