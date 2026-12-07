import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  SIM_VERTEX_SHADER,
  SIM_FRAGMENT_SHADER,
  LAKE_VERTEX_SHADER,
  LAKE_FRAGMENT_SHADER,
} from "./Shaders";
import {
  computeWorldParams,
  enqueueLakeRipple,
  journeyStore,
  LAKE_CENTER_Z,
  LAKE_DEPTH,
  LAKE_WIDTH,
  SUN_WORLD_Z,
  worldToLakeUv,
} from "../../state/journeyStore";

interface LakeProps {
  simResolution: number;
}

interface SimState {
  rtA: THREE.WebGLRenderTarget;
  rtB: THREE.WebGLRenderTarget;
  readIndex: number;
  scene: THREE.Scene;
  cam: THREE.OrthographicCamera;
  material: THREE.ShaderMaterial;
}

const FOG_NIGHT = new THREE.Color("#1A1033");
const FOG_DAWN = new THREE.Color("#C4B5FD");
const FOG_DAY = new THREE.Color("#E9E5FF");

export default function Lake({ simResolution }: LakeProps) {
  const { gl } = useThree();
  const lakeMatRef = useRef<THREE.ShaderMaterial>(null);
  const simStateRef = useRef<SimState | null>(null);
  const lastPointerUv = useRef({ u: -1, v: -1, initialized: false });
  const raycaster = useRef(new THREE.Raycaster());
  const waterPlane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const hitPoint = useRef(new THREE.Vector3());
  const fogTmp = useRef(new THREE.Color());
  const ambientTimer = useRef(0);

  const usePackedByte = useMemo(() => {
    const isWebGL2 = gl.capabilities.isWebGL2;
    const hasHalf =
      gl.extensions.has("EXT_color_buffer_half_float") ||
      gl.extensions.has("EXT_color_buffer_float");
    return !(isWebGL2 && hasHalf);
  }, [gl]);

  useEffect(() => {
    const type = usePackedByte ? THREE.UnsignedByteType : THREE.HalfFloatType;
    const filter = usePackedByte ? THREE.NearestFilter : THREE.LinearFilter;
    const opts: THREE.RenderTargetOptions = {
      type,
      minFilter: filter,
      magFilter: filter,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
    };
    const rtA = new THREE.WebGLRenderTarget(simResolution, simResolution, opts);
    const rtB = new THREE.WebGLRenderTarget(simResolution, simResolution, opts);

    const simScene = new THREE.Scene();
    const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sunReflectUv = worldToLakeUv(0, -34);

    const simMaterial = new THREE.ShaderMaterial({
      vertexShader: SIM_VERTEX_SHADER,
      fragmentShader: SIM_FRAGMENT_SHADER,
      uniforms: {
        uTexture: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simResolution, 1 / simResolution) },
        uDamping: { value: 0.986 },
        uUsePackedByte: { value: usePackedByte ? 1.0 : 0.0 },
        uDrops: {
          value: [
            new THREE.Vector4(0.5, 0.5, 0, 0.02),
            new THREE.Vector4(0.5, 0.5, 0, 0.02),
            new THREE.Vector4(0.5, 0.5, 0, 0.02),
            new THREE.Vector4(0.5, 0.5, 0, 0.02),
          ],
        },
        uDropCount: { value: 0 },
        uRippleFactor: { value: 0 },
        uSunReflectUv: { value: new THREE.Vector2(sunReflectUv.u, sunReflectUv.v) },
        uTime: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(quadGeo, simMaterial);
    simScene.add(quad);

    const prevTarget = gl.getRenderTarget();
    const prevClear = gl.getClearColor(new THREE.Color());
    const prevAlpha = gl.getClearAlpha();

    if (usePackedByte) {
      gl.setClearColor(new THREE.Color(0.5, 0, 0.5), 0);
    } else {
      gl.setClearColor(new THREE.Color(0, 0, 0), 0);
    }
    gl.setRenderTarget(rtA);
    gl.clear();
    gl.setRenderTarget(rtB);
    gl.clear();
    gl.setRenderTarget(prevTarget);
    gl.setClearColor(prevClear, prevAlpha);

    simStateRef.current = {
      rtA,
      rtB,
      readIndex: 0,
      scene: simScene,
      cam: simCam,
      material: simMaterial,
    };

    return () => {
      simStateRef.current = null;
      rtA.dispose();
      rtB.dispose();
      quadGeo.dispose();
      simMaterial.dispose();
    };
  }, [gl, simResolution, usePackedByte]);

  const lakeUniforms = useMemo(
    () => ({
      uHeightMap: { value: null },
      uTexelSize: { value: new THREE.Vector2(1 / simResolution, 1 / simResolution) },
      uUsePackedByte: { value: usePackedByte ? 1.0 : 0.0 },
      uTime: { value: 0 },
      uWaveScale: { value: 0.48 },
      uSunPos: { value: new THREE.Vector3(0, -2, SUN_WORLD_Z) },
      uSunDir: { value: new THREE.Vector3(0, 0, -1) },
      uDaylight: { value: 0 },
      uDawnFactor: { value: 0 },
      uStarFactor: { value: 1 },
      uCloudGlow: { value: 0 },
      uMistFactor: { value: 0.9 },
      uGoldenPulse: { value: 0 },
      uNightFinal: { value: 0 },
      uLanternFactor: { value: 0 },
      uFogColor: { value: new THREE.Color("#1A1033") },
      uFogDensity: { value: 0.015 },
    }),
    [simResolution, usePackedByte],
  );

  useFrame((state, delta) => {
    const sim = simStateRef.current;
    if (!sim) return;

    const elapsed = state.clock.getElapsedTime();
    const w = computeWorldParams(journeyStore.scrollProgress);

    // Interactive ripples from pointer / touch over the lake
    raycaster.current.setFromCamera(
      new THREE.Vector2(journeyStore.pointerNdc.x, journeyStore.pointerNdc.y),
      state.camera,
    );
    if (raycaster.current.ray.intersectPlane(waterPlane.current, hitPoint.current)) {
      const { u, v } = worldToLakeUv(hitPoint.current.x, hitPoint.current.z);
      if (u > 0.03 && u < 0.97 && v > 0.03 && v < 0.97) {
        if (lastPointerUv.current.initialized) {
          const dist = Math.hypot(u - lastPointerUv.current.u, v - lastPointerUv.current.v);
          if (dist > 0.003 && dist < 0.25) {
            enqueueLakeRipple(u, v, Math.min(0.45, dist * 10.0), 0.016);
          }
        }
        lastPointerUv.current = { u, v, initialized: true };
      }
    }

    // Subtle periodic ambient raindrops
    ambientTimer.current += delta;
    if (ambientTimer.current > 2.4) {
      ambientTimer.current = 0;
      const ru = 0.28 + (Math.sin(elapsed * 1.9) * 0.5 + 0.5) * 0.44;
      const rv = 0.25 + (Math.cos(elapsed * 2.1) * 0.5 + 0.5) * 0.5;
      enqueueLakeRipple(ru, rv, 0.22, 0.015);
    }

    const dropCount = Math.min(journeyStore.rippleQueue.length, 4);
    for (let i = 0; i < dropCount; i++) {
      const drop = journeyStore.rippleQueue.shift();
      if (drop) {
        sim.material.uniforms.uDrops.value[i].set(drop.u, drop.v, drop.strength, drop.radius);
      }
    }
    sim.material.uniforms.uDropCount.value = dropCount;
    sim.material.uniforms.uRippleFactor.value = w.rippleFactor;
    sim.material.uniforms.uTime.value = elapsed;

    const readRT = sim.readIndex === 0 ? sim.rtA : sim.rtB;
    const writeRT = sim.readIndex === 0 ? sim.rtB : sim.rtA;
    sim.material.uniforms.uTexture.value = readRT.texture;

    const prevTarget = state.gl.getRenderTarget();
    state.gl.setRenderTarget(writeRT);
    state.gl.render(sim.scene, sim.cam);
    state.gl.setRenderTarget(prevTarget);
    sim.readIndex = 1 - sim.readIndex;

    if (lakeMatRef.current) {
      const u = lakeMatRef.current.uniforms;
      u.uHeightMap.value = writeRT.texture;
      u.uTime.value = elapsed;
      u.uSunPos.value.set(0, w.sunY, SUN_WORLD_Z);
      u.uSunDir.value.set(0, w.sunY, SUN_WORLD_Z).normalize();
      u.uDaylight.value = w.daylight;
      u.uDawnFactor.value = w.dawnFactor;
      u.uStarFactor.value = w.starFactor;
      u.uCloudGlow.value = w.cloudGlow;
      u.uMistFactor.value = w.mistFactor;
      u.uGoldenPulse.value = w.goldenPulseFactor;
      u.uNightFinal.value = w.nightFinalFactor;
      u.uLanternFactor.value = w.lanternFactor;

      fogTmp.current
        .copy(FOG_NIGHT)
        .lerp(FOG_DAWN, w.dawnFactor * 0.8)
        .lerp(FOG_DAY, w.daylight * 0.55)
        .lerp(FOG_NIGHT, w.nightFinalFactor);
      u.uFogColor.value.copy(fogTmp.current);
      u.uFogDensity.value = 0.011 + w.mistFactor * 0.008;
    }
  });

  return (
    <mesh position={[0, 0, LAKE_CENTER_Z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[LAKE_WIDTH, LAKE_DEPTH, 160, 140]} />
      <shaderMaterial
        ref={lakeMatRef}
        vertexShader={LAKE_VERTEX_SHADER}
        fragmentShader={LAKE_FRAGMENT_SHADER}
        uniforms={lakeUniforms}
        transparent
      />
    </mesh>
  );
}
