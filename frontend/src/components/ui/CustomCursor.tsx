import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function CustomCursor({ reducedMotion }: { reducedMotion: boolean }) {
  const curRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = curRef.current;
    if (!el || reducedMotion || typeof window === "undefined") return;
    if (window.matchMedia("(hover: none)").matches) return;

    const qx = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3.out" });
    const qy = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      qx(e.clientX);
      qy(e.clientY);
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest("a, button, [data-cursor-hover]");
      gsap.to(el, { scale: interactive ? 3.2 : 1, duration: 0.25, overwrite: "auto" });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      ref={curRef}
      id="cur"
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 -mt-[7px] -ml-[7px] hidden h-3.5 w-3.5 rounded-full bg-cor mix-blend-difference md:block"
    />
  );
}
