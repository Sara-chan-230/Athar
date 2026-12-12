import { useEffect, useRef } from "react";
import gsap from "gsap";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useDistributor, type DistributorToast } from "../DistributorStore";

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: DistributorToast;
  onDismiss: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const Icon =
    toast.tone === "success"
      ? CheckCircle2
      : toast.tone === "error"
        ? AlertTriangle
        : Info;

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, x: 32, scale: 0.96 },
        { opacity: 1, x: 0, scale: 1, duration: 0.38, ease: "power2.out" },
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className={`distributor-toast ${toast.tone}`} role="status" aria-live="polite">
      <span className="distributor-toast-icon"><Icon size={17} /></span>
      <div>
        <strong>{toast.title}</strong>
        {toast.message && <p>{toast.message}</p>}
      </div>
      <button type="button" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
        <X size={14} />
      </button>
    </div>
  );
}

export default function DistributorToasts() {
  const { toasts, dismissToast } = useDistributor();
  if (!toasts.length) return null;
  return (
    <div className="distributor-toasts">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
