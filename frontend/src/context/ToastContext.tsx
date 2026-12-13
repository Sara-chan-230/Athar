import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastTone = "success" | "error" | "info";

export interface GlobalToast {
  id: string;
  tone: ToastTone;
  title: string;
  message?: string;
}

interface ToastContextValue {
  showToast: (tone: ToastTone, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSeq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<GlobalToast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (tone: ToastTone, title: string, message?: string) => {
      const id = `gt-${Date.now().toString(36)}-${toastSeq++}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, message }]);
      window.setTimeout(() => dismiss(id), 4800);
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (title, message) => showToast("success", title, message),
      error: (title, message) => showToast("error", title, message),
      info: (title, message) => showToast("info", title, message),
    }),
    [showToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== "undefined" &&
        toasts.length > 0 &&
        createPortal(
          <div
            aria-live="polite"
            className="fixed right-5 bottom-5 z-[160] flex w-[min(380px,calc(100vw-40px))] flex-col gap-2.5"
          >
            {toasts.map((t) => {
              const Icon =
                t.tone === "success"
                  ? CheckCircle2
                  : t.tone === "error"
                    ? AlertTriangle
                    : Info;
              const stripe =
                t.tone === "success"
                  ? "bg-[#0e9f6e]"
                  : t.tone === "error"
                    ? "bg-[#FF6B4A]"
                    : "bg-[#5B4BDB]";
              const iconColor =
                t.tone === "success"
                  ? "text-[#4bd6a6]"
                  : t.tone === "error"
                    ? "text-[#ff8b6f]"
                    : "text-[#8b7bff]";
              return (
                <div
                  key={t.id}
                  role="status"
                  className="relative flex items-start gap-3 overflow-hidden rounded-2xl border border-white/15 bg-[#12102B] px-4 py-3.5 text-[#f4f1ff] shadow-[0_24px_60px_-20px_rgba(12,10,32,0.85)] backdrop-blur-md"
                >
                  <span
                    className={`absolute inset-y-0 left-0 w-1 ${stripe}`}
                    aria-hidden="true"
                  />
                  <Icon
                    size={18}
                    className={`mt-0.5 shrink-0 ${iconColor}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold leading-snug text-white">
                      {t.title}
                    </p>
                    {t.message && (
                      <p className="mt-1 text-xs leading-relaxed text-[#d4cff0]">
                        {t.message}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    aria-label="Dismiss notification"
                    className="cursor-pointer rounded-md p-1 text-white/55 transition hover:text-white"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
      success: () => {},
      error: () => {},
      info: () => {},
    };
  }
  return ctx;
}
