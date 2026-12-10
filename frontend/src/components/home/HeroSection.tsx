import { Link } from "react-router-dom";
import HeroRippleCanvas from "../scene/HeroRippleCanvas";

interface HeroSectionProps {
  webglSupported: boolean;
  reducedMotion: boolean;
  onExploreClick: () => void;
}

const MARQUEE_TEXT =
  "Give ✦ Volunteer ✦ Ask for a hand ✦ Leave a trace ✦ Give ✦ Volunteer ✦ Ask for a hand ✦ Leave a trace ✦ Give ✦ Volunteer ✦ Ask for a hand ✦ Leave a trace ✦ ";

export default function HeroSection({
  webglSupported,
  reducedMotion,
  onExploreClick,
}: HeroSectionProps) {
  const splitChars = (text: string) =>
    text.split("").map((char, idx) => (
      <span key={idx} data-hero-ch className="inline-block">
        {char === " " ? "\u00A0" : char}
      </span>
    ));

  return (
    <section
      id="hero"
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0b0820] pt-28"
    >
      {webglSupported ? (
        <HeroRippleCanvas reducedMotion={reducedMotion} />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 34%, rgba(255,107,74,0.65), rgba(107,77,240,0.22) 32%, #0b0820 72%)",
          }}
        />
      )}

      <div
        data-hero-content
        className="pointer-events-none relative z-10 mt-auto px-[5vw] pb-14 sm:pb-16"
      >
        <div
          data-hero-sub
          className="text-[12px] tracking-[0.2em] text-[#a9a3d6] uppercase"
        >
          Small acts · Real human impact
        </div>

        <h1 className="mt-3.5 text-[clamp(44px,9vw,136px)] leading-[0.95] font-medium tracking-[-0.04em] text-[#f4f1ff]">
          <span className="block overflow-hidden pb-[0.06em]">
            {splitChars("Small acts.")}
          </span>
          <span className="block overflow-hidden pb-[0.06em] text-[#ff6b4a]">
            {splitChars("Lasting impact.")}
          </span>
        </h1>

        <p
          data-hero-sub
          className="mt-5 max-w-xl text-sm leading-relaxed text-[#d4cff0] sm:text-base"
        >
          Athar connects compassionate donors and volunteers directly with families across
          Morocco—delivering emergency relief, education kits, medical care, and clean
          water with zero platform fees.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div data-hero-sub className="pointer-events-auto flex flex-wrap gap-3.5">
            <button
              type="button"
              data-mag
              data-cursor-hover
              onClick={onExploreClick}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#ff6b4a] px-7 py-4 text-[15px] font-semibold text-[#1a0a05] transition hover:brightness-105"
            >
              Explore Morocco →
            </button>
            <Link
              to="/campaigns"
              data-mag
              data-cursor-hover
              className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-[#0b0820]/50 px-7 py-4 text-[15px] font-semibold text-[#f4f1ff] backdrop-blur-sm transition hover:border-white/55"
            >
              Browse Campaigns
            </Link>
          </div>

          <div className="hidden text-[12px] tracking-[0.12em] text-[#a9a3d6] uppercase sm:block">
            Move &amp; click — make your own ripple
          </div>
        </div>
      </div>

      <div className="relative z-20 w-full overflow-hidden bg-[#ff6b4a] py-4 whitespace-nowrap text-[#1a0a05]">
        <div
          id="band-track"
          className="inline-block text-[clamp(24px,3.4vw,44px)] font-semibold tracking-[-0.03em]"
        >
          {MARQUEE_TEXT}
        </div>
      </div>
    </section>
  );
}
