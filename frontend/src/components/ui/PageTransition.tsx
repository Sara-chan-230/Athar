import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useLocation, type Location } from "react-router-dom";
import gsap from "gsap";
import AtharLogo from "./AtharLogo";

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/about": "About Athar",
  "/campaigns": "Campaigns",
  "/community": "Community",
  "/faq": "FAQ",
  "/contact": "Contact",
  "/privacy": "Privacy Policy",
  "/terms": "Terms of Use",
  "/login": "Sign In",
  "/internal/login": "Internal Access",
  "/register": "Create Account",
  "/profile": "My Profile",
  "/admin": "Control Center",
  "/admin/donations": "Donation Records",
  "/helper": "Helper Dashboard",
  "/helper/donations": "My Donations",
  "/beneficiary": "Beneficiary Dashboard",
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
  const prevLocationKeyRef = useRef(location.key);
  const prevPathnameRef = useRef(location.pathname);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    if (coralLayerRef.current && nightLayerRef.current && badgeRef.current) {
      gsap.set([coralLayerRef.current, nightLayerRef.current], { yPercent: 100 });
      gsap.set(badgeRef.current, { opacity: 0 });
    }
  }, []);

  useEffect(() => {
    const prevPath = prevPathnameRef.current;
    prevPathnameRef.current = location.pathname;

    if (location.key === prevLocationKeyRef.current) {
      setDisplayLocation(location);
      return;
    }

    prevLocationKeyRef.current = location.key;

    // Dashboard shells handle their own section transitions.
    const sameDashboard = ["/admin", "/distributor", "/helper", "/beneficiary"].some(
      (prefix) => prevPath.startsWith(prefix) && location.pathname.startsWith(prefix),
    );
    if (sameDashboard || location.pathname === "/internal/login") {
      setDisplayLocation(location);
      window.scrollTo(0, 0);
      return;
    }

    activeTlRef.current?.kill();
    activeTlRef.current = null;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const overlay = overlayRef.current;
    const coral = coralLayerRef.current;
    const night = nightLayerRef.current;
    const badge = badgeRef.current;

    if (!overlay || !coral || !night || !badge) {
      setDisplayLocation(location);
      window.scrollTo(0, 0);
      return;
    }

    if (prefersReduced) {
      setDisplayLocation(location);
      window.scrollTo(0, 0);
      gsap.set(overlay, { pointerEvents: "none" });
      gsap.set([coral, night], { yPercent: 100 });
      gsap.set(badge, { y: 0, opacity: 0, scale: 1 });
      return;
    }

    gsap.set([coral, night], { yPercent: 100 });
    gsap.set(badge, { y: 18, opacity: 0, scale: 0.92 });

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
        { yPercent: 0, duration: 0.18, ease: "power3.inOut" },
      )
      .fromTo(
        night,
        { yPercent: 100 },
        { yPercent: 0, duration: 0.22, ease: "power3.inOut" },
        "-=0.12",
      )
      .fromTo(
        badge,
        { y: 18, opacity: 0, scale: 0.92 },
        { y: 0, opacity: 1, scale: 1, duration: 0.14, ease: "power2.out" },
        "-=0.08",
      )
      .add(() => {
        // Commit heavy route pages before the overlay starts revealing them.
        // This prevents GSAP/Lenis/3D mount work from interrupting the exit animation.
        flushSync(() => setDisplayLocation(location));
        window.scrollTo(0, 0);
      })
      .to(badge, {
        y: -14,
        opacity: 0,
        duration: 0.1,
        ease: "power2.in",
        delay: 0.03,
      })
      .to(
        night,
        { yPercent: -100, duration: 0.22, ease: "power3.inOut" },
        "-=0.03",
      )
      .to(
        coral,
        { yPercent: -100, duration: 0.2, ease: "power3.inOut" },
        "-=0.14",
      );
  }, [location]);

  useEffect(() => {
    return () => {
      activeTlRef.current?.kill();
      activeTlRef.current = null;
    };
  }, []);

  const targetTitle = location.pathname.startsWith("/donate/")
    ? "Demo Donation"
    : ROUTE_LABELS[location.pathname] ?? "A Little Detour";
  const isDashboardPath = ["/admin", "/distributor", "/helper", "/beneficiary"]
    .some((prefix) => displayLocation.pathname.startsWith(prefix));
  const contentKey = isDashboardPath ? displayLocation.pathname : displayLocation.key;

  return (
    <>
      <div key={contentKey}>{children(displayLocation)}</div>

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
