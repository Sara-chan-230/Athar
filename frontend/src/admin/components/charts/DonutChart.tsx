import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { isReducedMotion } from "../../hooks/motion";

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  format?: (v: number) => string;
  ariaLabel?: string;
}

/**
 * Radial status breakdown. Segments draw in with a staggered sweep;
 * hovering a segment brings its readout into the centre.
 */
export default function DonutChart({
  slices,
  size = 208,
  thickness = 20,
  centerLabel,
  centerValue,
  format = (v) => v.toLocaleString("en-US"),
  ariaLabel,
}: DonutChartProps) {
  const ref = useRef<SVGGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = 3;

  useLayoutEffect(() => {
    const segs = ref.current?.querySelectorAll<SVGCircleElement>("circle[data-seg]");
    if (!segs || segs.length === 0 || isReducedMotion()) return;
    const ctx = gsap.context(() => {
      // Segments grow from their own start point by animating the dash length.
      gsap.fromTo(
        segs,
        { strokeDasharray: (_i: number, el: Element) => `0 ${Number(el.getAttribute("data-c"))}` },
        {
          strokeDasharray: (_i: number, el: Element) =>
            `${Number(el.getAttribute("data-len"))} ${Number(el.getAttribute("data-c"))}`,
          duration: 1.05,
          ease: "power3.out",
          stagger: 0.11,
        },
      );
      gsap.fromTo(
        wrapRef.current,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.8, ease: "expo.out" },
      );
    });
    return () => ctx.revert();
  }, [slices]);

  let offset = 0;
  const segments = slices.map((s) => {
    const len = (s.value / total) * c;
    const seg = { ...s, len, offset };
    offset += len;
    return seg;
  });

  const activeSlice = active !== null ? slices[active] : null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 26,
        flexWrap: "wrap",
        justifyContent: "center",
      }}
    >
      <div ref={wrapRef} style={{ position: "relative", width: size, height: size, flex: "none" }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel}>
          <g ref={ref} transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="rgba(18,16,43,0.07)"
              strokeWidth={thickness}
            />
            {segments.map((s, i) => (
              <circle
                key={s.label}
                data-seg
                data-len={Math.max(s.len - gap, 1)}
                data-c={c}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={active === i ? thickness + 5 : thickness}
                strokeDasharray={`${Math.max(s.len - gap, 1)} ${c}`}
                strokeDashoffset={-s.offset}
                strokeLinecap="round"
                style={{
                  transition: "stroke-width .3s ease, opacity .3s ease",
                  opacity: active === null || active === i ? 1 : 0.35,
                  cursor: "pointer",
                }}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive((v) => (v === i ? null : v))}
              />
            ))}
          </g>
        </svg>

        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          <div>
            <div
              className="ath-serif ath-tnum"
              style={{ fontSize: activeSlice ? 28 : 34, lineHeight: 1, color: "var(--ath-ink)" }}
            >
              {activeSlice ? format(activeSlice.value) : centerValue}
            </div>
            <div
              style={{
                marginTop: 6,
                fontSize: 10.5,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: activeSlice ? activeSlice.color : "var(--ath-mute)",
                fontWeight: 600,
              }}
            >
              {activeSlice ? activeSlice.label : centerLabel}
            </div>
          </div>
        </div>
      </div>

      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: 9,
          minWidth: 168,
        }}
      >
        {slices.map((s, i) => (
          <li
            key={s.label}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive((v) => (v === i ? null : v))}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              fontSize: 12.5,
              color: active === i ? "var(--ath-ink)" : "var(--ath-mute)",
              cursor: "pointer",
              transition: "color .25s ease",
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 3,
                background: s.color,
                flex: "none",
              }}
            />
            <span style={{ flex: 1 }}>{s.label}</span>
            <strong className="ath-tnum" style={{ color: "var(--ath-ink)", fontWeight: 600 }}>
              {format(s.value)}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
