import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { computeWorldParams, journeyStore } from "../../state/journeyStore";

/**
 * Generates a ridged mountain range geometry with a natural central valley
 * so the Sun rises cleanly from behind the center horizon saddle.
 */
function buildMountainGeometry(
  width: number,
  depth: number,
  maxHeight: number,
  seed: number,
  valleyWidth: number,
): THREE.BufferGeometry {
  const segX = 110;
  const segZ = 18;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Distance from ridge spine (z = 0)
    const ridgeMask = Math.exp(-(z * z) / (depth * depth * 0.14));

    // Multi-frequency ridge waves
    const n1 = Math.sin(x * 0.08 + seed) * 0.5 + 0.5;
    const n2 = Math.abs(Math.sin(x * 0.19 + seed * 1.7 + z * 0.12));
    const n3 = Math.cos(x * 0.43 - seed * 0.9) * 0.25 + 0.25;
    const rawPeak = (1.0 - n2) * 0.65 + n1 * 0.45 + n3 * 0.3;

    // Gentle valley saddle at x = 0 so the sun sits right behind the notch
    const valleyMask = 0.26 + 0.74 * THREE.MathUtils.smoothstep(Math.abs(x), 2, valleyWidth);

    const h = rawPeak * ridgeMask * valleyMask * maxHeight;
    pos.setY(i, Math.max(-0.6, h - 0.5));
  }

  geo.computeVertexNormals();
  return geo;
}

const LANTERN_COORDS = [
  { x: -16.5, y: 0.45, z: -23.5, phase: 0.0 },
  { x: -13.2, y: 0.55, z: -26.2, phase: 0.2 },
  { x: -9.8, y: 0.35, z: -28.0, phase: 0.4 },
  { x: 10.4, y: 0.4, z: -27.4, phase: 0.15 },
  { x: 14.0, y: 0.6, z: -25.0, phase: 0.35 },
  { x: 17.8, y: 0.42, z: -23.0, phase: 0.55 },
  { x: -20.5, y: 0.65, z: -36.5, phase: 0.7 },
  { x: 21.2, y: 0.7, z: -37.0, phase: 0.85 },
];

export default function Landscape() {
  const worldGroupRef = useRef<THREE.Group>(null);
  const farMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const midMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const nearMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const mistMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const treesRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const reedsRef = useRef<THREE.InstancedMesh>(null);
  const birdsRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const lanternBulbRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const lanternHaloRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  // Mountain layers
  const farGeo = useMemo(() => buildMountainGeometry(190, 26, 13.5, 1.3, 24), []);
  const midGeo = useMemo(() => buildMountainGeometry(160, 22, 9.2, 4.1, 20), []);
  const nearGeo = useMemo(() => buildMountainGeometry(140, 18, 5.4, 7.7, 26), []);

  // Tree placements on small islands & shores
  const treeData = useMemo(() => {
    const items: { x: number; y: number; z: number; h: number; r: number; phase: number }[] = [];
    const clusters = [
      { cx: -15, cz: -25, count: 14, spread: 5.5 },
      { cx: 15.5, cz: -24.5, count: 14, spread: 5.5 },
      { cx: -24, cz: -37, count: 16, spread: 7.5 },
      { cx: 24, cz: -38, count: 16, spread: 7.5 },
    ];
    clusters.forEach((c, ci) => {
      for (let i = 0; i < c.count; i++) {
        const s1 = Math.sin((ci * 20 + i) * 12.9898) * 43758.5453;
        const s2 = Math.sin((ci * 20 + i) * 78.233) * 24634.6345;
        const rx = ((s1 - Math.floor(s1)) - 0.5) * c.spread * 2;
        const rz = ((s2 - Math.floor(s2)) - 0.5) * c.spread;
        const scale = 0.75 + ((s1 * 3.1) % 0.85);
        items.push({
          x: c.cx + rx,
          y: 0.9 * scale,
          z: c.cz + rz,
          h: 1.9 * scale,
          r: 0.42 * scale,
          phase: i * 0.7 + ci,
        });
      }
    });
    return items;
  }, []);

  // Foreground natural rocks
  const rockData = useMemo(
    () => [
      { x: -6.8, y: -0.1, z: 3.4, sx: 1.4, sy: 0.65, sz: 1.0, ry: 0.4 },
      { x: -5.4, y: -0.18, z: 2.2, sx: 0.85, sy: 0.42, sz: 0.7, ry: 1.2 },
      { x: 7.2, y: -0.12, z: 3.0, sx: 1.6, sy: 0.7, sz: 1.1, ry: -0.5 },
      { x: 5.6, y: -0.2, z: 1.8, sx: 0.75, sy: 0.38, sz: 0.65, ry: 0.9 },
      { x: -12.5, y: -0.15, z: -8.0, sx: 1.9, sy: 0.8, sz: 1.3, ry: 0.2 },
      { x: 13.0, y: -0.15, z: -9.5, sx: 2.1, sy: 0.85, sz: 1.4, ry: -0.7 },
    ],
    [],
  );

  // Foreground reeds swaying in wind
  const reedData = useMemo(() => {
    const items: { x: number; z: number; h: number; phase: number }[] = [];
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const s = Math.sin(i * 41.23) * 10000;
      const frac = s - Math.floor(s);
      items.push({
        x: side * (5.2 + frac * 4.5),
        z: 1.2 + ((i % 9) - 4) * 0.8,
        h: 0.55 + frac * 0.55,
        phase: i * 0.45,
      });
    }
    return items;
  }, []);

  // Floating sunlit dust & final subtle Night particles
  const particleGeo = useMemo(() => {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.54;
      const s2 = Math.sin(i * 73.17) * 24634.63;
      const s3 = Math.sin(i * 91.73) * 19283.47;
      positions[i * 3] = ((s1 - Math.floor(s1)) - 0.5) * 34;
      positions[i * 3 + 1] = (s2 - Math.floor(s2)) * 11 + 0.5;
      positions[i * 3 + 2] = -((s3 - Math.floor(s3)) * 78) - 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (rocksRef.current) {
      rockData.forEach((r, idx) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.rotation.set(0, r.ry, 0);
        dummy.updateMatrix();
        rocksRef.current?.setMatrixAt(idx, dummy.matrix);
      });
      rocksRef.current.instanceMatrix.needsUpdate = true;
    }
    return () => {
      farGeo.dispose();
      midGeo.dispose();
      nearGeo.dispose();
      particleGeo.dispose();
    };
  }, [rockData, farGeo, midGeo, nearGeo, particleGeo]);

  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const birdData = useMemo(
    () => [
      { x: -8, y: 7.2, z: -46, speed: 0.75, phase: 0.0 },
      { x: -6.4, y: 7.5, z: -47.5, speed: 0.75, phase: 1.1 },
      { x: -9.3, y: 7.0, z: -48.2, speed: 0.75, phase: 2.0 },
      { x: 9, y: 8.6, z: -52, speed: -0.62, phase: 0.5 },
      { x: 10.6, y: 8.9, z: -53.5, speed: -0.62, phase: 1.6 },
    ],
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const w = computeWorldParams(journeyStore.scrollProgress);

    // Hide landscape cleanly during final Night Athar Logo transformation
    const worldVis = 1.0 - THREE.MathUtils.smoothstep(w.nightFinalFactor, 0.25, 0.85);
    if (worldGroupRef.current) {
      worldGroupRef.current.visible = worldVis > 0.01;
    }

    // Dynamic mountain shading across Fajr -> Dawn -> Day
    if (farMatRef.current) {
      farMatRef.current.color.setRGB(
        THREE.MathUtils.lerp(0.08, 0.28, w.daylight),
        THREE.MathUtils.lerp(0.05, 0.22, w.daylight),
        THREE.MathUtils.lerp(0.18, 0.48, w.daylight),
      );
      farMatRef.current.opacity = worldVis;
    }
    if (midMatRef.current) {
      midMatRef.current.color.setRGB(
        THREE.MathUtils.lerp(0.07, 0.22, w.daylight),
        THREE.MathUtils.lerp(0.045, 0.16, w.daylight),
        THREE.MathUtils.lerp(0.16, 0.39, w.daylight),
      );
      midMatRef.current.opacity = worldVis;
    }
    if (nearMatRef.current) {
      nearMatRef.current.color.setRGB(
        THREE.MathUtils.lerp(0.055, 0.15, w.daylight),
        THREE.MathUtils.lerp(0.035, 0.11, w.daylight),
        THREE.MathUtils.lerp(0.13, 0.28, w.daylight),
      );
      nearMatRef.current.opacity = worldVis;
    }

    // Lavender mist floating above the lake in Stage 1
    if (mistMatRef.current) {
      mistMatRef.current.opacity = w.mistFactor * 0.26 * worldVis;
    }

    // Gentle wind swaying island trees
    if (treesRef.current && worldVis > 0.01) {
      treeData.forEach((tr, idx) => {
        const sway = journeyStore.reducedMotion ? 0 : Math.sin(t * 1.15 + tr.phase) * 0.045;
        dummyObj.position.set(tr.x, tr.y, tr.z);
        dummyObj.scale.set(tr.r, tr.h, tr.r);
        dummyObj.rotation.set(sway * 0.5, 0, sway);
        dummyObj.updateMatrix();
        treesRef.current?.setMatrixAt(idx, dummyObj.matrix);
      });
      treesRef.current.instanceMatrix.needsUpdate = true;
    }

    // Gentle wind swaying foreground reeds
    if (reedsRef.current && worldVis > 0.01) {
      reedData.forEach((rd, idx) => {
        const sway = journeyStore.reducedMotion ? 0 : Math.sin(t * 1.8 + rd.phase) * 0.14;
        dummyObj.position.set(rd.x, rd.h * 0.45 - 0.1, rd.z);
        dummyObj.scale.set(0.025, rd.h, 0.025);
        dummyObj.rotation.set(sway * 0.4, 0, sway);
        dummyObj.updateMatrix();
        reedsRef.current?.setMatrixAt(idx, dummyObj.matrix);
      });
      reedsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Animated distant birds in Stages 2 & 3
    if (birdsRef.current) {
      birdsRef.current.visible = w.birdFactor > 0.02 && worldVis > 0.05;
      birdsRef.current.children.forEach((bird, idx) => {
        const bd = birdData[idx];
        const driftX = ((bd.x + t * bd.speed + 24) % 48) - 24;
        const bobY = bd.y + Math.sin(t * 1.4 + bd.phase) * 0.28;
        bird.position.set(driftX, bobY, bd.z);
        const flap = Math.sin(t * 6.5 + bd.phase) * 0.35;
        if (bird.children[0]) bird.children[0].rotation.z = flap;
        if (bird.children[1]) bird.children[1].rotation.z = -flap;
      });
    }

    // Shoreline lanterns awakening in Stage 3+
    LANTERN_COORDS.forEach((l, idx) => {
      const lit = THREE.MathUtils.smoothstep(w.lanternFactor, l.phase * 0.45, Math.min(l.phase * 0.45 + 0.4, 1.0));
      const flicker = 0.9 + Math.sin(t * 3.4 + idx * 1.7) * 0.1;
      const power = lit * flicker * worldVis;
      const bulb = lanternBulbRefs.current[idx];
      const halo = lanternHaloRefs.current[idx];
      if (bulb) bulb.emissiveIntensity = power * 2.5;
      if (halo) halo.opacity = power * 0.32;
    });

    // Sunlit motes -> faint particles in Stage 6 Night
    if (particlesRef.current) {
      const mat = particlesRef.current.material as THREE.PointsMaterial;
      const activeParticles = Math.max(w.daylight * 0.65, w.nightFinalFactor * 0.45);
      mat.opacity = activeParticles;
      particlesRef.current.rotation.y = t * 0.012;
      particlesRef.current.position.y = Math.sin(t * 0.3) * 0.2;
    }
  });

  return (
    <>
      <group ref={worldGroupRef}>
        {/* Far Mountain Layer */}
        <mesh position={[0, -0.2, -88]} geometry={farGeo}>
          <meshStandardMaterial ref={farMatRef} color="#160E2E" roughness={0.96} transparent />
        </mesh>

        {/* Mid Mountain Layer */}
        <mesh position={[0, -0.2, -62]} geometry={midGeo}>
          <meshStandardMaterial ref={midMatRef} color="#130B29" roughness={0.94} transparent />
        </mesh>

        {/* Near Shore Foothills */}
        <mesh position={[0, -0.25, -40]} geometry={nearGeo}>
          <meshStandardMaterial ref={nearMatRef} color="#100923" roughness={0.92} transparent />
        </mesh>

        {/* Two small lake islands */}
        <mesh position={[-15, -0.15, -25]} scale={[5.5, 0.7, 3.8]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#120B26" roughness={0.95} />
        </mesh>
        <mesh position={[15.5, -0.15, -24.5]} scale={[5.8, 0.72, 4.0]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#120B26" roughness={0.95} />
        </mesh>

        {/* Wind-swaying tree silhouettes (InstancedMesh) */}
        <instancedMesh ref={treesRef} args={[undefined, undefined, treeData.length]}>
          <coneGeometry args={[1, 1, 7]} />
          <meshStandardMaterial color="#130C2A" roughness={0.92} />
        </instancedMesh>

        {/* Foreground natural rocks (InstancedMesh) */}
        <instancedMesh ref={rocksRef} args={[undefined, undefined, rockData.length]}>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#181031" roughness={0.9} />
        </instancedMesh>

        {/* Foreground swaying reeds (InstancedMesh) */}
        <instancedMesh ref={reedsRef} args={[undefined, undefined, reedData.length]}>
          <cylinderGeometry args={[0.4, 1.0, 1, 5]} />
          <meshStandardMaterial color="#23164A" roughness={0.85} />
        </instancedMesh>

        {/* Lavender lake mist layer for Stage 1 (Fajr) */}
        <mesh position={[0, 0.45, -28]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[110, 64]} />
          <meshBasicMaterial
            ref={mistMatRef}
            color="#C4B5FD"
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>

        {/* Shoreline lanterns symbolizing individual contributions */}
        {LANTERN_COORDS.map((l, idx) => (
          <group key={idx} position={[l.x, l.y, l.z]}>
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.5, 6]} />
              <meshStandardMaterial color="#1A1033" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
              <sphereGeometry args={[0.1, 12, 12]} />
              <meshStandardMaterial
                ref={(el) => {
                  lanternBulbRefs.current[idx] = el;
                }}
                color="#FFE3B3"
                emissive="#FF8E6B"
                emissiveIntensity={0}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
              <sphereGeometry args={[0.38, 12, 12]} />
              <meshBasicMaterial
                ref={(el) => {
                  lanternHaloRefs.current[idx] = el;
                }}
                color="#FF9E80"
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        ))}

        {/* Distant flying birds */}
        <group ref={birdsRef} visible={false}>
          {birdData.map((_, idx) => (
            <group key={idx}>
              <mesh position={[0.18, 0, 0]} rotation={[0, 0, 0.2]}>
                <boxGeometry args={[0.38, 0.025, 0.09]} />
                <meshBasicMaterial color="#1A1033" />
              </mesh>
              <mesh position={[-0.18, 0, 0]} rotation={[0, 0, -0.2]}>
                <boxGeometry args={[0.38, 0.025, 0.09]} />
                <meshBasicMaterial color="#1A1033" />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Atmospheric sunlit dust -> subtle floating Night particles */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          color="#E9E5FF"
          size={0.14}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}
