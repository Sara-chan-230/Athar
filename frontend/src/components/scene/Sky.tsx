import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SKY_VERTEX_SHADER, SKY_FRAGMENT_SHADER } from "./Shaders";
import { computeWorldParams, journeyStore, SUN_WORLD_Z } from "../../state/journeyStore";

export default function Sky() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uSunDir: { value: new THREE.Vector3(0, 0, -1) },
      uDaylight: { value: 0 },
      uDawnFactor: { value: 0 },
      uStarFactor: { value: 1 },
      uCloudGlow: { value: 0 },
      uNightFinal: { value: 0 },
      uTime: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const w = computeWorldParams(journeyStore.scrollProgress);

    mat.uniforms.uSunDir.value.set(0, w.sunY, SUN_WORLD_Z).normalize();
    mat.uniforms.uDaylight.value = w.daylight;
    mat.uniforms.uDawnFactor.value = w.dawnFactor;
    mat.uniforms.uStarFactor.value = w.starFactor;
    mat.uniforms.uCloudGlow.value = w.cloudGlow;
    mat.uniforms.uNightFinal.value = w.nightFinalFactor;
    mat.uniforms.uTime.value += delta;
  });

  return (
    <mesh scale={[210, 210, 210]} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={SKY_VERTEX_SHADER}
        fragmentShader={SKY_FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
