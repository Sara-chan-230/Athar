import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, type Location } from "react-router-dom";
import gsap from "gsap";
import AtharLogo from "./AtharLogo";

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/about": "About Athar",
  "/how-it-works": "How It Works",
  "/campaigns": "Campaigns",
  "/faq": "FAQ",
  "/contact": "Contact",
  "/privacy": "Privacy Policy",
  "/terms": "Terms of Use",
  "/login": "Sign In",
  "/register": "Create Account",
};

export default function PageTransition({
  children,
}: {
  children: (displayLocation: Location) => ReactNode;
}) {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);

  const overlayRef = useRef<HTMLDivElement>(null);
  const coralLayerRef = useRef<HTMLDivElement>(null);
  const nightLayerRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const prevPathRef = useRef(location.pathname);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    if (coralLayerRef.current && nightLayerRef.current && badgeRef.current) {
      gsap.set([coralLayerRef.current, nightLayerRef.current], { yPercent: 100 });
      gsap.set(badgeRef.current, { opacity: 0 });
    }
  }, []);

  useEffect(() => {
    if (location.pathname === prevPathRef.current) {
      setDisplayLocation(location);
      return;
    }

    prevPathRef.current = location.pathname;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setDisplayLocation(location);
      window.scrollTo(0, 0);
      return;
    }

    const overlay = overlayRef.current;
    const coral = coralLayerRef.current;
    const night = nightLayerRef.current;
    const badge = badgeRef.current;
    if (!overlay || !coral || !night || !badge) {
      setDisplayLocation(location);
      window.scrollTo(0, 0);
      return;
    }

    activeTlRef.current?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(overlay, { pointerEvents: "none" });
        activeTlRef.current = null;
      },
    });
    activeTlRef.current = tl;

    tl.set(overlay, { pointerEvents: "auto" })
      .fromTo(
        coral,
        { yPercent: 100 },
        { yPercent: 0, duration: 0.36, ease: "power4.inOut" },
      )
      .fromTo(
        night,
        { yPercent: 100 },
        { yPercent: 0, duration: 0.4, ease: "power4.inOut" },
        "-=0.26",
      )
      .fromTo(
        badge,
        { y: 18, opacity: 0, scale: 0.92 },
        { y: 0, opacity: 1, scale: 1, duration: 0.24, ease: "power3.out" },
        "-=0.14",
      )
      .add(() => {
        setDisplayLocation(location);
        window.scrollTo(0, 0);
      })
      .to(badge, {
        y: -14,
        opacity: 0,
        duration: 0.2,
        ease: "power2.in",
        delay: 0.08,
      })
      .to(
        night,
        { yPercent: -100, duration: 0.44, ease: "power4.inOut" },
        "-=0.06",
      )
      .to(
        coral,
        { yPercent: -100, duration: 0.4, ease: "power4.inOut" },
        "-=0.32",
      );
  }, [location]);

  const targetTitle = ROUTE_LABELS[location.pathname] ?? "Athar";

  return (
    <>
      <div key={displayLocation.pathname}>{children(displayLocation)}</div>

      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
      >
        <div
          ref={coralLayerRef}
          className="absolute inset-0 bg-[#ff6b4a] will-change-transform"
        />
        <div
          ref={nightLayerRef}
          className="absolute inset-0 flex items-center justify-center bg-[#0b0820] will-change-transform"
        >
          <div
            ref={badgeRef}
            className="flex flex-col items-center gap-3 text-center"
          >
            <AtharLogo size={42} variant="light" />
            <span className="text-xs font-medium tracking-[0.22em] text-[#a9a3d6] uppercase">
              {targetTitle}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
