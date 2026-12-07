import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { computeWorldParams, journeyStore, SUN_WORLD_Z } from "../../state/journeyStore";

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export default function CameraRig() {
  const currentPos = useRef(new THREE.Vector3(0, 3.3, 11.5));
  const currentTarget = useRef(new THREE.Vector3(0, 1.4, SUN_WORLD_Z));
  const lookVec = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / Math.max(state.size.height, 1);
    const w = computeWorldParams(journeyStore.scrollProgress);
    const p = w.progress;

    // Responsive final viewing distance so the complete Athar logo never clips on mobile or desktop
    const finalDist = Math.max(24.5, 15.8 / Math.min(aspect, 1.0));
    const logoOffsetY = aspect < 0.75 ? -1.8 : -1.3;

    const keyframes = [
      // Stage 1 (Fajr): Elevated view — lake lower half, starry sky & mountain ridge upper half
      { t: 0.0, pos: [0, 3.3, 11.5], target: [0, 1.4, SUN_WORLD_Z], fov: 44 },
      // Stage 2 (First Light): Advance gently toward horizon as Sun emerges
      { t: 0.22, pos: [0, 2.75, 2.5], target: [0, 1.8, SUN_WORLD_Z], fov: 45 },
      // Stage 3 (World Awakens): Slight rise taking in islands, lanterns, and birds
      { t: 0.42, pos: [0, 3.35, -7.5], target: [0, 3.1, SUN_WORLD_Z], fov: 45 },
      // Stage 4 (Ripple of Impact): Lower close to lake surface to emphasize ripples & reflection
      { t: 0.60, pos: [0, 1.05, -19.5], target: [0, 1.2, SUN_WORLD_Z], fov: 46 },
      // Stage 5 (Golden Moment): Deliberate zoom toward the glowing sun
      { t: 0.78, pos: [0, 3.2, -45.0], target: [0, w.sunY, SUN_WORLD_Z], fov: 44 },
      // Stage 6a (Sun fills viewport before flattening)
      { t: 0.87, pos: [0, w.sunY, SUN_WORLD_Z + 12.2], target: [0, w.sunY, SUN_WORLD_Z], fov: 44 },
      // Stage 6b (Final Logo settles dead-center with space below for final CTA)
      {
        t: 1.0,
        pos: [0, w.sunY + logoOffsetY, SUN_WORLD_Z + finalDist],
        target: [0, w.sunY + logoOffsetY, SUN_WORLD_Z],
        fov: 44,
      },
    ];

    let i = 0;
    while (i < keyframes.length - 2 && p > keyframes[i + 1].t) {
      i++;
    }
    const a = keyframes[i];
    const b = keyframes[i + 1];
    const span = Math.max(b.t - a.t, 0.0001);
    const localT = easeInOutCubic(THREE.MathUtils.clamp((p - a.t) / span, 0, 1));

    // Gentle window parallax that fades cleanly to 0 for the centered final Athar logo
    const parallaxFade = 1.0 - THREE.MathUtils.smoothstep(w.logoTransform, 0.2, 0.85);
    const tiltX =
      (journeyStore.reducedMotion ? 0 : journeyStore.deviceTilt.x * 0.5 + journeyStore.pointerNdc.x * 0.35) *
      parallaxFade;
    const tiltY =
      (journeyStore.reducedMotion ? 0 : journeyStore.deviceTilt.y * 0.35 + journeyStore.pointerNdc.y * 0.2) *
      parallaxFade;

    const desiredPosX = THREE.MathUtils.lerp(a.pos[0], b.pos[0], localT) + tiltX;
    const desiredPosY = THREE.MathUtils.lerp(a.pos[1], b.pos[1], localT) + tiltY;
    const desiredPosZ = THREE.MathUtils.lerp(a.pos[2], b.pos[2], localT);

    const desiredTgtX = THREE.MathUtils.lerp(a.target[0], b.target[0], localT) + tiltX * 0.25;
    const desiredTgtY = THREE.MathUtils.lerp(a.target[1], b.target[1], localT) + tiltY * 0.15;
    const desiredTgtZ = THREE.MathUtils.lerp(a.target[2], b.target[2], localT);

    const damp = journeyStore.reducedMotion ? 100 : 4.6;
    currentPos.current.x = THREE.MathUtils.damp(currentPos.current.x, desiredPosX, damp, delta);
    currentPos.current.y = THREE.MathUtils.damp(currentPos.current.y, desiredPosY, damp, delta);
    currentPos.current.z = THREE.MathUtils.damp(currentPos.current.z, desiredPosZ, damp, delta);

    currentTarget.current.x = THREE.MathUtils.damp(currentTarget.current.x, desiredTgtX, damp, delta);
    currentTarget.current.y = THREE.MathUtils.damp(currentTarget.current.y, desiredTgtY, damp, delta);
    currentTarget.current.z = THREE.MathUtils.damp(currentTarget.current.z, desiredTgtZ, damp, delta);

    cam.position.copy(currentPos.current);
    lookVec.current.copy(currentTarget.current);
    cam.lookAt(lookVec.current);

    const desiredFov = THREE.MathUtils.lerp(a.fov, b.fov, localT);
    if (Math.abs(cam.fov - desiredFov) > 0.05) {
      cam.fov = THREE.MathUtils.damp(cam.fov, desiredFov, 4.0, delta);
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
