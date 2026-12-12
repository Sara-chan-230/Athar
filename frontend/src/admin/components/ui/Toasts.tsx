import { useEffect, useRef } from "react";
import gsap from "gsap";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useAdmin } from "../../state/AdminStore";

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
};

const TINT = {
  success: "#4bd6a6",
  error: "#ff8b6f",
  info: "#8b7bff",
};

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: { id: string; tone: "success" | "error" | "info"; title: string; message?: string };
  onDismiss: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const Icon = ICONS[toast.tone];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, x: 46, scale: 0.96 },
        { opacity: 1, x: 0, scale: 1, duration: 0.5, ease: "expo.out" },
      );
    });

    // Start the exit animation slightly before the store removes the toast
    const exitTimer = window.setTimeout(() => {
      gsap.to(el, { opacity: 0, x: 30, scale: 0.97, duration: 0.32, ease: "power2.in" });
    }, 4700);

    return () => {
      window.clearTimeout(exitTimer);
      ctx.revert();
    };
  }, []);

  return (
    <div ref={ref} className="ath-toast" role="status">
      <span style={{ color: TINT[toast.tone], marginTop: 1 }}>
        <Icon size={17} aria-hidden="true" />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="ath-toast-title" style={{ margin: 0 }}>
          {toast.title}
        </p>
        {toast.message && <p className="ath-toast-message">{toast.message}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        style={{
          background: "transparent",
          border: 0,
          color: "rgba(242,241,255,.55)",
          cursor: "pointer",
          padding: 2,
          alignSelf: "flex-start",
        }}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function Toasts() {
  const { state, actions } = useAdmin();
  if (state.toasts.length === 0) return null;

  return (
    <div className="ath-toasts" aria-live="polite">
      {state.toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={actions.dismissToast} />
      ))}
    </div>
  );
}
