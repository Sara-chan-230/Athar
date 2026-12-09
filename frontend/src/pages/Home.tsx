import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Users } from "lucide-react";
import HeroRippleCanvas from "../components/scene/HeroRippleCanvas";
import TravellingBallCanvas from "../components/scene/TravellingBallCanvas";
import KineticShowcaseSection from "../components/sections/KineticShowcaseSection";
import MoroccoMapSection from "../components/sections/MoroccoMapSection";
import AtharLogo from "../components/ui/AtharLogo";
import CustomCursor from "../components/ui/CustomCursor";
import Header from "../components/ui/Header";
import { experienceStore, notifyExperience } from "../state/experienceStore";
import { isWebGLAvailable, WebGLErrorBoundary } from "../utils/webgl";

gsap.registerPlugin(ScrollTrigger);

const MANIFESTO_WORDS =
  "Generosity is human. Let’s make it go further. Every connection can leave a lasting trace.".split(
    " ",
  );

const STEPS = [
  {
    num: "01",
    title: "Find your cause",
    body: "Explore active campaigns across Morocco and the communities behind them.",
  },
  {
    num: "02",
    title: "Choose your way",
    body: "Donate directly, volunteer on site, or register as a donor or beneficiary.",
  },
  {
    num: "03",
    title: "Follow the difference",
    body: "Stay close to the people you support and see what every contribution built.",
  },
];

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const dot1Ref = useRef<HTMLSpanElement>(null);
  const dot2Ref = useRef<HTMLSpanElement>(null);
  const logoCenterRef = useRef<HTMLDivElement>(null);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [ballFailed, setBallFailed] = useState(false);

  const enableBall3D = webglSupported && !reducedMotion && !ballFailed;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      experienceStore.reducedMotion = mq.matches;
      setReducedMotion(mq.matches);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    experienceStore.dot1El = dot1Ref.current;
    experienceStore.dot2El = dot2Ref.current;
    experienceStore.logoCenterEl = logoCenterRef.current;
  });

  useEffect(() => {
    if (reducedMotion) {
      experienceStore.ballVisibility = 0;
      notifyExperience();
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.25,
    });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const root = rootRef.current;
    const ctx = gsap.context(() => {
      // 1. Hero opening split-char + lead copy
      gsap.from("[data-hero-ch]", {
        yPercent: 120,
        rotate: 8,
        duration: 1,
        ease: "power4.out",
        stagger: 0.028,
        delay: 0.15,
      });
      gsap.from("[data-hero-sub]", {
        opacity: 0,
        y: 22,
        duration: 0.9,
        delay: 0.8,
        stagger: 0.1,
      });

      gsap.to("[data-hero-content]", {
        y: -70,
        opacity: 0.15,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // 2. Flush Coral Ribbon marquee + velocity skew
      const bx = gsap.to("#band-track", {
        xPercent: -33.333333,
        duration: 18,
        ease: "none",
        repeat: -1,
      });
      ScrollTrigger.create({
        onUpdate: (s) => {
          const v = s.getVelocity();
          gsap.to("#band-track", {
            skewX: Math.max(-6, Math.min(6, v / -340)),
            duration: 0.35,
            overwrite: true,
          });
          bx.timeScale(1 + Math.abs(v) / 400);
        },
      });

      // 3. Section 01 (#ripple-effect): Manifesto word wave scrub + subtext lift
      gsap.fromTo(
        "#mf .mf-w",
        { opacity: 0.14, y: 14 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.08,
          ease: "power1.out",
          scrollTrigger: {
            trigger: "#mf",
            start: "top 82%",
            end: "bottom 42%",
            scrub: true,
          },
        },
      );

      gsap.fromTo(
        "[data-white-reveal]",
        { y: 45, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#ripple-effect",
            start: "top 55%",
            end: "bottom 65%",
            scrub: true,
          },
        },
      );

      gsap.utils.toArray<HTMLElement>("[data-blob]").forEach((b, i) => {
        gsap.to(b, {
          y: "+=36",
          x: `+=${i % 2 ? 26 : -26}`,
          duration: 4.5 + i,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut",
        });
        gsap.to(b, {
          yPercent: -35,
          ease: "none",
          scrollTrigger: {
            trigger: b.parentElement,
            scrub: 1,
          },
        });
      });

      // 4. Section 03 (#mission-sweep — Cinematic Scroll Zoom Portal) & Section 04 (Right-to-Left Sweep)
      gsap.fromTo(
        "#zoom-surface",
        { scale: 0.74, borderRadius: "48px", y: 44 },
        {
          scale: 1,
          borderRadius: "0px",
          y: 0,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#mission-sweep",
            start: "top 92%",
            end: "top 15%",
            scrub: 0.55,
          },
        },
      );

      gsap.fromTo(
        "[data-zoom-copy]",
        { scale: 0.9, y: 30, opacity: 0.35 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#mission-sweep",
            start: "top 86%",
            end: "top 20%",
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        "[data-zoom-img]",
        { scale: 1.2 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#mission-sweep",
            start: "top 95%",
            end: "bottom 10%",
            scrub: true,
          },
        },
      );

      gsap.utils.toArray<HTMLElement>("[data-from-right]").forEach((el) => {
        gsap.fromTo(
          el,
          { x: 140, opacity: 0.15 },
          {
            x: 0,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top 88%",
              end: "top 24%",
              scrub: 0.55,
            },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-from-left]").forEach((el) => {
        gsap.fromTo(
          el,
          { x: -120, opacity: 0.15 },
          {
            x: 0,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top 88%",
              end: "top 24%",
              scrub: 0.55,
            },
          },
        );
      });

      gsap.fromTo(
        "[data-zoom-col-a]",
        { y: 70 },
        {
          y: -18,
          ease: "none",
          scrollTrigger: {
            trigger: "#mission-sweep",
            start: "top 92%",
            end: "bottom 15%",
            scrub: 0.6,
          },
        },
      );

      gsap.fromTo(
        "[data-zoom-col-b]",
        { y: 120 },
        {
          y: 12,
          ease: "none",
          scrollTrigger: {
            trigger: "#mission-sweep",
            start: "top 92%",
            end: "bottom 15%",
            scrub: 0.6,
          },
        },
      );

      gsap.fromTo(
        "[data-acc-img-a]",
        { y: 40 },
        {
          y: -24,
          ease: "none",
          scrollTrigger: {
            trigger: "#transparency-sweep",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.7,
          },
        },
      );

      gsap.fromTo(
        "[data-acc-img-b]",
        { y: 95 },
        {
          y: -10,
          ease: "none",
          scrollTrigger: {
            trigger: "#transparency-sweep",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.7,
          },
        },
      );

      gsap.fromTo(
        "[data-trust-badge]",
        { scale: 0.4, rotate: -90 },
        {
          scale: 1,
          rotate: 0,
          stagger: 0.14,
          ease: "back.out(1.7)",
          scrollTrigger: {
            trigger: "#transparency-sweep",
            start: "top 75%",
            end: "top 25%",
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        "[data-trust-row]",
        { x: 95, opacity: 0.1 },
        {
          x: 0,
          opacity: 1,
          stagger: 0.14,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#transparency-sweep",
            start: "top 75%",
            end: "top 25%",
            scrub: 0.5,
          },
        },
      );

      // 5. Section 05 (#momentum-band): opposing marquees + live stat counters
      gsap.to("#marquee-left", {
        xPercent: -22,
        ease: "none",
        scrollTrigger: {
          trigger: "#momentum-band",
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });
      gsap.to("#marquee-right", {
        xPercent: 18,
        ease: "none",
        scrollTrigger: {
          trigger: "#momentum-band",
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });

      gsap.fromTo(
        "[data-stat-item]",
        { x: (idx: number) => (idx % 2 === 0 ? -50 : 50), opacity: 0.15 },
        {
          x: 0,
          opacity: 1,
          stagger: 0.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#momentum-band",
            start: "top 78%",
            end: "top 35%",
            scrub: 0.5,
          },
        },
      );

      gsap.utils.toArray<HTMLElement>("[data-counter]").forEach((el) => {
        const target = Number(el.dataset.counter || 0);
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
          onUpdate: () => {
            el.textContent = Math.round(obj.val).toLocaleString();
          },
        });
      });

      // 6. Section 06 (#how): Scrubbed line draws + steps gliding from right + numeral lift
      gsap.fromTo(
        "[data-step-line]",
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: "left center",
          stagger: 0.14,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#steps-grid",
            start: "top 88%",
            end: "top 40%",
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        "[data-step-num]",
        { y: 48, scale: 0.84, opacity: 0.2 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          stagger: 0.16,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#steps-grid",
            start: "top 88%",
            end: "top 38%",
            scrub: 0.55,
          },
        },
      );

      gsap.fromTo(
        "[data-step-card]",
        { x: 70, y: 34, opacity: 0.12 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          stagger: 0.16,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#steps-grid",
            start: "top 88%",
            end: "top 38%",
            scrub: 0.6,
          },
        },
      );

      // 7. Section 07 (#direct-impact — Volunteering Widescreen Shutter Zoom Banner)
      gsap.fromTo(
        "[data-vol-head]",
        { y: 38, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#direct-impact",
            start: "top 85%",
            end: "top 40%",
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        "[data-vol-banner]",
        { clipPath: "inset(6% 8% 6% 8% round 44px)", scale: 0.88, y: 45, opacity: 0.35 },
        {
          clipPath: "inset(0% 0% 0% 0% round 32px)",
          scale: 1,
          y: 0,
          opacity: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#direct-impact",
            start: "top 80%",
            end: "top 20%",
            scrub: 0.55,
          },
        },
      );

      gsap.fromTo(
        "[data-vol-banner-img]",
        { scale: 1.18 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-vol-banner]",
            start: "top 95%",
            end: "bottom 15%",
            scrub: true,
          },
        },
      );

      gsap.fromTo(
        "[data-vol-cta]",
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-vol-banner]",
            start: "top 68%",
            once: true,
          },
        },
      );

      // 8. 3D Travelling Orange Ball Choreographed ScrollTriggers
      ScrollTrigger.create({
        trigger: "#how",
        start: "top 85%",
        end: "top 55%",
        scrub: true,
        onUpdate: (self) => {
          experienceStore.ballVisibility = self.progress;
          notifyExperience();
        },
        onLeaveBack: () => {
          experienceStore.ballVisibility = 0;
          notifyExperience();
        },
      });

      ScrollTrigger.create({
        trigger: "#direct-impact",
        start: "top 86%",
        end: "top 36%",
        scrub: true,
        onUpdate: (self) => {
          experienceStore.ballHop1 = self.progress;
        },
      });

      ScrollTrigger.create({
        trigger: "#pages-finale",
        start: "top 88%",
        end: "top 8%",
        scrub: true,
        onUpdate: (self) => {
          experienceStore.ballHop2 = self.progress;
        },
      });

      // 9. PINNED #pages-finale: Zoomed 3D Orange Ball -> Circle 1 -> Circle 2 -> Circle 3 -> Clean CTA
      gsap.fromTo(
        "[data-finale-copy]",
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "#pages-finale",
            start: "top 75%",
            toggleActions: "play none none reverse",
          },
        },
      );

      const finaleTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#pages-finale",
          start: "top top",
          end: "+=820",
          pin: true,
          scrub: 0.4,
          anticipatePin: 1,
        },
      });

      finaleTl.to(experienceStore, {
        logoArcsProgress: 1,
        duration: 1,
        ease: "none",
      });

      // 10. Subtle magnetic buttons
      gsap.utils.toArray<HTMLElement>("[data-mag]").forEach((btn) => {
        const onMove = (e: PointerEvent) => {
          const q = btn.getBoundingClientRect();
          gsap.to(btn, {
            x: (e.clientX - q.left - q.width / 2) * 0.16,
            y: (e.clientY - q.top - q.height / 2) * 0.22,
            duration: 0.35,
          });
        };
        const onLeave = () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
        };
        btn.addEventListener("pointermove", onMove);
        btn.addEventListener("pointerleave", onLeave);
      });
    }, root ?? undefined);

    const onRefresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", onRefresh);
    const timer = window.setTimeout(onRefresh, 250);
    ScrollTrigger.refresh();

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", onRefresh);
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.25 });
    } else {
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const splitChars = (text: string) =>
    text.split("").map((char, idx) => (
      <span key={idx} data-hero-ch className="inline-block">
        {char === " " ? "\u00A0" : char}
      </span>
    ));

  const marqueeText =
    "Give ✦ Volunteer ✦ Ask for a hand ✦ Leave a trace ✦ Give ✦ Volunteer ✦ Ask for a hand ✦ Leave a trace ✦ Give ✦ Volunteer ✦ Ask for a hand ✦ Leave a trace ✦ ";

  return (
    <div ref={rootRef} className="relative min-h-screen bg-[#0b0820] text-[#f4f1ff]">
      <CustomCursor reducedMotion={reducedMotion} />
      <Header reducedMotion={reducedMotion} />

      {/* Persistent 3D Travelling Orange Ball + Sequential Athar Logo Arcs */}
      {enableBall3D && (
        <WebGLErrorBoundary fallback={null} onError={() => setBallFailed(true)}>
          <TravellingBallCanvas active={enableBall3D} />
        </WebGLErrorBoundary>
      )}

      <main>
        {/* HERO — Crisp 3D Sphere + Ripples + Clear Editorial Text + Flush Bottom Band */}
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
              Athar connects compassionate donors and volunteers directly with families
              across Morocco—delivering emergency relief, education kits, medical care,
              and clean water with zero platform fees.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <div data-hero-sub className="pointer-events-auto flex flex-wrap gap-3.5">
                <button
                  type="button"
                  data-mag
                  data-cursor-hover
                  onClick={() => scrollToSection("map-s")}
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
              {marqueeText}
            </div>
          </div>
        </section>

        {/* 01 / THE RIPPLE EFFECT — Pure White (#FFFFFF) Background */}
        <section
          id="ripple-effect"
          className="light-surface relative overflow-hidden bg-white px-[5vw] py-[16vh] text-[#16103a]"
        >
          <div
            data-blob
            aria-hidden="true"
            className="pointer-events-none absolute top-[12%] -right-20 h-[360px] w-[360px] rounded-full bg-[#ffdfd4] opacity-70 blur-[70px]"
          />
          <div
            data-blob
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 -left-24 h-[300px] w-[300px] rounded-full bg-[#e6dfff] opacity-75 blur-[70px]"
          />

          <div className="relative text-[12px] font-medium tracking-[0.2em] text-[#5d5780] uppercase">
            01 / The ripple effect
          </div>

          <p
            id="mf"
            className="relative mt-6 max-w-[18em] text-[clamp(28px,4.6vw,68px)] leading-[1.12] font-medium tracking-[-0.03em] text-[#16103a]"
          >
            {MANIFESTO_WORDS.map((word, idx) => (
              <span key={idx} className={reducedMotion ? "inline" : "mf-w opacity-[0.14]"}>
                {word}
                {idx < MANIFESTO_WORDS.length - 1 ? " " : ""}
              </span>
            ))}
          </p>

          <p
            data-white-reveal
            className="relative mt-7 max-w-[36em] text-base leading-relaxed text-[#5d5780]"
          >
            Athar connects people who need support with people ready to help. Give,
            volunteer, or ask for a hand across communities in Morocco.
          </p>
        </section>

        {/* 02 / ACTIVE CAMPAIGNS MAP — Sculpted 3D Relief with Hover Cards */}
        <MoroccoMapSection
          showFallback={!webglSupported || reducedMotion}
          reducedMotion={reducedMotion}
        />

        {/* 03, 04 & 05 / DYNAMIC RIGHT-SLIDE SECTIONS + KINETIC MOMENTUM + LIVE STATS */}
        <KineticShowcaseSection />

        {/* 06 / FROM INTENTION TO IMPACT — Ball Target #1 ('i' in 'with') */}
        <section id="how" className="relative overflow-hidden bg-[#0b0820] px-[5vw] py-[16vh]">
          <div
            data-blob
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-28 h-[420px] w-[420px] rounded-full bg-[#6b4df0] opacity-25 blur-[75px]"
          />

          <div className="text-[12px] tracking-[0.2em] text-[#a9a3d6] uppercase">
            06 / From intention to impact
          </div>

          <h2 className="relative mt-4 text-[clamp(36px,6.2vw,88px)] leading-none font-medium tracking-[-0.04em] text-[#f4f1ff]">
            Good starts w
            <span className="relative inline-block">
              <span className={enableBall3D ? "i-dotless-stem" : ""}>i</span>
              <span
                ref={dot1Ref}
                aria-hidden="true"
                className="pointer-events-none absolute top-[0.175em] left-1/2 h-[0.16em] w-[0.16em] -translate-x-1/2 -translate-y-1/2"
              />
            </span>
            th you.
          </h2>

          <div
            id="steps-grid"
            className="mt-[7vh] grid grid-cols-1 gap-8 sm:grid-cols-3"
          >
            {STEPS.map((step) => (
              <div key={step.num} data-step-card className="pt-2">
                <div data-step-line className="mb-6 h-px w-full bg-white/18" />
                <div
                  data-step-num
                  className="text-[clamp(60px,8vw,116px)] leading-none font-medium tracking-[-0.04em] text-[#6b4df0]"
                >
                  {step.num}
                </div>
                <h3 className="mt-3 mb-2 text-2xl font-medium text-white">{step.title}</h3>
                <p className="leading-relaxed text-[#a9a3d6]">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 07 / VOLUNTEERING WITH ATHAR — Minimal Widescreen Banner Statement (No Cards, No Bullets) */}
        <section
          id="direct-impact"
          className="relative overflow-hidden bg-white px-[5vw] py-[14vh] text-[#16103a]"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div data-vol-head>
                <div className="text-[12px] font-medium tracking-[0.2em] text-[#5d5780] uppercase">
                  07 / Volunteering With Athar
                </div>
                <h2 className="mt-4 text-[clamp(36px,6.2vw,88px)] leading-none font-medium tracking-[-0.04em] text-[#16103a]">
                  Stand w
                  <span className="relative inline-block">
                    <span className={enableBall3D ? "i-dotless-stem" : ""}>i</span>
                    <span
                      ref={dot2Ref}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[0.175em] left-1/2 h-[0.16em] w-[0.16em] -translate-x-1/2 -translate-y-1/2"
                    />
                  </span>
                  th our volunteers.
                </h2>
              </div>

              <p
                data-vol-head
                className="max-w-md text-base leading-relaxed text-[#5d5780] sm:text-lg"
              >
                We welcome anyone who wants to volunteer with us—give an afternoon or a
                weekend helping pack boxes, welcome families, and support local communities
                across Morocco.
              </p>
            </div>

            {/* Wide Cinema Frame filled edge-to-edge by volunteering photography */}
            <div
              data-vol-banner
              className="relative mt-12 aspect-[16/10] w-full overflow-hidden rounded-[32px] bg-[#0b0820] will-change-transform sm:aspect-[21/9]"
            >
              <img
                src="/images/volunteering.jpg"
                alt="Athar field volunteer handing a support package to a smiling child"
                data-vol-banner-img
                className="block h-full w-full object-cover object-center will-change-transform"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0820]/90 via-[#0b0820]/30 to-transparent" />

              <div
                data-vol-cta
                className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-5 p-6 text-white sm:flex-row sm:items-end sm:p-10"
              >
                <div className="max-w-lg">
                  <p className="text-[11px] font-semibold tracking-[0.18em] text-[#ff6b4a] uppercase">
                    Open Hands Welcome
                  </p>
                  <p className="mt-2 text-lg leading-snug font-medium text-white sm:text-2xl">
                    Ready to step in and lend a hand alongside people who care?
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/contact"
                    data-mag
                    data-cursor-hover
                    className="inline-flex items-center gap-2 rounded-full bg-[#ff6b4a] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
                  >
                    <Users size={15} aria-hidden="true" />
                    <span>Offer Your Time</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/about"
                    data-cursor-hover
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-5 py-3.5 text-sm font-medium text-white backdrop-blur-md transition hover:border-white"
                  >
                    <span>About Athar</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 08 / PINNED ATHAR LOGO CTA FINALE (Zoomed Ball + Sequential Circles + Clean CTA) */}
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
              Support an active community campaign with zero fees or reach out to join
              our volunteer network across Morocco.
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
      </main>

      {/* Footer holding Copyright + Privacy Policy & Terms of Use */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#0b0820] px-[5vw] py-8 text-[13px] text-[#a9a3d6]">
        <span>© {new Date().getFullYear()} Athar. Leave a positive trace.</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/privacy" data-cursor-hover className="transition hover:text-white">
            Privacy policy
          </Link>
          <Link to="/terms" data-cursor-hover className="transition hover:text-white">
            Terms of use
          </Link>
        </div>
      </footer>
    </div>
  );
}
