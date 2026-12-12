import { useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";

interface LoginPromptProps {
  open: boolean;
  onClose: () => void;
}

export default function LoginPrompt({ open, onClose }: LoginPromptProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Dismiss sign-in prompt"
        className="absolute inset-0 cursor-pointer bg-[#12102B]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full max-w-md rounded-[28px] bg-white p-7 text-[#12102B] shadow-[0_30px_80px_-30px_rgba(18,16,43,0.45)] outline-none sm:p-8"
      >
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#5B4BDB] uppercase">
          Members
        </p>
        <h2 id={titleId} className="mt-3 text-2xl font-medium tracking-[-0.03em]">
          Sign in to leave a like
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5d5780]">
          Likes are reserved for people with an Athar account. You can keep reading every
          published update without signing in.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/login"
            state={{ from: "/community" }}
            className="inline-flex items-center justify-center rounded-full bg-[#FF6B4A] px-5 py-2.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[#12102B]/15 px-5 py-2.5 text-sm font-medium text-[#12102B] transition hover:border-[#5B4BDB]"
          >
            Keep reading
          </button>
        </div>
      </div>
    </div>
  );
}
