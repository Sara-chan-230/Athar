import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import AtharLogo from "../../components/ui/AtharLogo";

const SEEN_KEY = "athar-control-center-loaded";

/**
 * ATHAR loading experience — Dark Night field, the Athar mark drawing itself,
 * a coral core, an expanding Majorelle ripple, then a clean wipe into the
 * dashboard. Shown once per browser session and skipped entirely for
 * reduced-motion users. No artificial delays: the timeline runs as soon as
 * the shell is ready.
 */
export default function AdminLoader() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (sessionStorage.getItem(SEEN_KEY)) return false;
    return true;
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const ringsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const paths = Array.from(root.querySelectorAll<SVGPathElement>("svg path"));
      paths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      const dot = root.querySelector<SVGCircleElement>("svg circle");
      if (dot) gsap.set(dot, { scale: 0, transformOrigin: "50% 50%" });
      gsap.set(ringsRef.current?.children ?? [], { scale: 0.55, opacity: 0 });
      gsap.set(wordRef.current, { opacity: 0, letterSpacing: "0.6em" });

      const tl = gsap.timeline({
        onComplete: () => {
          sessionStorage.setItem(SEEN_KEY, "1");
          setVisible(false);
        },
      });

      tl.to(
        ringsRef.current?.children ?? [],
        {
          scale: 1,
          opacity: 1,
          duration: 0.7,
          ease: "expo.out",
          stagger: 0.12,
        },
        0,
      )
        .to(paths, { strokeDashoffset: 0, duration: 0.85, ease: "power2.inOut", stagger: 0.1 }, 0.1)
        .to(dot, { scale: 1, duration: 0.5, ease: "back.out(2.6)" }, 0.62)
        .to(wordRef.current, { opacity: 1, letterSpacing: "0.42em", duration: 0.6, ease: "power2.out" }, 0.5)
        .to(barRef.current, { width: "100%", duration: 0.85, ease: "power2.inOut" }, 0.35)
        .to(
          ringsRef.current?.children ?? [],
          { scale: 2.1, opacity: 0, duration: 0.7, ease: "power2.out", stagger: 0.08 },
          1.05,
        )
        .to(stageRef.current, { opacity: 0, y: -18, duration: 0.4, ease: "power2.in" }, 1.5)
        .to(root, { yPercent: -100, duration: 0.75, ease: "expo.inOut" }, 1.72);
    }, root);

    return () => ctx.revert();
  }, [visible]);

  if (!visible) return null;

  return (
    <div ref={rootRef} className="ath-loader" aria-hidden="true">
      <div ref={stageRef} className="ath-loader-stage">
        <div
          ref={ringsRef}
          style={{
            position: "absolute",
            top: 62,
            left: "50%",
            width: 0,
            height: 0,
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                position: "absolute",
                left: -64 - i * 22,
                top: -64 - i * 22,
                width: 128 + i * 44,
                height: 128 + i * 44,
                borderRadius: "999px",
                border:
                  i === 1
                    ? "1.5px solid rgba(255,107,74,.55)"
                    : "1.5px solid rgba(139,123,255,.5)",
              }}
            />
          ))}
        </div>

        <div style={{ position: "relative", zIndex: 1, display: "grid", placeItems: "center" }}>
          <AtharLogo size={92} variant="light" />
        </div>

        <div ref={wordRef} className="ath-loader-word">
          Human Impact Control Center
        </div>

        <div className="ath-loader-bar">
          <span ref={barRef} />
        </div>
      </div>
    </div>
  );
}
