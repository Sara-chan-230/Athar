import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import HeroRippleCanvas from "../scene/HeroRippleCanvas";
import AtharLogo from "../ui/AtharLogo";

interface AuthLayoutProps {
  reducedMotion?: boolean;
  children: ReactNode;
}

export default function AuthLayout({
  reducedMotion = false,
  children,
}: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden bg-[#12102B] px-4 py-6 text-white sm:px-8 sm:py-8">
      {/* Interactive WebGL Click Ripple Background (same as Hero) */}
      <div className="fixed inset-0 z-0">
        <HeroRippleCanvas reducedMotion={reducedMotion} />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-[#f4f1ff] transition hover:opacity-80"
        >
          <AtharLogo size={26} variant="light" />
          <span className="text-xl font-semibold tracking-[-0.03em]">athar</span>
        </Link>

        <span className="text-[11px] font-semibold tracking-[0.22em] text-[#a9a3d6] uppercase">
          WELCOME TO ATHAR
        </span>
      </header>

      {/* Centered White 3D-Flippable Card */}
      <main className="relative z-10 mx-auto my-10 w-full max-w-[520px]">
        {children}
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-[#a9a3d6]">
        <span>© {new Date().getFullYear()} Athar</span>
        <div className="flex items-center gap-5">
          <Link to="/privacy" className="transition hover:text-white">
            Privacy policy
          </Link>
          <Link to="/terms" className="transition hover:text-white">
            Terms of use
          </Link>
        </div>
      </footer>
    </div>
  );
}
