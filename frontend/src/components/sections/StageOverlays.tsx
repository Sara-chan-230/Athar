import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, Eye, HandHeart, ShieldCheck } from "lucide-react";
import Button from "../ui/Button";

gsap.registerPlugin(ScrollTrigger);

interface StageOverlaysProps {
  onBeginJourney: () => void;
  onMakeImpact: () => void;
  reducedMotion: boolean;
}

/**
 * Six transparent narrative content stages layered over ONE persistent 3D world.
 * Each section fades and unblurs smoothly in sync with scroll without abrupt backgrounds.
 */
export default function StageOverlays({
  onBeginJourney,
  onMakeImpact,
  reducedMotion,
}: StageOverlaysProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion) return;

    const ctx = gsap.context(() => {
      const stages = gsap.utils.toArray<HTMLElement>("[data-stage-card]");
      stages.forEach((el, idx) => {
        // Stage 1 starts immediately visible on load
        if (idx === 0) {
          gsap.fromTo(
            el,
            { opacity: 1, y: 0, filter: "blur(0px)" },
            {
              opacity: 0,
              y: -36,
              filter: "blur(8px)",
              ease: "power2.inOut",
              scrollTrigger: {
                trigger: el.closest("section"),
                start: "top top",
                end: "bottom 45%",
                scrub: true,
              },
            },
          );
          return;
        }

        // Stage 6 (Final Logo reveal) stays visible once reached
        if (idx === stages.length - 1) {
          gsap.fromTo(
            el,
            { opacity: 0, y: 32, filter: "blur(10px)" },
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              ease: "power2.out",
              scrollTrigger: {
                trigger: el.closest("section"),
                start: "top 45%",
                end: "center 55%",
                scrub: true,
              },
            },
          );
          return;
        }

        // Middle stages fade in calmly and dissolve out as camera continues moving
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el.closest("section"),
            start: "top 75%",
            end: "bottom 20%",
            scrub: true,
          },
        });
        tl.fromTo(
          el,
          { opacity: 0, y: 34, filter: "blur(8px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.35, ease: "power2.out" },
        ).to(el, {
          opacity: 0,
          y: -28,
          filter: "blur(8px)",
          duration: 0.35,
          ease: "power2.in",
        }, "+=0.3");
      });
    }, rootRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="relative z-10 pointer-events-none">
      {/* STAGE 1 — FAJR: THE WORLD IS ASLEEP */}
      <section
        id="stage-fajr"
        className="relative flex min-h-[120svh] items-start justify-center px-6 pt-28 pb-20 sm:px-10 sm:pt-32"
      >
        <div
          data-stage-card
          className="pointer-events-auto mx-auto max-w-2xl text-center"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-lavender/25 bg-night/45 px-4 py-1.5 text-xs font-medium tracking-wider text-lavender uppercase backdrop-blur-md">
            Before Sunrise · Fajr
          </p>

          <h1 className="mt-5 font-display text-4xl leading-[1.15] font-bold tracking-tight text-snow drop-shadow-[0_6px_28px_rgba(26,16,51,0.8)] sm:text-5xl lg:text-6xl">
            Every great change begins with a small light.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed font-light text-lavender/90 sm:text-lg">
            Your kindness can reach further than you imagine.
          </p>

          <div className="mt-8 flex justify-center">
            <Button variant="coral" onClick={onBeginJourney}>
              <span>Begin Your Journey</span>
              <ArrowDown size={17} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      {/* STAGE 2 — THE FIRST LIGHT */}
      <section
        id="stage-first-light"
        className="relative flex min-h-[125svh] items-center justify-start px-6 py-24 sm:px-12 lg:px-20"
      >
        <div
          data-stage-card
          className="pointer-events-auto max-w-lg rounded-3xl border border-lavender/25 bg-night/35 p-7 backdrop-blur-md sm:p-9"
        >
          <p className="text-xs font-medium tracking-wider text-blush uppercase">
            02 · The First Light
          </p>
          <h2 className="mt-3 font-display text-3xl leading-[1.2] font-bold text-snow sm:text-4xl">
            Light breaks across the horizon
          </h2>
          <p className="mt-4 text-sm leading-relaxed font-light text-snow/85 sm:text-base">
            From deep purple into soft lavender and rose clouds, a single ray
            stretches across the lake—turning stillness into promise.
          </p>
        </div>
      </section>

      {/* STAGE 3 — THE WORLD AWAKENS */}
      <section
        id="stage-awakens"
        className="relative flex min-h-[130svh] items-center justify-end px-6 py-24 sm:px-12 lg:px-20"
      >
        <div
          data-stage-card
          className="pointer-events-auto max-w-xl rounded-3xl border border-lavender/30 bg-night/38 p-7 backdrop-blur-md sm:p-9"
        >
          <p className="text-xs font-medium tracking-wider text-lavender uppercase">
            03 · The World Awakens
          </p>
          <h2 className="mt-3 font-display text-3xl leading-[1.2] font-bold text-snow sm:text-4xl">
            Every contribution illuminates a shore
          </h2>
          <p className="mt-4 text-sm leading-relaxed font-light text-snow/85 sm:text-base">
            As sunlight reaches the hills and islands, lanterns awaken along the
            distant banks—symbolizing the lives touched by individual kindness.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-lavender/20 bg-deep/45 p-3.5">
              <HandHeart size={18} className="text-blush" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-snow">Choose to give</p>
            </div>
            <div className="rounded-2xl border border-lavender/20 bg-deep/45 p-3.5">
              <Eye size={18} className="text-lavender" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-snow">See where it goes</p>
            </div>
            <div className="rounded-2xl border border-lavender/20 bg-deep/45 p-3.5">
              <ShieldCheck size={18} className="text-snow" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-snow">Follow the light</p>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 4 — THE RIPPLE OF IMPACT */}
      <section
        id="stage-ripple"
        className="relative flex min-h-[130svh] items-center justify-start px-6 py-24 sm:px-12 lg:px-20"
      >
        <div
          data-stage-card
          className="pointer-events-auto max-w-lg rounded-3xl border border-lavender/35 bg-deep/40 p-7 backdrop-blur-lg sm:p-9"
        >
          <p className="text-xs font-medium tracking-wider text-lavender uppercase">
            04 · The Ripple of Impact
          </p>
          <h2 className="mt-3 font-display text-3xl leading-[1.2] font-bold text-snow sm:text-4xl">
            One ripple becomes a thousand
          </h2>
          <p className="mt-4 text-sm leading-relaxed font-light text-snow/90 sm:text-base">
            Move your pointer or touch the lake to create living waves. Each
            small act intersects with others—multiplying into transparent,
            measurable hope.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-snow">
            <span className="rounded-full border border-lavender/30 bg-night/40 px-3.5 py-1.5">
              100% Direct Reach
            </span>
            <span className="rounded-full border border-lavender/30 bg-night/40 px-3.5 py-1.5">
              $0 Platform Fees
            </span>
            <span className="rounded-full border border-lavender/30 bg-night/40 px-3.5 py-1.5">
              Verified Impact
            </span>
          </div>
        </div>
      </section>

      {/* STAGE 5 — THE GOLDEN MOMENT */}
      <section
        id="stage-golden"
        className="relative flex min-h-[120svh] items-end justify-center px-6 pb-24 sm:px-12"
      >
        <div
          data-stage-card
          className="pointer-events-auto max-w-xl rounded-3xl border border-lavender/25 bg-night/35 px-7 py-6 text-center backdrop-blur-md"
        >
          <p className="text-xs font-medium tracking-wider text-blush uppercase">
            05 · The Golden Moment
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-snow sm:text-3xl">
            Every wave returns to the light
          </h2>
          <p className="mt-2 text-sm font-light text-lavender/90">
            Watch the sun radiate concentric waves of hope across the water.
          </p>
        </div>
      </section>

      {/* STAGE 6 — THE FINAL ATHAR LOGO TRANSFORMATION */}
      <section
        id="stage-athar-logo"
        className="relative flex min-h-[165svh] items-end justify-center px-6 pb-12 sm:px-10 sm:pb-16"
      >
        <div
          data-stage-card
          className="pointer-events-auto mx-auto max-w-xl text-center"
        >
          <h2 className="font-display text-3xl leading-[1.2] font-bold text-snow drop-shadow-[0_6px_24px_rgba(26,16,51,0.9)] sm:text-4xl">
            Small actions. Infinite impact.
          </h2>
          <p className="mt-2.5 text-base font-light text-lavender sm:text-lg">
            Together, we create a better tomorrow.
          </p>

          <div className="mt-6 flex justify-center">
            <Button variant="coral" onClick={onMakeImpact}>
              Make Your Impact
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
