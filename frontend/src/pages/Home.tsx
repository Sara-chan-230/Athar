import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import StageOverlays from "../components/sections/StageOverlays";
import StaticBackdrop from "../components/scene/StaticBackdrop";
import SoundToggle from "../components/ui/SoundToggle";
import Button from "../components/ui/Button";
import AtharLogo from "../components/ui/AtharLogo";
import { journeyStore } from "../state/journeyStore";
import { waterAudio } from "../utils/audio";
import { isWebGLAvailable, WebGLErrorBoundary } from "../utils/webgl";

gsap.registerPlugin(ScrollTrigger);

// Lazy-load the persistent 3D World so initial paint is fast
const WorldScene = lazy(() => import("../components/scene/WorldScene"));

const AMOUNTS = [25, 50, 100, 250];

const CHAPTERS = [
  { id: "stage-fajr", label: "Fajr" },
  { id: "stage-first-light", label: "First Light" },
  { id: "stage-awakens", label: "Awakening" },
  { id: "stage-ripple", label: "Ripple" },
  { id: "stage-golden", label: "Golden Hour" },
  { id: "stage-athar-logo", label: "Athar" },
];

export default function Home() {
  const journeyRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [activeChapter, setActiveChapter] = useState(0);

  // Donation experience dialog triggered by Final Stage CTA
  const [donateOpen, setDonateOpen] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState(100);
  const [donated, setDonated] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      journeyStore.reducedMotion = mq.matches;
      setReducedMotion(mq.matches);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Single master ScrollTrigger + Lenis driving the normalized 0 -> 1 timeline
  useEffect(() => {
    const container = journeyRef.current;
    if (!container) return;

    if (reducedMotion) {
      journeyStore.scrollProgress = 1;
      return;
    }

    const lenis = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const masterTrigger = ScrollTrigger.create({
      trigger: container,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        journeyStore.scrollProgress = p;

        let idx = 0;
        if (p >= 0.84) idx = 5;
        else if (p >= 0.70) idx = 4;
        else if (p >= 0.52) idx = 3;
        else if (p >= 0.34) idx = 2;
        else if (p >= 0.16) idx = 1;
        setActiveChapter(idx);
      },
    });

    return () => {
      masterTrigger.kill();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Global pointer & DeviceOrientation listeners for lake ripples + window tilt
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      journeyStore.pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      journeyStore.pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      journeyStore.deviceTilt.x = Math.max(-1, Math.min(1, e.gamma / 30));
      journeyStore.deviceTilt.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("deviceorientation", handleOrientation, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("deviceorientation", handleOrientation);
    };
  }, []);

  useEffect(() => {
    if (!donateOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDonateOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [donateOpen]);

  const scrollToStage = (stageId: string) => {
    const target = document.getElementById(stageId);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.5 });
    } else {
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const openDonationModal = () => {
    setDonated(false);
    setDonateOpen(true);
  };

  const confirmDonation = () => {
    setDonated(true);
    if (journeyStore.soundEnabled) {
      waterAudio.playDrop();
    }
  };

  const shouldRender3D = webglSupported && !reducedMotion;

  return (
    <div className="relative min-h-screen bg-night text-snow">
      {/* Persistent Single 3D Environment */}
      {shouldRender3D ? (
        <WebGLErrorBoundary fallback={<StaticBackdrop reason="fallback" />}>
          <Suspense fallback={<StaticBackdrop reason="loading" />}>
            <WorldScene />
          </Suspense>
        </WebGLErrorBoundary>
      ) : (
        <StaticBackdrop reason={reducedMotion ? "reduced-motion" : "fallback"} />
      )}

      {/* Minimal translucent top navigation bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-6 py-5 sm:px-10">
        <a
          href="#stage-fajr"
          onClick={(e) => {
            e.preventDefault();
            scrollToStage("stage-fajr");
          }}
          className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-lavender/20 bg-night/45 px-4 py-2 font-display text-sm font-semibold text-snow backdrop-blur-md transition hover:border-lavender/50"
          aria-label="Athar — Back to Fajr start"
        >
          <AtharLogo size={22} />
          <span>athar</span>
        </a>

        <SoundToggle />
      </header>

      {/* Subtle vertical chapter indicator on the right edge */}
      <nav
        aria-label="Journey stages"
        className="pointer-events-auto fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
      >
        {CHAPTERS.map((ch, idx) => {
          const active = idx === activeChapter;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => scrollToStage(ch.id)}
              aria-label={`Jump to ${ch.label}`}
              className="group flex cursor-pointer items-center gap-2.5"
            >
              <span
                className={`text-[11px] font-medium transition-opacity duration-300 ${
                  active ? "text-snow opacity-100" : "text-lavender/70 opacity-0 group-hover:opacity-100"
                }`}
              >
                {ch.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  active
                    ? "h-2.5 w-2.5 bg-coral shadow-[0_0_10px_rgba(255,107,107,0.85)]"
                    : "h-1.5 w-1.5 bg-lavender/45 group-hover:bg-lavender"
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Continuous Scroll Container driving the 0 -> 1 film */}
      <main ref={journeyRef} className="relative z-10 pointer-events-none">
        <StageOverlays
          onBeginJourney={() => scrollToStage("stage-first-light")}
          onMakeImpact={openDonationModal}
          reducedMotion={reducedMotion}
        />
      </main>

      {/* Donation Experience Modal */}
      {donateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/80 p-4 backdrop-blur-md"
        >
          <div className="relative w-full max-w-md rounded-3xl border border-lavender/45 bg-snow p-7 text-night shadow-2xl">
            <button
              type="button"
              onClick={() => setDonateOpen(false)}
              aria-label="Close donation dialog"
              className="absolute top-5 right-5 grid size-9 cursor-pointer place-items-center rounded-full bg-mist text-night transition hover:bg-lavender/50"
            >
              <X size={18} aria-hidden="true" />
            </button>

            {donated ? (
              <div className="py-5 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-mist text-majorelle">
                  <CheckCircle2 size={30} aria-hidden="true" />
                </span>
                <h3 id="donate-dialog-title" className="mt-4 font-display text-2xl font-bold text-night">
                  Your ripple has begun
                </h3>
                <p className="mt-2 text-sm font-light text-deep/85">
                  Thank you for giving ${selectedAmount}. Every contribution reaches
                  communities directly with zero platform fees.
                </p>
                <div className="mt-6">
                  <Button variant="majorelle" onClick={() => setDonateOpen(false)}>
                    Return to Athar
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2.5">
                  <AtharLogo size={26} />
                  <p className="text-xs font-medium tracking-wider text-majorelle uppercase">
                    Make Your Impact
                  </p>
                </div>

                <h3 id="donate-dialog-title" className="mt-3 font-display text-2xl font-bold text-night">
                  Choose your contribution
                </h3>
                <p className="mt-2 text-sm font-light text-deep/85">
                  100% of your gift goes straight to verified impact initiatives.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSelectedAmount(amt)}
                      className={`cursor-pointer rounded-2xl border py-3 text-base font-semibold transition ${
                        selectedAmount === amt
                          ? "border-majorelle bg-majorelle text-snow shadow-md"
                          : "border-lavender bg-mist/60 text-night hover:border-majorelle/50"
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl bg-mist/85 px-4 py-3 text-xs text-deep">
                  Platform fees: <strong>$0</strong> — Direct impact:{" "}
                  <strong>${selectedAmount}</strong>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <Button variant="ghostLight" onClick={() => setDonateOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="coral" onClick={confirmDonation}>
                    Confirm impact
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
