import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Users } from "lucide-react";
import AtharLogo from "../ui/AtharLogo";

interface FinaleCtaSectionProps {
  enableBall3D: boolean;
  logoCenterRef: RefObject<HTMLDivElement | null>;
}

export default function FinaleCtaSection({
  enableBall3D,
  logoCenterRef,
}: FinaleCtaSectionProps) {
  return (
    <section
      id="pages-finale"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0b0820] px-[5vw] py-16 text-center text-[#f4f1ff]"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center">
        <div
          ref={logoCenterRef}
          className="relative flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60"
          aria-label="Athar emblem animation"
        >
          {!enableBall3D && <AtharLogo size={185} variant="brand" />}
        </div>

        <h2
          data-finale-copy
          className="mt-4 text-[clamp(36px,6vw,76px)] leading-[1.02] font-medium tracking-[-0.04em] text-white"
        >
          Ready to leave your trace?
        </h2>

        <p
          data-finale-copy
          className="mt-4 max-w-xl text-base leading-relaxed text-[#a9a3d6] sm:text-lg"
        >
          Support an active community campaign with zero fees or reach out to join our
          volunteer network across Morocco.
        </p>

        <div
          data-finale-copy
          className="mt-8 flex flex-wrap items-center justify-center gap-4"
        >
          <Link
            to="/campaigns"
            data-mag
            data-cursor-hover
            className="inline-flex items-center gap-2 rounded-full bg-[#ff6b4a] px-8 py-4 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
          >
            <span>Explore Campaigns</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <Link
            to="/contact"
            data-mag
            data-cursor-hover
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-8 py-4 text-sm font-semibold text-white transition hover:border-white/55 hover:bg-white/[0.08]"
          >
            <Users size={16} aria-hidden="true" />
            <span>Volunteer With Us</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
