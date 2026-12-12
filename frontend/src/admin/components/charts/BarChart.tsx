import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { isReducedMotion, useMeasure } from "../../hooks/motion";
import type { SeriesPoint } from "./AreaChart";

interface BarChartProps {
  data: SeriesPoint[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
  ariaLabel?: string;
}

const PAD = { top: 14, right: 12, bottom: 26, left: 12 };

/** Vertical bar chart with animated grow-in and hover readout. */
export default function BarChart({
  data,
  height = 240,
  color = "#5B4BDB",
  format = (v) => v.toLocaleString("en-US"),
  ariaLabel,
}: BarChartProps) {
  const [wrapRef, width] = useMeasure<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const barsRef = useRef<SVGGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const w = Math.max(width || 640, 280);
  const h = height;

  const max = Math.max(...data.map((d) => d.value), 1);
  const niceMax = max * 1.14;

  useLayoutEffect(() => {
    const bars = barsRef.current?.querySelectorAll("rect");
    if (!bars || bars.length === 0 || isReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        bars,
        { scaleY: 0, transformOrigin: "50% 100%" },
        {
          scaleY: 1,
          duration: 0.85,
          ease: "power3.out",
          stagger: { each: 0.055, from: "start" },
        },
      );
    }, svgRef);
    return () => ctx.revert();
  }, [data, w]);

  const labelStep = Math.ceil(data.length / Math.max(4, Math.floor(w / 70)));

  const innerW = w - PAD.left - PAD.right;
  const innerH = h - PAD.top - PAD.bottom;
  const slot = innerW / data.length;
  const barW = Math.min(slot * 0.56, 46);

  return (
    <div ref={wrapRef} style={{ position: "relative", width: "100%" }}>
      <svg
        ref={svgRef}
        className="ath-chart"
        viewBox={`0 0 ${w} ${h}`}
        height={h}
        role="img"
        aria-label={ariaLabel}
      >
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line
            key={t}
            x1={PAD.left}
            x2={w - PAD.right}
            y1={PAD.top + innerH - t * innerH}
            y2={PAD.top + innerH - t * innerH}
            stroke="rgba(18,16,43,0.07)"
            strokeDasharray="3 5"
          />
        ))}

        <g ref={barsRef}>
          {data.map((d, i) => {
            const bh = (d.value / niceMax) * innerH;
            const x = PAD.left + i * slot + (slot - barW) / 2;
            const y = PAD.top + innerH - bh;
            const active = hover === i;
            return (
              <g key={d.label + i}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(bh, 2)}
                  rx={Math.min(8, barW / 2.6)}
                  fill={active ? "#FF6B4A" : color}
                  opacity={hover === null || active ? 1 : 0.4}
                  style={{
                    transition: "fill .25s ease, opacity .25s ease",
                    cursor: "pointer",
                  }}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover((v) => (v === i ? null : v))}
                />
                {active && (
                  <text
                    x={x + barW / 2}
                    y={y - 8}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="#16123A"
                    fontFamily="Space Grotesk, sans-serif"
                  >
                    {format(d.value)}
                  </text>
                )}
                {(i % labelStep === 0 || i === data.length - 1) && (
                  <text
                    x={x + barW / 2}
                    y={h - 8}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#8d89ad"
                    fontFamily="Space Grotesk, sans-serif"
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        <line
          x1={PAD.left}
          x2={w - PAD.right}
          y1={PAD.top + innerH}
          y2={PAD.top + innerH}
          stroke="rgba(18,16,43,0.16)"
        />
      </svg>
    </div>
  );
}
