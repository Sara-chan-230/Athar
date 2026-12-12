import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { isReducedMotion, useMeasure } from "../../hooks/motion";

export interface SeriesPoint {
  label: string;
  value: number;
}

interface AreaChartProps {
  data: SeriesPoint[];
  data2?: SeriesPoint[];
  legend?: [string, string];
  height?: number;
  color?: string;
  color2?: string;
  format?: (v: number) => string;
  ariaLabel?: string;
}

const PAD = { top: 18, right: 14, bottom: 26, left: 52 };

function smoothPath(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C ${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(
      p1[1] +
      (p2[1] - p0[1]) / 6
    ).toFixed(2)}, ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(
      p2[1] -
      (p3[1] - p1[1]) / 6
    ).toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

function compact(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `${Math.round(v / 1000)}k`;
  return `${Math.round(v)}`;
}

/**
 * Editorial area / line chart.
 * Animated path drawing on mount and on every filter change, with an
 * interactive crosshair tooltip.
 */
export default function AreaChart({
  data,
  data2,
  legend,
  height = 268,
  color = "#5B4BDB",
  color2 = "#FF6B4A",
  format = (v) => v.toLocaleString("en-US"),
  ariaLabel,
}: AreaChartProps) {
  const [wrapRef, width] = useMeasure<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const line2Ref = useRef<SVGPathElement>(null);
  const areaRef = useRef<SVGPathElement>(null);
  const cursorRef = useRef<SVGLineElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const dot2Ref = useRef<SVGCircleElement>(null);

  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);

  const w = Math.max(width || 720, 320);
  const h = height;
  const plotW = w - PAD.left - PAD.right;
  const plotH = h - PAD.top - PAD.bottom;

  const allValues = [...data.map((d) => d.value), ...(data2?.map((d) => d.value) ?? [])];
  const max = Math.max(...allValues, 1);
  const niceMax = max * 1.12;

  const xAt = (i: number, n: number) =>
    PAD.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yAt = (v: number) => PAD.top + plotH - (v / niceMax) * plotH;

  const pts = data.map((d, i) => [xAt(i, data.length), yAt(d.value)] as [number, number]);
  const pts2 = data2?.map((d, i) => [xAt(i, data2.length), yAt(d.value)] as [number, number]);

  const line = smoothPath(pts);
  const line2 = pts2 ? smoothPath(pts2) : "";
  const areaD = line ? `${line} L ${pts[pts.length - 1][0]} ${PAD.top + plotH} L ${pts[0][0]} ${PAD.top + plotH} Z` : "";

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    y: PAD.top + plotH - t * plotH,
    value: niceMax * t,
  }));

  const labelStep = Math.ceil(data.length / Math.max(4, Math.floor(w / 78)));

  /* — entrance / filter-change animation — */
  useLayoutEffect(() => {
    if (!line || isReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      if (areaRef.current) {
        tl.fromTo(
          areaRef.current,
          { opacity: 0, scaleY: 0.6, transformOrigin: "50% 100%" },
          { opacity: 1, scaleY: 1, duration: 0.9, ease: "power3.out" },
          0,
        );
      }
      if (lineRef.current) {
        tl.fromTo(
          lineRef.current,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.15, ease: "power2.inOut" },
          0,
        );
      }
      if (line2Ref.current) {
        tl.fromTo(
          line2Ref.current,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.15, ease: "power2.inOut" },
          0.14,
        );
      }
      if (dotRef.current) {
        tl.fromTo(dotRef.current, { scale: 0, transformOrigin: "center" }, { scale: 1, duration: 0.4, ease: "back.out(2)" }, 0.85);
      }
    }, svgRef);
    return () => ctx.revert();
  }, [line, line2, data, data2]);

  /* — tooltip geometry — */
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * w;
    const rel = (x - PAD.left) / plotW;
    const i = Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1))));
    const cx = xAt(i, data.length);
    const cy = yAt(data[i].value);

    setHover({ i, x: cx, y: cy });

    if (cursorRef.current) {
      gsap.to(cursorRef.current, { attr: { x1: cx, x2: cx }, opacity: 1, duration: 0.18 });
    }
    if (dotRef.current) {
      gsap.to(dotRef.current, { attr: { cx, cy }, opacity: 1, duration: 0.22, ease: "power2.out" });
    }
    if (dot2Ref.current && data2) {
      gsap.to(dot2Ref.current, {
        attr: { cx, cy: yAt(data2[i].value) },
        opacity: 1,
        duration: 0.22,
        ease: "power2.out",
      });
    }
  };

  const onLeave = () => {
    setHover(null);
    if (cursorRef.current) gsap.to(cursorRef.current, { opacity: 0, duration: 0.2 });
    if (dotRef.current) gsap.to(dotRef.current, { opacity: 0, duration: 0.2 });
    if (dot2Ref.current) gsap.to(dot2Ref.current, { opacity: 0, duration: 0.2 });
  };

  useEffect(() => {
    onLeave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const tipLeft = hover ? (hover.x / w) * 100 : 0;
  const tipTop = hover ? (hover.y / h) * 100 : 0;

  return (
    <div ref={wrapRef} style={{ position: "relative", width: "100%" }}>
      <svg
        ref={svgRef}
        className="ath-chart"
        viewBox={`0 0 ${w} ${h}`}
        height={h}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ touchAction: "pan-y" }}
      >
        <defs>
          <linearGradient id="athAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.30" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="athAreaStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color2} />
          </linearGradient>
        </defs>

        {/* grid */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              x2={w - PAD.right}
              y1={t.y}
              y2={t.y}
              stroke="rgba(18,16,43,0.08)"
              strokeDasharray={i === 0 ? "0" : "3 5"}
            />
            <text
              x={PAD.left - 10}
              y={t.y + 4}
              textAnchor="end"
              fontSize="10.5"
              fill="#8d89ad"
              fontFamily="Space Grotesk, sans-serif"
            >
              {compact(t.value)}
            </text>
          </g>
        ))}

        {/* x labels */}
        {data.map((d, i) =>
          i % labelStep === 0 || i === data.length - 1 ? (
            <text
              key={d.label + i}
              x={xAt(i, data.length)}
              y={h - 7}
              textAnchor="middle"
              fontSize="10.5"
              fill="#8d89ad"
              fontFamily="Space Grotesk, sans-serif"
            >
              {d.label}
            </text>
          ) : null,
        )}

        <path ref={areaRef} d={areaD} fill="url(#athAreaFill)" />
        <path
          ref={lineRef}
          d={line}
          fill="none"
          stroke="url(#athAreaStroke)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={0}
        />
        {line2 && (
          <path
            ref={line2Ref}
            d={line2}
            fill="none"
            stroke={color2}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1"
            pathLength={1}
            opacity="0.9"
          />
        )}

        <line
          ref={cursorRef}
          y1={PAD.top}
          y2={PAD.top + plotH}
          stroke="rgba(91,75,219,0.45)"
          strokeWidth="1"
          opacity="0"
        />
        <circle ref={dotRef} r="5" fill="#fff" stroke={color} strokeWidth="2.6" opacity="0" />
        <circle ref={dot2Ref} r="4.5" fill="#fff" stroke={color2} strokeWidth="2.4" opacity="0" />
      </svg>

      {hover && (
        <div
          className="ath-chart-tooltip"
          style={{ left: `${tipLeft}%`, top: `${tipTop}%` }}
        >
          <div style={{ opacity: 0.6, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            {data[hover.i].label}
          </div>
          <strong>{format(data[hover.i].value)}</strong>
          {data2 && (
            <div style={{ opacity: 0.75 }}>
              {legend?.[1] ?? "Compare"}: {format(data2[hover.i].value)}
            </div>
          )}
        </div>
      )}

      {legend && (
        <div className="ath-legend" style={{ marginTop: 6 }}>
          <span className="ath-legend-item">
            <span className="ath-legend-swatch" style={{ background: color }} />
            {legend[0]}
          </span>
          {data2 && (
            <span className="ath-legend-item">
              <span className="ath-legend-swatch" style={{ background: color2 }} />
              {legend[1]}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
