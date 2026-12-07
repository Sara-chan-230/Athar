import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  SUN_SPHERE_VERTEX,
  SUN_SPHERE_FRAGMENT,
  ATHAR_LOGO_VERTEX,
  ATHAR_LOGO_FRAGMENT,
} from "./Shaders";
import { computeWorldParams, journeyStore, SUN_WORLD_Z } from "../../state/journeyStore";

// Radial atmospheric corona & volumetric light rays shader
const RAYS_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const RAYS_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uOpacity;
uniform float uGoldenPulse;
uniform float uDaylight;

varying vec2 vUv;

void main() {
  float r = length(vUv);
  float angle = atan(vUv.y, vUv.x);

  // Soft radial corona glow
  float corona = exp(-r * 3.4) * 0.72 + exp(-r * 8.5) * 0.55;

  // Volumetric rotating light rays
  float ray1 = pow(max(0.0, sin(angle * 7.0 + uTime * 0.14)), 4.0);
  float ray2 = pow(max(0.0, cos(angle * 11.0 - uTime * 0.09)), 5.0);
  float rays = (ray1 * 0.55 + ray2 * 0.45) * exp(-r * 2.6) * smoothstep(0.12, 0.35, r);

  // Stage 5: Expanding concentric light waves radiating from the sun
  float waveRing = 0.0;
  if (uGoldenPulse > 0.01) {
    float wavePhase = fract(r * 2.4 - uTime * 0.45);
    waveRing = exp(-pow((wavePhase - 0.5) * 7.5, 2.0)) * smoothstep(1.0, 0.25, r) * uGoldenPulse;
  }

  vec3 colCoral    = vec3(1.15, 0.45, 0.42);
  vec3 colBlush    = vec3(0.98, 0.68, 0.84);
  vec3 colLavender = vec3(0.77, 0.71, 0.99);

  vec3 col = mix(colCoral, colBlush, uDaylight * 0.35) * (corona + rays * 0.65);
  col += mix(colLavender, colCoral, 0.4) * waveRing * 0.9;

  float alpha = (corona * 0.75 + rays * 0.42 + waveRing * 0.55) * smoothstep(1.0, 0.55, r) * uOpacity;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

export default function SunAndLogo() {
  const groupRef = useRef<THREE.Group>(null);
  const sphereMatRef = useRef<THREE.ShaderMaterial>(null);
  const raysMatRef = useRef<THREE.ShaderMaterial>(null);
  const logoMatRef = useRef<THREE.ShaderMaterial>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const sunPointRef = useRef<THREE.PointLight>(null);

  const sphereUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDaylight: { value: 0 },
      uFlatten: { value: 0 },
      uOpacity: { value: 1 },
    }),
    [],
  );

  const raysUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uGoldenPulse: { value: 0 },
      uDaylight: { value: 0 },
    }),
    [],
  );

  const logoUniforms = useMemo(
    () => ({
      uTransform: { value: 0 },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const w = computeWorldParams(journeyStore.scrollProgress);
    const elapsed = state.clock.getElapsedTime();

    if (groupRef.current) {
      groupRef.current.position.set(0, w.sunY, SUN_WORLD_Z);
    }

    // Cross-fade 3D Sun sphere smoothly into the SDF Athar Logo plane in Stage 6
    const sphereFadeOut = 1.0 - THREE.MathUtils.smoothstep(w.logoTransform, 0.03, 0.16);
    const logoFadeIn = THREE.MathUtils.smoothstep(w.logoTransform, 0.02, 0.14);
    const flatten = THREE.MathUtils.smoothstep(w.logoTransform, 0.0, 0.14);

    if (sphereMatRef.current) {
      sphereMatRef.current.uniforms.uTime.value += delta;
      sphereMatRef.current.uniforms.uDaylight.value = w.daylight;
      sphereMatRef.current.uniforms.uFlatten.value = flatten;
      sphereMatRef.current.uniforms.uOpacity.value = sphereFadeOut;
    }

    if (raysMatRef.current) {
      raysMatRef.current.uniforms.uTime.value = elapsed;
      const sunVisibility = THREE.MathUtils.smoothstep(w.sunY, -3.2, 0.5);
      raysMatRef.current.uniforms.uOpacity.value =
        sunVisibility * (1.0 - THREE.MathUtils.smoothstep(w.logoTransform, 0.1, 0.45));
      raysMatRef.current.uniforms.uGoldenPulse.value = w.goldenPulseFactor;
      raysMatRef.current.uniforms.uDaylight.value = w.daylight;
    }

    if (logoMatRef.current) {
      logoMatRef.current.uniforms.uTransform.value = w.logoTransform;
      logoMatRef.current.uniforms.uTime.value = elapsed;
      logoMatRef.current.uniforms.uOpacity.value = logoFadeIn;
    }

    if (sunLightRef.current) {
      sunLightRef.current.position.set(0, Math.max(w.sunY, 0.5), SUN_WORLD_Z + 12);
      sunLightRef.current.intensity = (0.35 + w.daylight * 1.45) * (1.0 - w.nightFinalFactor * 0.8);
    }
    if (sunPointRef.current) {
      sunPointRef.current.intensity = (2.2 + w.dawnFactor * 2.5) * (1.0 - w.nightFinalFactor * 0.7);
    }
  });

  return (
    <>
      <directionalLight ref={sunLightRef} color="#FFD2C2" intensity={0.6} />

      <group ref={groupRef} position={[0, -2.6, SUN_WORLD_Z]}>
        <pointLight
          ref={sunPointRef}
          color="#FF6B6B"
          intensity={2.4}
          distance={90}
          decay={1.4}
        />

        {/* Volumetric corona & light rays + Stage 5 concentric light waves */}
        <mesh position={[0, 0, -0.35]}>
          <planeGeometry args={[26, 26]} />
          <shaderMaterial
            ref={raysMatRef}
            vertexShader={RAYS_VERTEX}
            fragmentShader={RAYS_FRAGMENT}
            uniforms={raysUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Celestial 3D Sun sphere (R=2.6) */}
        <mesh>
          <sphereGeometry args={[2.6, 64, 64]} />
          <shaderMaterial
            ref={sphereMatRef}
            vertexShader={SUN_SPHERE_VERTEX}
            fragmentShader={SUN_SPHERE_FRAGMENT}
            uniforms={sphereUniforms}
            transparent
          />
        </mesh>

        {/* Exact SDF Athar Logo plane (0.42 * 6.2 = 2.604 matches Sun radius at t=0!) */}
        <mesh position={[0, 0, 0.12]}>
          <planeGeometry args={[12.4, 12.4]} />
          <shaderMaterial
            ref={logoMatRef}
            vertexShader={ATHAR_LOGO_VERTEX}
            fragmentShader={ATHAR_LOGO_FRAGMENT}
            uniforms={logoUniforms}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </>
  );
}
