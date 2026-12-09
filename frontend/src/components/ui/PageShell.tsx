import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import CustomCursor from "./CustomCursor";
import Header from "./Header";

interface PageShellProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  light?: boolean;
  children: ReactNode;
}

export default function PageShell({
  eyebrow,
  title,
  subtitle,
  light = true,
  children,
}: PageShellProps) {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <div
      className={`min-h-screen flex flex-col justify-between ${
        light ? "bg-white text-[#16103a]" : "bg-[#0b0820] text-[#f4f1ff]"
      }`}
    >
      <CustomCursor reducedMotion={reducedMotion} />
      <Header reducedMotion={reducedMotion} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-[5vw] pt-28 pb-20 sm:pt-36">
        <Link
          to="/"
          data-cursor-hover
          className={`inline-flex items-center gap-2 text-xs font-medium tracking-wider uppercase transition ${
            light
              ? "text-[#5d5780] hover:text-[#16103a]"
              : "text-[#a9a3d6] hover:text-white"
          }`}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="mt-6 border-b border-current/12 pb-8">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#6b4df0] uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-[clamp(36px,5.2vw,68px)] leading-[1.03] font-medium tracking-[-0.035em]">
            {title}
          </h1>
          {subtitle && (
            <p
              className={`mt-4 max-w-2xl text-base leading-relaxed sm:text-lg ${
                light ? "text-[#5d5780]" : "text-[#a9a3d6]"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>

        <div className="mt-10">{children}</div>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-current/10 px-[5vw] py-8 text-[13px] opacity-80">
        <span>© {new Date().getFullYear()} Athar. Leave a positive trace.</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/privacy" className="transition hover:opacity-100 hover:underline">
            Privacy policy
          </Link>
          <Link to="/terms" className="transition hover:opacity-100 hover:underline">
            Terms of use
          </Link>
        </div>
      </footer>
    </div>
  );
}
