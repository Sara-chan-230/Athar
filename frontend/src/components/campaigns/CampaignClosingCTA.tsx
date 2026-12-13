import { Link } from "react-router-dom";
import { ArrowUpRight, Users } from "lucide-react";
import { useAuthUser } from "../../hooks/useAuthUser";

interface CampaignClosingCTAProps {
  onExploreClick: () => void;
}

export default function CampaignClosingCTA({
  onExploreClick,
}: CampaignClosingCTAProps) {
  const isBeneficiary = useAuthUser()?.role === "beneficiary";

  return (
    <section
      id="atlas-closing"
      className="relative overflow-hidden border-t border-[#12102B]/10 bg-white px-[5vw] py-24 text-center text-[#12102B] sm:py-32"
    >
      {/* Subtle Decorative Geographical Contour Line */}
      <svg
        viewBox="0 0 1200 220"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-25"
        aria-hidden="true"
      >
        <path
          data-geo-line
          d="M -20 160 C 220 40, 420 200, 640 100 C 860 10, 1020 170, 1220 60"
          fill="none"
          stroke="#5B4BDB"
          strokeWidth="1.5"
        />
        <path
          data-geo-line
          d="M -20 190 C 240 80, 440 220, 660 130 C 880 40, 1040 195, 1220 95"
          fill="none"
          stroke="#FF6B4A"
          strokeWidth="1.2"
          strokeDasharray="6 6"
        />
      </svg>

      <div data-closing-copy className="relative z-10 mx-auto max-w-3xl">
        <h2 className="text-[clamp(34px,5vw,64px)] leading-[1.05] font-medium tracking-[-0.03em] text-[#12102B]">
          Your next good action starts here.
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#5d5780] sm:text-lg">
          Find a cause that matters to you. Give what you can, share your time, and help
          create a better future.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF6B4A] px-8 py-4 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
          >
            <span>Explore campaigns</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
          {isBeneficiary ? (
            <p
              role="note"
              className="rounded-full border border-[#5B4BDB]/20 bg-[#f7f7fc] px-6 py-4 text-sm font-medium text-[#5d5780]"
            >
              Beneficiary accounts cannot join volunteer campaigns.
            </p>
          ) : (
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full border border-[#5B4BDB]/30 bg-[#f7f7fc] px-8 py-4 text-sm font-semibold text-[#5B4BDB] transition hover:border-[#5B4BDB] hover:bg-[#5B4BDB] hover:text-white"
            >
              <Users size={16} aria-hidden="true" />
              <span>Become a volunteer</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
