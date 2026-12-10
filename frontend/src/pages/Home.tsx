import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import TravellingBallCanvas from "../components/scene/TravellingBallCanvas";
import HeroSection from "../components/home/HeroSection";
import RippleManifestoSection from "../components/home/RippleManifestoSection";
import MoroccoMapSection from "../components/home/MoroccoMapSection";
import KineticShowcaseSection from "../components/home/KineticShowcaseSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import VolunteeringSection from "../components/home/VolunteeringSection";
import FinaleCtaSection from "../components/home/FinaleCtaSection";
import CustomCursor from "../components/ui/CustomCursor";
import Header from "../components/ui/Header";
import { experienceStore, notifyExperience } from "../state/experienceStore";
import { isWebGLAvailable, WebGLErrorBoundary } from "../utils/webgl";

gsap.registerPlugin(ScrollTrigger);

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
        <HeroSection
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
          onExploreClick={() => scrollToSection("map-s")}
        />

        <RippleManifestoSection reducedMotion={reducedMotion} />

        <MoroccoMapSection
          showFallback={!webglSupported || reducedMotion}
          reducedMotion={reducedMotion}
        />

        <KineticShowcaseSection />

        <HowItWorksSection enableBall3D={enableBall3D} dot1Ref={dot1Ref} />

        <VolunteeringSection enableBall3D={enableBall3D} dot2Ref={dot2Ref} />

        <FinaleCtaSection enableBall3D={enableBall3D} logoCenterRef={logoCenterRef} />
      </main>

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
