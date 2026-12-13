import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ArrowDown, MapPin } from "lucide-react";
import { useAuthUser } from "../../hooks/useAuthUser";

interface CampaignHeroProps {
  onDiscoverClick: () => void;
  reducedMotion: boolean;
}

export default function CampaignHero({
  onDiscoverClick,
  reducedMotion,
}: CampaignHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isBeneficiary = useAuthUser()?.role === "beneficiary";

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-hero-frame]",
        { clipPath: "inset(12% 0% 12% 0% round 28px)", scale: 1.08, opacity: 0 },
        {
          clipPath: "inset(0% 0% 0% 0% round 28px)",
          scale: 1,
          opacity: 1,
          duration: 1.0,
          stagger: 0.14,
          ease: "power3.out",
          delay: 0.15,
        },
      );
    }, stage);

    const rotX = gsap.quickTo(stage, "rotateX", { duration: 0.5, ease: "power3.out" });
    const rotY = gsap.quickTo(stage, "rotateY", { duration: 0.5, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
      const ny = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
      rotY(nx * 6);
      rotX(-ny * 6);
    };

    const onLeave = () => {
      rotX(0);
      rotY(0);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      ctx.revert();
      window.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [reducedMotion]);

  return (
    <section
      id="campaigns-hero"
      className="relative flex min-h-[92vh] flex-col justify-between overflow-hidden bg-[#12102B] px-[5vw] pt-28 pb-10 text-white sm:pt-32"
    >
      {/* Subtle Majorelle & Coral ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/5 h-[420px] w-[420px] rounded-full bg-[#5B4BDB]/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-[#FF6B4A]/12 blur-[120px]"
      />

      <div className="relative z-10 mx-auto my-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-12">
        {/* Left: Editorial Headline & CTAs */}
        <div id="hero-copy-col" className="lg:col-span-6">
          <div data-atlas-hero className="flex items-center gap-4">
            <span className="text-[11px] font-semibold tracking-[0.22em] text-[#a9a3d6] uppercase">
              TOGETHER, WE CREATE CHANGE
            </span>
            <span className="h-px w-16 bg-white/25" aria-hidden="true" />
          </div>

          <h1
            data-atlas-hero
            className="mt-5 text-[clamp(38px,5.2vw,68px)] leading-[1.03] font-semibold tracking-[-0.03em] text-white"
          >
            Every act of kindness{" "}
            <span className="text-[#7B6DF6]">helps a community</span> grow.
          </h1>

          <p
            data-atlas-hero
            className="mt-5 max-w-lg text-base leading-relaxed text-[#d4cff0] sm:text-lg"
          >
            Discover real initiatives across Morocco—from classroom lighting in the High
            Atlas to pediatric care and neighborhood family support.
          </p>

          <div data-atlas-hero className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onDiscoverClick}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF6B4A] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] shadow-[0_12px_30px_-8px_rgba(255,107,74,0.55)] transition hover:brightness-105"
            >
              <span>Explore campaigns →</span>
            </button>
            {isBeneficiary ? (
              <p
                role="note"
                className="max-w-sm rounded-full border border-white/20 bg-white/[0.04] px-5 py-3 text-sm text-[#d4cff0] backdrop-blur-sm"
              >
                Volunteer opportunities are available to Helper accounts.
              </p>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center rounded-full border border-white/25 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-white backdrop-blur-sm transition hover:border-[#5B4BDB] hover:bg-[#5B4BDB]/25"
              >
                Become a volunteer
              </Link>
            )}
          </div>
        </div>

        {/* Right: Realistic Layered Documentary Photo Stage */}
        <div
          id="hero-visual-col"
          style={{ perspective: "1200px" }}
          className="lg:col-span-6"
        >
          <div
            ref={stageRef}
            style={{ transformStyle: "preserve-3d" }}
            className="relative mx-auto grid max-w-xl grid-cols-12 items-center gap-4 will-change-transform"
          >
            {/* Main Documentary Feature Portrait */}
            <div
              data-hero-frame
              className="relative col-span-8 aspect-[4/5] w-full overflow-hidden rounded-[28px] border border-white/15 bg-[#1b1740] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.7)]"
            >
              <img
                src="/images/volunteering.jpg"
                alt="Athar field volunteer handing a support parcel to a smiling child"
                className="block h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12102B]/85 via-transparent to-transparent" />
              <div className="absolute right-5 bottom-5 left-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B4A] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#1a0a05] uppercase">
                  <MapPin size={10} aria-hidden="true" />
                  Tangier · Community Care
                </span>
                <p className="mt-2 text-sm font-medium text-white">
                  Direct handovers verified on the ground.
                </p>
              </div>
            </div>

            {/* Stacked Realistic Supporting Photography Column */}
            <div className="col-span-4 flex flex-col gap-4">
              <div
                data-hero-frame
                className="relative aspect-[3/4] w-full overflow-hidden rounded-[22px] border border-white/15 bg-[#1b1740] shadow-xl"
              >
                <img
                  src="/images/education.jpg"
                  alt="Student writing inside a sunlit Moroccan classroom"
                  className="block h-full w-full object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#12102B]/85 to-transparent p-3">
                  <span className="text-[10px] font-semibold tracking-wider text-[#d4cff0] uppercase">
                    Education
                  </span>
                </div>
              </div>

              <div
                data-hero-frame
                className="relative aspect-[3/4] w-full overflow-hidden rounded-[22px] border border-white/15 bg-[#1b1740] shadow-xl"
              >
                <img
                  src="/images/health.jpg"
                  alt="Doctor comforting a young child during a medical check-up"
                  className="block h-full w-full object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#12102B]/85 to-transparent p-3">
                  <span className="text-[10px] font-semibold tracking-wider text-[#d4cff0] uppercase">
                    Healthcare
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centered Bottom Scroll Cue */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl justify-center pt-6">
        <button
          type="button"
          onClick={onDiscoverClick}
          className="inline-flex cursor-pointer flex-col items-center gap-1.5 text-xs font-medium tracking-wider text-[#d4cff0] transition hover:text-white"
        >
          <span>Discover the impact</span>
          <ArrowDown size={14} className="animate-bounce text-[#FF6B4A]" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
