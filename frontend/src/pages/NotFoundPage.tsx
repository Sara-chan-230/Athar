import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import gsap from "gsap";
import AtharLogo from "../components/ui/AtharLogo";
import "./not-found.css";

export default function NotFoundPage() {
  const pageRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const navigate = useNavigate();

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page || reducedMotion) return;

    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .fromTo(".nf-backdrop", { opacity: 0 }, { opacity: 1, duration: 0.65 })
        .fromTo(".nf-brand", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, "-=0.25")
        .fromTo(
          ".nf-orbit",
          { scale: 0.82, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.8, stagger: 0.1 },
          "-=0.2",
        )
        .fromTo(
          ".nf-number-front",
          { y: 28, opacity: 0, rotateX: -26, rotateY: 15, scale: 0.78 },
          { y: 0, opacity: 1, rotateX: 0, rotateY: 0, scale: 1, duration: 0.9, ease: "back.out(1.15)" },
          "-=0.42",
        )
        .fromTo(
          ".nf-route-path",
          { strokeDashoffset: 1, opacity: 0 },
          { strokeDashoffset: 0, opacity: 0.9, duration: 1.15, ease: "power2.inOut" },
          "-=0.62",
        )
        .fromTo(
          ".nf-particle",
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 0.82, duration: 0.45, stagger: 0.035 },
          "-=0.9",
        )
        .fromTo(
          ".nf-copy > *",
          { y: 15, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.48, stagger: 0.08 },
          "-=0.45",
        )
        .fromTo(
          ".nf-actions",
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42 },
          "-=0.2",
        );
    }, page);

    return () => context.revert();
  }, [reducedMotion]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;

    const layers = Array.from(scene.querySelectorAll<HTMLElement>("[data-depth]")).map((element) => ({
      element,
      depth: Number(element.dataset.depth) || 0,
      x: gsap.quickTo(element, "x", { duration: 0.75, ease: "power3.out" }),
      y: gsap.quickTo(element, "y", { duration: 0.75, ease: "power3.out" }),
    }));

    const onPointerMove = (event: PointerEvent) => {
      const bounds = scene.getBoundingClientRect();
      const x = (event.clientX - bounds.left - bounds.width / 2) / bounds.width;
      const y = (event.clientY - bounds.top - bounds.height / 2) / bounds.height;
      layers.forEach((layer) => {
        layer.x(x * layer.depth);
        layer.y(y * layer.depth);
      });
    };
    const onPointerLeave = () => {
      layers.forEach((layer) => {
        layer.x(0);
        layer.y(0);
      });
    };

    scene.addEventListener("pointermove", onPointerMove);
    scene.addEventListener("pointerleave", onPointerLeave);
    return () => {
      scene.removeEventListener("pointermove", onPointerMove);
      scene.removeEventListener("pointerleave", onPointerLeave);
      layers.forEach(({ element }) => gsap.killTweensOf(element));
    };
  }, [reducedMotion]);

  return (
    <main className="nf-page" ref={pageRef}>
      <div className="nf-backdrop" aria-hidden="true">
        <span className="nf-backdrop-glow nf-backdrop-glow-one" />
        <span className="nf-backdrop-glow nf-backdrop-glow-two" />
        <span className="nf-backdrop-grid" />
      </div>

      <header className="nf-header">
        <Link to="/" className="nf-brand" aria-label="Athar home">
          <AtharLogo size={31} variant="light" />
          <span>athar</span>
        </Link>
        <span className="nf-header-label">A LITTLE DETOUR</span>
      </header>

      <section className="nf-content" aria-labelledby="nf-title">
        <div className="nf-scene" ref={sceneRef} aria-hidden="true">
          <div className="nf-atmosphere" data-depth="-10" />
          <div className="nf-orbit nf-orbit-outer" data-depth="-18" />
          <div className="nf-orbit nf-orbit-middle" data-depth="10" />
          <div className="nf-orbit nf-orbit-inner" data-depth="-6" />
          <div className="nf-ripple-mark" data-depth="-12">
            <span />
            <span />
            <span />
          </div>
          <svg className="nf-route" viewBox="0 0 900 430" preserveAspectRatio="none">
            <path
              className="nf-route-path"
              pathLength="1"
              d="M 28 268 C 178 98, 312 80, 390 176 S 532 340, 620 202 S 775 66, 872 170"
            />
            <circle className="nf-route-bead" cx="28" cy="268" r="4" />
            <circle className="nf-route-bead nf-route-bead-coral" cx="872" cy="170" r="4" />
          </svg>
          <div className="nf-number-wrap" data-depth="22">
            <span className="nf-number-back">404</span>
            <span className="nf-number-front">404</span>
          </div>
          <span className="nf-particle nf-particle-1" data-depth="-14" />
          <span className="nf-particle nf-particle-2" data-depth="12" />
          <span className="nf-particle nf-particle-3" data-depth="-8" />
          <span className="nf-particle nf-particle-4" data-depth="16" />
          <span className="nf-particle nf-particle-5" data-depth="-11" />
          <span className="nf-particle nf-particle-6" data-depth="8" />
          <span className="nf-particle nf-particle-7" data-depth="-16" />
          <span className="nf-particle nf-particle-8" data-depth="11" />
        </div>

        <div className="nf-copy">
          <p className="nf-kicker">404 <span /> PAGE NOT FOUND</p>
          <h1 id="nf-title">Looks like you&apos;ve taken a little detour.</h1>
          <p className="nf-description">
            The page you&apos;re looking for seems to have wandered off. But your journey with Athar doesn&apos;t have to stop here.
          </p>
          <div className="nf-actions">
            <Link to="/" className="nf-button nf-button-primary">
              Back to Home <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button type="button" className="nf-button nf-button-secondary" onClick={() => navigate(-1)}>
              <ArrowLeft size={15} aria-hidden="true" /> Go Back
            </button>
          </div>
        </div>
      </section>

      <footer className="nf-footer">
        <span>Every journey leaves an impact.</span>
        <span className="nf-footer-mark"><i /> ATHAR · HUMANITARIAN PLATFORM</span>
      </footer>
    </main>
  );
}
