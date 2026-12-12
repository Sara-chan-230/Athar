import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { X } from "lucide-react";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  className?: string;
}

/**
 * Right-side detail drawer with a GSAP slide + backdrop fade.
 * Used for campaign detail, aid request review and donation records.
 */
export default function Drawer({ open, onClose, children, labelledBy, className = "" }: DrawerProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    closingRef.current = false;
    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    if (panelRef.current) panelRef.current.scrollTop = 0;
    panelRef.current?.querySelector<HTMLElement>(".ath-drawer-content") &&
      ((panelRef.current.querySelector<HTMLElement>(".ath-drawer-content") as HTMLElement).scrollTop = 0);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(backdropRef.current, { opacity: 1 });
        gsap.set(panelRef.current, { x: 0 });
        return;
      }
      gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.32 });
      gsap.fromTo(
        panelRef.current,
        { x: 64 },
        { x: 0, duration: 0.55, ease: "expo.out" },
      );
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    const prevRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.requestAnimationFrame(() => {
      if (panelRef.current) panelRef.current.scrollTop = 0;
      const content = panelRef.current?.querySelector<HTMLElement>(".ath-drawer-content");
      if (content) content.scrollTop = 0;
      panelRef.current
        ?.querySelector<HTMLElement>("button, input, select, textarea, [tabindex]:not([tabindex='-1'])")
        ?.focus({ preventScroll: true });
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevRootOverflow;
      ctx.revert();
      previouslyFocused?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onClose();
      return;
    }

    const ctx = gsap.context(() => {
      gsap.to(panelRef.current, {
        x: 48,
        duration: 0.26,
        ease: "power2.in",
      });
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        onComplete: onClose,
      });
    });
    window.setTimeout(() => ctx.revert(), 500);
  };

  if (!open) return null;

  return createPortal(
    <>
      <div ref={backdropRef} className="ath-drawer-backdrop" onMouseDown={handleClose} />
      <aside
        ref={panelRef}
        className={`ath-drawer ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        <div className="ath-drawer-closebar">
          <button
            type="button"
            className="ath-btn ath-btn-ghost ath-btn-icon"
            onClick={handleClose}
            aria-label="Close panel"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="ath-drawer-content">{children}</div>
      </aside>
    </>,
    document.body,
  );
}
