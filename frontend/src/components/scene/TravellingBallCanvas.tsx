import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { experienceStore, subscribeExperience } from "../../state/experienceStore";

const ARCS_VERTEX = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ARCS_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uProgress; // 0..1 draws Arc 1 -> Arc 2 -> Arc 3 sequentially
uniform float uOpacity;

varying vec2 vPos;

float sdSymmetricArc(vec2 q, float radius, float halfWidth, float maxAngle) {
  if (maxAngle <= 0.002) return 10.0;
  float a = atan(q.x, q.y);
  if (a < maxAngle) {
    return abs(length(q) - radius) - halfWidth;
  }
  vec2 endPt = vec2(sin(maxAngle), cos(maxAngle)) * radius;
  return length(q - endPt) - halfWidth;
}

float aaMask(float d) {
  float w = max(fwidth(d), 0.004);
  return 1.0 - smoothstep(-w, w, d);
}

void main() {
  vec2 q = vec2(abs(vPos.x), vPos.y);

  // Strict sequential draw-on: Circle 1 -> Circle 2 -> Circle 3 one after another
  float t1 = smoothstep(0.02, 0.34, uProgress);
  float t2 = smoothstep(0.35, 0.67, uProgress);
  float t3 = smoothstep(0.68, 0.98, uProgress);

  float hw = 0.061;
  float sd1 = sdSymmetricArc(q, 0.30, hw, t1 * 2.30);
  float sd2 = sdSymmetricArc(q, 0.56, hw, t2 * 2.46);
  float sd3 = sdSymmetricArc(q, 0.82, hw, t3 * 2.57);

  float m1 = aaMask(sd1) * step(0.005, t1);
  float m2 = aaMask(sd2) * step(0.005, t2);
  float m3 = aaMask(sd3) * step(0.005, t3);

  float alpha = max(m1, max(m2, m3)) * uOpacity;
  vec3 majorelle = vec3(0.357, 0.180, 0.898); // Exact #5B2EE5

  gl_FragColor = vec4(majorelle, alpha);
}
`;

function getElCenter(el: HTMLElement | null): { x: number; y: number; r: number } | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    x: rect.left + rect.width * 0.5,
    y: rect.top + rect.height * 0.5,
    r: Math.max(rect.width * 0.5, 4),
  };
}

function BallAndArcsRig() {
  const ballRef = useRef<THREE.Mesh>(null);
  const ballMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const arcsRef = useRef<THREE.Mesh>(null);
  const arcsMatRef = useRef<THREE.ShaderMaterial>(null);

  const smooth = useRef({
    px: 0,
    py: 0,
    rPx: 6,
    initialized: false,
  });

  const arcsUniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const w = state.size.width;
    const h = state.size.height;
    const cam = state.camera as THREE.PerspectiveCamera;

    const vis = experienceStore.ballVisibility;
    const hop1 = experienceStore.ballHop1;
    const hop2 = experienceStore.ballHop2;
    const arcsP = experienceStore.logoArcsProgress;

    const p1 = getElCenter(experienceStore.dot1El);
    const p2 = getElCenter(experienceStore.dot2El);
    const p3 = getElCenter(experienceStore.logoCenterEl);

    if (!p1 || vis <= 0.01) {
      if (ballRef.current) ballRef.current.visible = false;
      if (arcsRef.current) arcsRef.current.visible = false;
      return;
    }

    const pt2 = p2 ?? p1;
    const pt3 = p3 ?? pt2;

    // Position & size interpolation across the three targets
    let targetX = p1.x;
    let targetY = p1.y;
    let targetRPx = p1.r;

    if (hop2 > 0.001) {
      const e = THREE.MathUtils.smoothstep(hop2, 0, 1);
      targetX = THREE.MathUtils.lerp(pt2.x, pt3.x, e);
      targetY =
        THREE.MathUtils.lerp(pt2.y, pt3.y, e) - Math.sin(e * Math.PI) * Math.min(h * 0.14, 95);
      // Zoom ball cleanly into the Athar logo center sphere radius
      targetRPx = THREE.MathUtils.lerp(pt2.r, 13.5, e);
    } else if (hop1 > 0.001) {
      const e = THREE.MathUtils.smoothstep(hop1, 0, 1);
      targetX = THREE.MathUtils.lerp(p1.x, pt2.x, e);
      targetY =
        THREE.MathUtils.lerp(p1.y, pt2.y, e) - Math.sin(e * Math.PI) * Math.min(h * 0.12, 82);
      targetRPx = THREE.MathUtils.lerp(p1.r, pt2.r, e);
    }

    if (!smooth.current.initialized) {
      smooth.current.px = targetX;
      smooth.current.py = targetY;
      smooth.current.rPx = targetRPx;
      smooth.current.initialized = true;
    } else {
      const damp = experienceStore.reducedMotion ? 80 : 18;
      smooth.current.px = THREE.MathUtils.damp(smooth.current.px, targetX, damp, delta);
      smooth.current.py = THREE.MathUtils.damp(smooth.current.py, targetY, damp, delta);
      smooth.current.rPx = THREE.MathUtils.damp(smooth.current.rPx, targetRPx, damp, delta);
    }

    // Exact screen-pixel -> world-unit mapping at z = 0
    const worldH = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const pxToWorld = worldH / Math.max(h, 1);

    const wx = (smooth.current.px - w * 0.5) * pxToWorld;
    const wy = (h * 0.5 - smooth.current.py) * pxToWorld;
    const rWorld = smooth.current.rPx * pxToWorld;

    if (ballRef.current && ballMatRef.current) {
      ballRef.current.visible = true;
      ballRef.current.position.set(wx, wy, 0);
      ballRef.current.scale.setScalar(rWorld);
      // Subtle 3D spin while hopping
      ballRef.current.rotation.y = (hop1 + hop2) * Math.PI * 2;
      ballRef.current.rotation.x = Math.sin((hop1 + hop2) * Math.PI) * 0.45;
      ballMatRef.current.opacity = vis;
    }

    if (arcsRef.current && arcsMatRef.current) {
      const showArcs = arcsP > 0.01 && hop2 > 0.65;
      arcsRef.current.visible = showArcs;
      if (showArcs) {
        // Match AtharLogo.tsx proportions: outer radius (0.82) = 8.54 * dot radius
        const quadRadiusWorld = (13.5 * pxToWorld * 8.54) / 0.82;
        const logoWx = (pt3.x - w * 0.5) * pxToWorld;
        const logoWy = (h * 0.5 - pt3.y) * pxToWorld;
        arcsRef.current.position.set(logoWx, logoWy, -0.05);
        arcsRef.current.scale.set(quadRadiusWorld, quadRadiusWorld, 1);
        arcsMatRef.current.uniforms.uProgress.value = arcsP;
        arcsMatRef.current.uniforms.uOpacity.value = vis * THREE.MathUtils.smoothstep(hop2, 0.65, 0.95);
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} color="#ffffff" />
      <directionalLight position={[-3.5, 5, 6]} intensity={1.65} color="#fff7ed" />
      <pointLight position={[3, -2, 4]} intensity={1.2} color="#ff8a63" />

      {/* 3D Orange Ball */}
      <mesh ref={ballRef} visible={false}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial
          ref={ballMatRef}
          color="#ff6b4a"
          emissive="#ff5230"
          emissiveIntensity={0.28}
          roughness={0.22}
          metalness={0.08}
          transparent
        />
      </mesh>

      {/* 3 Sequential Concentric Majorelle Arcs forming the Athar Logo around the zoomed ball */}
      <mesh ref={arcsRef} visible={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={arcsMatRef}
          vertexShader={ARCS_VERTEX}
          fragmentShader={ARCS_FRAGMENT}
          uniforms={arcsUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export default function TravellingBallCanvas({ active }: { active: boolean }) {
  const [renderFrame, setRenderFrame] = useState(false);

  useEffect(() => {
    const sync = () => {
      setRenderFrame(experienceStore.ballVisibility > 0.01);
    };
    const unsub = subscribeExperience(sync);
    sync();
    return unsub;
  }, []);

  if (!active) return null;

  return (
    <div
      id="travelling-ball-layer"
      className="pointer-events-none fixed inset-0 z-30"
      style={{ pointerEvents: "none" }}
      aria-hidden="true"
    >
      <Canvas
        frameloop={renderFrame ? "always" : "never"}
        dpr={[1, 2]}
        style={{ pointerEvents: "none" }}
        camera={{ position: [0, 0, 12], fov: 36, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <BallAndArcsRig />
      </Canvas>
    </div>
  );
}
