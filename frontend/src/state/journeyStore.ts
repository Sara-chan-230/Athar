// Shared 60fps store for Athar's continuous 6-stage scroll journey.
// Mutable properties are read directly inside R3F useFrame loops with zero React re-renders.

export type QualityTier = "high" | "medium" | "low";

export interface RippleImpulse {
  u: number;
  v: number;
  strength: number;
  radius: number;
}

export interface WorldParams {
  progress: number;
  stageIndex: number; // 0..5
  sunY: number;
  sunZ: number;
  daylight: number; // 0 (Fajr) -> 1 (Awakened Day)
  dawnFactor: number; // peaks during Stage 2-3 sunrise
  mistFactor: number; // peaks in Stage 1, fades by Stage 3
  starFactor: number; // Stage 1 stars fading out in Stage 2
  cloudGlow: number; // Stage 2-4 illuminated pink/golden clouds
  birdFactor: number; // Stage 2-3 distant flying birds
  lanternFactor: number; // Stage 3+ glowing shoreline lanterns
  rippleFactor: number; // Stage 4 central expanding water ripples
  goldenPulseFactor: number; // Stage 5 concentric light waves
  logoTransform: number; // 0 -> 1 across Stage 6 (0.84..1.0)
  nightFinalFactor: number; // Stage 6 deep #1A1033 Night backdrop
}

export const SUN_WORLD_Z = -74;

export const journeyStore = {
  scrollProgress: 0,
  pointerNdc: { x: 0, y: 0 },
  deviceTilt: { x: 0, y: 0 },
  rippleQueue: [] as RippleImpulse[],
  soundEnabled: false,
  reducedMotion: false,
  quality: "high" as QualityTier,
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeJourney(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyJourney(): void {
  listeners.forEach((fn) => fn());
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 0.0001));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes coherent environmental parameters from normalized scroll progress [0..1].
 */
export function computeWorldParams(rawProgress: number): WorldParams {
  const p = clamp01(rawProgress);

  let stageIndex = 0;
  if (p >= 0.84) stageIndex = 5;
  else if (p >= 0.70) stageIndex = 4;
  else if (p >= 0.52) stageIndex = 3;
  else if (p >= 0.34) stageIndex = 2;
  else if (p >= 0.16) stageIndex = 1;

  // Sun rises from just below mountain saddle (-2.6) up into daytime sky (+6.2),
  // then centers smoothly at y=4.0 for the Stage 5-6 camera approach.
  const riseEarly = smoothstep(0.02, 0.42, p);
  const riseHigh = smoothstep(0.32, 0.65, p);
  const centerForLogo = smoothstep(0.68, 0.86, p);
  const sunY = lerp(-2.6, 3.2, riseEarly) + riseHigh * 3.0 - centerForLogo * 2.2;

  const daylight = smoothstep(0.14, 0.48, p) * (1 - smoothstep(0.76, 0.90, p));
  const dawnFactor = smoothstep(0.10, 0.28, p) * (1 - smoothstep(0.50, 0.72, p));
  const mistFactor = (1 - smoothstep(0.18, 0.44, p)) * 0.92;
  const starFactor = 1 - smoothstep(0.08, 0.30, p);
  const cloudGlow = smoothstep(0.14, 0.34, p) * (1 - smoothstep(0.75, 0.88, p));
  const birdFactor = smoothstep(0.16, 0.26, p) * (1 - smoothstep(0.56, 0.70, p));
  const lanternFactor = smoothstep(0.30, 0.46, p) * (1 - smoothstep(0.76, 0.88, p));
  const rippleFactor = smoothstep(0.48, 0.60, p) * (1 - smoothstep(0.78, 0.88, p));
  const goldenPulseFactor = smoothstep(0.68, 0.76, p) * (1 - smoothstep(0.86, 0.93, p));
  const logoTransform = smoothstep(0.82, 0.99, p);
  const nightFinalFactor = smoothstep(0.80, 0.92, p);

  return {
    progress: p,
    stageIndex,
    sunY,
    sunZ: SUN_WORLD_Z,
    daylight,
    dawnFactor,
    mistFactor,
    starFactor,
    cloudGlow,
    birdFactor,
    lanternFactor,
    rippleFactor,
    goldenPulseFactor,
    logoTransform,
    nightFinalFactor,
  };
}

export const LAKE_WIDTH = 140;
export const LAKE_DEPTH = 110;
export const LAKE_CENTER_Z = -34;

export function worldToLakeUv(wx: number, wz: number): { u: number; v: number } {
  return {
    u: wx / LAKE_WIDTH + 0.5,
    v: (LAKE_CENTER_Z - wz) / LAKE_DEPTH + 0.5,
  };
}

export function enqueueLakeRipple(
  u: number,
  v: number,
  strength = 0.32,
  radius = 0.018,
): void {
  if (journeyStore.reducedMotion) return;
  if (journeyStore.rippleQueue.length > 16) {
    journeyStore.rippleQueue.shift();
  }
  journeyStore.rippleQueue.push({ u, v, strength, radius });
}
