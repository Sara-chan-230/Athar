import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ */
/* Reduced-motion preference (live)                                    */
/* ------------------------------------------------------------------ */

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export const isReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isCoarsePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/* ------------------------------------------------------------------ */
/* Section reveal — GSAP ScrollTrigger staggered entrance              */
/* ------------------------------------------------------------------ */

interface RevealOptions {
  stagger?: number;
  y?: number;
  start?: string;
  delay?: number;
}

export function useSectionReveal(
  ref: React.RefObject<HTMLElement | null>,
  options: RevealOptions = {},
  deps: unknown[] = [],
) {
  const { stagger = 0.07, y = 26, start = "top 84%", delay = 0 } = options;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const targets = Array.from(el.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (targets.length === 0) return;

    if (isReducedMotion()) {
      gsap.set(targets, { opacity: 1, y: 0, clearProps: "transform" });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(targets, { opacity: 0, y });
      gsap.to(targets, {
        opacity: 1,
        y: 0,
        duration: 0.75,
        delay,
        stagger,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start,
          once: true,
        },
      });
    }, el);

    ScrollTrigger.refresh();
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...deps]);
}

/* ------------------------------------------------------------------ */
/* Page entrance — staggered reveal for the active admin view          */
/* ------------------------------------------------------------------ */

export function usePageEnter(
  ref: React.RefObject<HTMLElement | null>,
  deps: unknown[] = [],
) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const targets = Array.from(el.querySelectorAll<HTMLElement>("[data-enter]"));
    if (targets.length === 0) return;

    if (isReducedMotion()) {
      gsap.set(targets, { opacity: 1, y: 0 });
      ScrollTrigger.refresh();
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.62,
          stagger: 0.055,
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }, el);

    ScrollTrigger.refresh();
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...deps]);
}

/* ------------------------------------------------------------------ */
/* Tilt — subtle 3D depth on hover (pointer devices only)             */
/* ------------------------------------------------------------------ */

export function useTilt(
  ref: React.RefObject<HTMLElement | null>,
  options: { max?: number; scale?: number; enabled?: boolean } = {},
) {
  const { max = 7, scale = 1.012, enabled = true } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || isReducedMotion() || isCoarsePointer()) return;

    gsap.set(el, { transformPerspective: 900, transformStyle: "preserve-3d" });

    const rotX = gsap.quickTo(el, "rotationX", { duration: 0.55, ease: "power3.out" });
    const rotY = gsap.quickTo(el, "rotationY", { duration: 0.55, ease: "power3.out" });
    const lift = gsap.quickTo(el, "y", { duration: 0.55, ease: "power3.out" });
    const zoom = gsap.quickTo(el, "scale", { duration: 0.55, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      rotY((px - 0.5) * max * 2);
      rotX((0.5 - py) * max * 2);
      lift(-4);
      zoom(scale);
    };

    const onLeave = () => {
      rotX(0);
      rotY(0);
      lift(0);
      zoom(1);
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.set(el, { clearProps: "transform" });
    };
  }, [ref, max, scale, enabled]);
}

/* ------------------------------------------------------------------ */
/* Magnetic hover — buttons drift toward the pointer                   */
/* ------------------------------------------------------------------ */

export function useMagnetic(
  ref: React.RefObject<HTMLElement | null>,
  strength = 0.28,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || isReducedMotion() || isCoarsePointer()) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      xTo((e.clientX - (rect.left + rect.width / 2)) * strength);
      yTo((e.clientY - (rect.top + rect.height / 2)) * strength);
    };
    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.set(el, { clearProps: "transform" });
    };
  }, [ref, strength]);
}

/* ------------------------------------------------------------------ */
/* Animated number counter                                             */
/* ------------------------------------------------------------------ */

export function useCountUp(
  value: number,
  options: { duration?: number; decimals?: number } = {},
) {
  const { duration = 1.5, decimals = 0 } = options;
  const [display, setDisplay] = useState(() =>
    isReducedMotion() ? value : 0,
  );
  const prevRef = useRef(isReducedMotion() ? value : 0);

  useEffect(() => {
    if (isReducedMotion()) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const proxy = { v: prevRef.current };
    const tween = gsap.to(proxy, {
      v: value,
      duration,
      ease: "power2.out",
      onUpdate: () => setDisplay(proxy.v),
      onComplete: () => {
        prevRef.current = value;
        setDisplay(value);
      },
    });

    return () => {
      tween.kill();
      prevRef.current = value;
    };
  }, [value, duration]);

  return display.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

export function useMeasure<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0;
      setWidth(w);
    });
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  return [ref, width] as const;
}
