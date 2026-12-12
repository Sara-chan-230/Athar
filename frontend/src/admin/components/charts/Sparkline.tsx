import { useEffect, useRef } from "react";
import gsap from "gsap";
import { isReducedMotion } from "../../hooks/motion";

interface SparklineProps {
  data: number[];
  color?: string;
  height?: number;
  /** Draw the line on mount / data change */
  animate?: boolean;
  className?: string;
}

/** Minimal inline trend line used inside KPI cards. */
export default function Sparkline({
  data,
  color = "#5B4BDB",
  height = 40,
  animate = true,
  className = "",
}: SparklineProps) {
  const pathRef = useRef<SVGPathElement>(null);
  const w = 160;
  const h = height;

  if (data.length < 2) data = [0, 0];

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - 4 - ((v - min) / range) * (h - 8);
    return [x, y] as [number, number];
  });

  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${
      p2[0] - (p3[0] - p1[0]) / 6
    } ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
  }

  const area = `${d} L ${w} ${h} L 0 ${h} Z`;
  const uid = `spark-${color.replace("#", "")}-${data.length}`;

  useEffect(() => {
    const path = pathRef.current;
    if (!path || !animate || isReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        path,
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1.1, ease: "power2.out" },
      );
    });
    return () => ctx.revert();
  }, [d, animate]);

  return (
    <svg
      className={className}
      viewBox={`0 0 ${w} ${h}`}
      width="100%"
      height={height}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${uid})`} />
      <path
        ref={pathRef}
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={0}
      />
      <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="3" fill={color} />
    </svg>
  );
}
