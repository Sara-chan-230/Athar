// Shared 60fps mutable store read inside R3F/Three.js animation loops with zero React re-renders.

export const experienceStore = {
  soundEnabled: false,
  reducedMotion: false,
  // 3D Orange Ball journey across sections after the map:
  ballVisibility: 0, // 0..1 fade in as #how enters viewport
  ballHop1: 0, // 0 (on 'i' in #how) -> 1 (on 'i' in #direct-impact)
  ballHop2: 0, // 0 (on 'i' in #direct-impact) -> 1 (zoomed center of #pages-finale Athar logo)
  logoArcsProgress: 0, // 0..1 drawing the 3 concentric Athar arcs one after one
  dot1El: null as HTMLElement | null,
  dot2El: null as HTMLElement | null,
  logoCenterEl: null as HTMLElement | null,
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeExperience(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyExperience(): void {
  listeners.forEach((fn) => fn());
}
