import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  EffectComposer,
  Bloom,
  DepthOfField,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import * as THREE from "three";
import Sky from "./Sky";
import Lake from "./Lake";
import Landscape from "./Landscape";
import SunAndLogo from "./SunAndLogo";
import CameraRig from "./CameraRig";
import {
  computeWorldParams,
  journeyStore,
  notifyJourney,
  type QualityTier,
} from "../../state/journeyStore";

const FOG_NIGHT = new THREE.Color("#1A1033");
const FOG_DAWN = new THREE.Color("#C4B5FD");
const FOG_DAY = new THREE.Color("#E9E5FF");

interface EnvProps {
  onQualityChange: (tier: QualityTier) => void;
  onDprChange: (dpr: number) => void;
}

function EnvironmentController({ onQualityChange, onDprChange }: EnvProps) {
  const fogRef = useRef<THREE.FogExp2>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const fogCol = useRef(new THREE.Color("#1A1033"));
  const fpsAccum = useRef({ frames: 0, elapsed: 0, downgradedAt: 0 });

  useFrame((_, delta) => {
    const w = computeWorldParams(journeyStore.scrollProgress);

    if (fogRef.current) {
      fogCol.current
        .copy(FOG_NIGHT)
        .lerp(FOG_DAWN, w.dawnFactor * 0.78)
        .lerp(FOG_DAY, w.daylight * 0.5)
        .lerp(FOG_NIGHT, w.nightFinalFactor);
      fogRef.current.color.copy(fogCol.current);
      fogRef.current.density = (0.011 + w.mistFactor * 0.008) * (1 - w.nightFinalFactor * 0.65);
    }

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(0.28, 0.92, w.daylight) * (1 - w.nightFinalFactor * 0.5);
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.3, 0.85, w.daylight) * (1 - w.nightFinalFactor * 0.5);
    }

    // Adaptive FPS scaler
    const now = performance.now();
    fpsAccum.current.frames += 1;
    fpsAccum.current.elapsed += delta;

    if (fpsAccum.current.elapsed >= 1.5) {
      const fps = fpsAccum.current.frames / fpsAccum.current.elapsed;
      fpsAccum.current.frames = 0;
      fpsAccum.current.elapsed = 0;

      if (now - fpsAccum.current.downgradedAt > 2500) {
        if (fps < 26 && journeyStore.quality !== "low") {
          journeyStore.quality = "low";
          fpsAccum.current.downgradedAt = now;
          onQualityChange("low");
          onDprChange(0.85);
          notifyJourney();
        } else if (fps < 38 && journeyStore.quality === "high") {
          journeyStore.quality = "medium";
          fpsAccum.current.downgradedAt = now;
          onQualityChange("medium");
          onDprChange(1.1);
          notifyJourney();
        }
      }
    }
  });

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={["#1A1033", 0.014]} />
      <ambientLight ref={ambientRef} intensity={0.32} color="#C4B5FD" />
      <hemisphereLight ref={hemiRef} args={["#C4B5FD", "#1A1033", 0.4]} />
    </>
  );
}

function PostEffects({ quality }: { quality: QualityTier }) {
  if (quality === "low") return null;

  if (quality === "medium") {
    return (
      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={1.05} luminanceSmoothing={0.22} mipmapBlur intensity={0.78} />
        <Vignette eskil={false} offset={0.22} darkness={0.42} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom luminanceThreshold={1.05} luminanceSmoothing={0.22} mipmapBlur intensity={0.85} />
      <DepthOfField focusDistance={0.018} focalLength={0.032} bokehScale={1.15} />
      <Noise opacity={0.018} />
      <Vignette eskil={false} offset={0.22} darkness={0.42} />
    </EffectComposer>
  );
}

export default function WorldScene() {
  const [quality, setQuality] = useState<QualityTier>("high");
  const [dpr, setDpr] = useState<number | [number, number]>([1, 1.75]);

  const simResolution = quality === "low" ? 128 : 256;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 3.3, 11.5], fov: 44, near: 0.1, far: 300 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <EnvironmentController
          onQualityChange={setQuality}
          onDprChange={(val) => setDpr(val)}
        />
        <Sky />
        <Lake simResolution={simResolution} />
        <Landscape />
        <SunAndLogo />
        <CameraRig />
        <PostEffects quality={quality} />
      </Canvas>
    </div>
  );
}
