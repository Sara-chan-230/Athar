import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

interface AuthTransitionProps {
  mode: "login" | "register";
  reducedMotion: boolean;
  onTransitionMidpoint?: () => void;
  children: (activeMode: "login" | "register") => ReactNode;
}

export default function AuthTransition({
  mode,
  reducedMotion,
  onTransitionMidpoint,
  children,
}: AuthTransitionProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const renderedModeRef = useRef<"login" | "register">(mode);
  const isFirstMount = useRef(true);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (!reducedMotion) {
        gsap.fromTo(
          card.querySelectorAll("[data-auth-stagger]"),
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.05, ease: "power3.out" },
        );
      }
      return;
    }

    if (mode === renderedModeRef.current) return;

    if (reducedMotion) {
      renderedModeRef.current = mode;
      onTransitionMidpoint?.();
      return;
    }

    const toRegister = mode === "register";
    tlRef.current?.kill();

    const tl = gsap.timeline();
    tlRef.current = tl;

    tl.to(card, {
      z: 45,
      rotateY: toRegister ? -88 : 88,
      scale: 0.92,
      opacity: 0,
      duration: 0.38,
      ease: "power3.in",
    })
      .add(() => {
        renderedModeRef.current = mode;
        onTransitionMidpoint?.();
      })
      .set(card, {
        rotateY: toRegister ? 88 : -88,
        z: 45,
        scale: 0.92,
        opacity: 0,
      })
      .to(card, {
        rotateY: 0,
        z: 0,
        scale: 1,
        opacity: 1,
        duration: 0.46,
        ease: "power3.out",
      })
      .fromTo(
        card.querySelectorAll("[data-auth-stagger]"),
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform,opacity",
        },
        "-=0.22",
      );

    return () => {
      tl.kill();
    };
  }, [mode, reducedMotion, onTransitionMidpoint]);

  return (
    <div style={{ perspective: "1600px" }} className="w-full">
      <div
        ref={cardRef}
        style={{
          transformStyle: "preserve-3d",
          backfaceVisibility: "hidden",
        }}
        className="w-full rounded-[28px] bg-white p-7 text-[#12102B] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.65)] will-change-transform sm:p-10"
      >
        {children(mode)}
      </div>
    </div>
  );
}
