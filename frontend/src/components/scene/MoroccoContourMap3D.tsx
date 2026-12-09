import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Campaign } from "../../services/campaignsService";
import { experienceStore } from "../../state/experienceStore";

const HEIGHT_SCALE = 1.42;

function terrainElevation(x: number, z: number): number {
  // Smooth organic hills anchored around Tangier, Fes, Marrakech, Agadir, Dakhla
  const peakMarrakech = Math.exp(-((x - 0.1) ** 2 / 3.2 + (z - 0.05) ** 2 / 2.2)) * 0.96;
  const peakFes = Math.exp(-((x - 3.9) ** 2 / 2.8 + (z + 0.9) ** 2 / 1.9)) * 0.82;
  const peakTangier = Math.exp(-((x - 1.9) ** 2 / 2.4 + (z + 2.0) ** 2 / 1.7)) * 0.72;
  const peakAgadir = Math.exp(-((x + 2.1) ** 2 / 2.9 + (z - 1.05) ** 2 / 2.0)) * 0.76;
  const peakDakhla = Math.exp(-((x + 4.2) ** 2 / 3.4 + (z - 1.95) ** 2 / 2.2)) * 0.62;

  const ridgeWave =
    Math.sin(x * 0.9 + z * 0.75) * 0.045 + Math.cos(x * 0.7 - z * 1.1) * 0.035;

  const spineDist = Math.abs((z + x * 0.5) * 0.68);
  const spineMask = Math.exp(-(spineDist * spineDist) / 7.2);

  // Soft elliptical window falloff so all outer contour rings close organically inside frame bounds
  const edgeX = THREE.MathUtils.clamp(1 - (Math.abs(x) / 6.1) ** 2.6, 0, 1);
  const edgeZ = THREE.MathUtils.clamp(1 - (Math.abs(z) / 3.45) ** 2.6, 0, 1);
  const envelope = edgeX * edgeZ;

  return Math.max(
    0,
    ((peakMarrakech + peakFes + peakTangier + peakAgadir + peakDakhla + 0.14) * spineMask +
      ridgeWave * spineMask) *
      envelope,
  );
}

function buildReliefMeshGeometry(): THREE.BufferGeometry {
  const segX = 110;
  const segZ = 82;
  const width = 12.6;
  const depth = 7.4;

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const baseCol = new THREE.Color("#0d0928");
  const midCol = new THREE.Color("#291b6e");
  const peakCol = new THREE.Color("#5b2ee5");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainElevation(x, z);
    pos.setY(i, h * HEIGHT_SCALE - 0.02);

    const t = THREE.MathUtils.clamp(h / 0.95, 0, 1);
    if (t < 0.5) {
      tmp.copy(baseCol).lerp(midCol, t * 2);
    } else {
      tmp.copy(midCol).lerp(peakCol, (t - 0.5) * 2);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildContourGeometry(): THREE.BufferGeometry {
  const cols = 124;
  const rows = 92;
  const minX = -6.3;
  const maxX = 6.3;
  const minZ = -3.7;
  const maxZ = 3.7;
  const dx = (maxX - minX) / (cols - 1);
  const dz = (maxZ - minZ) / (rows - 1);

  const grid: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const z = minZ + r * dz;
    const row: number[] = [];
    for (let c = 0; c < cols; c++) {
      const x = minX + c * dx;
      row.push(terrainElevation(x, z));
    }
    grid.push(row);
  }

  const positions: number[] = [];
  const colors: number[] = [];

  const levels = 20;
  const colLow = new THREE.Color("#3b2d7a");
  const colMid = new THREE.Color("#8b73ff");
  const colHigh = new THREE.Color("#f6f4ff");
  const tmpCol = new THREE.Color();

  const interp = (v1: number, v2: number, level: number) => {
    const diff = v2 - v1;
    if (Math.abs(diff) < 1e-6) return 0.5;
    return THREE.MathUtils.clamp((level - v1) / diff, 0, 1);
  };

  for (let li = 0; li < levels; li++) {
    const t = li / (levels - 1);
    const level = 0.07 + t * 0.88;
    const y = level * HEIGHT_SCALE + 0.01;

    if (t < 0.55) {
      tmpCol.copy(colLow).lerp(colMid, t / 0.55);
    } else {
      tmpCol.copy(colMid).lerp(colHigh, (t - 0.55) / 0.45);
    }

    for (let r = 0; r < rows - 1; r++) {
      const z0 = minZ + r * dz;
      const z1 = z0 + dz;
      for (let c = 0; c < cols - 1; c++) {
        const x0 = minX + c * dx;
        const x1 = x0 + dx;

        const v0 = grid[r][c];
        const v1 = grid[r][c + 1];
        const v2 = grid[r + 1][c + 1];
        const v3 = grid[r + 1][c];

        const pts: [number, number][] = [];

        if ((v0 < level) !== (v1 < level)) {
          pts.push([x0 + interp(v0, v1, level) * dx, z0]);
        }
        if ((v1 < level) !== (v2 < level)) {
          pts.push([x1, z0 + interp(v1, v2, level) * dz]);
        }
        if ((v2 < level) !== (v3 < level)) {
          pts.push([x0 + interp(v3, v2, level) * dx, z1]);
        }
        if ((v3 < level) !== (v0 < level)) {
          pts.push([x0, z0 + interp(v0, v3, level) * dz]);
        }

        if (pts.length === 2) {
          positions.push(pts[0][0], y, pts[0][1], pts[1][0], y, pts[1][1]);
          colors.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);
        } else if (pts.length === 4) {
          positions.push(pts[0][0], y, pts[0][1], pts[1][0], y, pts[1][1]);
          positions.push(pts[2][0], y, pts[2][1], pts[3][0], y, pts[3][1]);
          colors.push(
            tmpCol.r,
            tmpCol.g,
            tmpCol.b,
            tmpCol.r,
            tmpCol.g,
            tmpCol.b,
            tmpCol.r,
            tmpCol.g,
            tmpCol.b,
            tmpCol.r,
            tmpCol.g,
            tmpCol.b,
          );
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

interface ContourSceneProps {
  campaigns: Campaign[];
  activeId: string | null;
  burstKey: number;
  pinRefs: RefObject<(HTMLDivElement | null)[]>;
  onHoverSpot: (id: string) => void;
  onLeaveSpot: () => void;
}

function ContourScene({
  campaigns,
  activeId,
  burstKey,
  pinRefs,
  onHoverSpot,
  onLeaveSpot,
}: ContourSceneProps) {
  const reliefGeo = useMemo(() => buildReliefMeshGeometry(), []);
  const contourGeo = useMemo(() => buildContourGeometry(), []);
  const burstGroupRef = useRef<THREE.Group>(null);
  const burstStartRef = useRef(0);
  const burstOrigin = useRef(new THREE.Vector3());

  const spotCoords = useMemo(
    () =>
      campaigns.map((spot) => {
        const y = terrainElevation(spot.mapX, spot.mapZ) * HEIGHT_SCALE + 0.14;
        return new THREE.Vector3(spot.mapX, y, spot.mapZ);
      }),
    [campaigns],
  );

  useEffect(() => {
    return () => {
      reliefGeo.dispose();
      contourGeo.dispose();
    };
  }, [reliefGeo, contourGeo]);

  useEffect(() => {
    if (!activeId) return;
    const idx = campaigns.findIndex((s) => s.id === activeId);
    if (idx >= 0 && spotCoords[idx]) {
      burstOrigin.current.copy(spotCoords[idx]);
      burstStartRef.current = performance.now();
    }
  }, [activeId, burstKey, campaigns, spotCoords]);

  const lookTarget = useRef(new THREE.Vector3(0.0, 0.2, 0.0));
  const projTmp = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const idx = activeId ? campaigns.findIndex((s) => s.id === activeId) : -1;
    const focus = idx >= 0 && spotCoords[idx] ? spotCoords[idx] : new THREE.Vector3(0, 0.2, 0);

    const ptrX = experienceStore.reducedMotion ? 0 : state.pointer.x * 0.24;
    const ptrY = experienceStore.reducedMotion ? 0 : state.pointer.y * 0.15;

    // Elevated overhead aerial viewpoint keeping every contour ring & city well inside the frame
    const desiredPosX = -0.35 + focus.x * 0.09 + ptrX;
    const desiredPosY = 10.6 + ptrY;
    const desiredPosZ = 4.5 + focus.z * 0.08;

    const damp = experienceStore.reducedMotion ? 50 : 3.8;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, desiredPosX, damp, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, desiredPosY, damp, delta);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, desiredPosZ, damp, delta);

    lookTarget.current.x = THREE.MathUtils.damp(lookTarget.current.x, focus.x * 0.07, damp, delta);
    lookTarget.current.y = THREE.MathUtils.damp(lookTarget.current.y, 0.2, damp, delta);
    lookTarget.current.z = THREE.MathUtils.damp(lookTarget.current.z, focus.z * 0.07, damp, delta);
    state.camera.lookAt(lookTarget.current);
    state.camera.updateMatrixWorld();

    const w = state.size.width;
    const h = state.size.height;
    spotCoords.forEach((worldPt, i) => {
      const el = pinRefs.current?.[i];
      if (!el) return;
      projTmp.current.copy(worldPt).project(state.camera);
      const sx = (projTmp.current.x * 0.5 + 0.5) * w;
      const sy = (-projTmp.current.y * 0.5 + 0.5) * h;
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
    });

    if (burstGroupRef.current) {
      const age = (performance.now() - burstStartRef.current) / 1000;
      burstGroupRef.current.position.copy(burstOrigin.current);
      const active = burstKey > 0 && age < 1.3;
      burstGroupRef.current.visible = active;
      if (active) {
        burstGroupRef.current.children.forEach((child, ci) => {
          const ringAge = Math.max(0, age - ci * 0.16);
          const scale = 0.25 + ringAge * 1.55;
          child.scale.setScalar(scale);
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 0.85 * (1 - ringAge / 1.25));
        });
      }
    }
  });

  const activeSpot = activeId ? campaigns.find((c) => c.id === activeId) : null;
  const burstColor = activeSpot?.type === "volunteer" ? "#8b73ff" : "#ff6b4a";

  return (
    <>
      <color attach="background" args={["#0b0820"]} />
      <fog attach="fog" args={["#0b0820", 12.5, 23.0]} />

      {/* Sculpted Shaded Relief Base beneath the topographic contour lines */}
      <mesh geometry={reliefGeo}>
        <meshBasicMaterial vertexColors transparent opacity={0.52} />
      </mesh>

      {/* Luminous Layered Isoline Contours */}
      <lineSegments geometry={contourGeo}>
        <lineBasicMaterial vertexColors transparent opacity={0.92} />
      </lineSegments>

      {/* Interactive 3D City Beacons */}
      {campaigns.map((spot, i) => {
        const pt = spotCoords[i];
        const isActive = spot.id === activeId;
        const baseCol = spot.type === "volunteer" ? "#8b73ff" : "#ff6b4a";
        if (!pt) return null;
        return (
          <group key={spot.id}>
            <mesh
              position={[pt.x, pt.y, pt.z]}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverSpot(spot.id);
              }}
              onPointerOut={() => onLeaveSpot()}
            >
              <sphereGeometry args={[isActive ? 0.19 : 0.13, 18, 18]} />
              <meshBasicMaterial color={isActive ? "#ffffff" : baseCol} />
            </mesh>
          </group>
        );
      })}

      <group ref={burstGroupRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        {[0, 1, 2].map((k) => (
          <mesh key={k}>
            <ringGeometry args={[0.38, 0.43, 48]} />
            <meshBasicMaterial color={burstColor} transparent opacity={0} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </>
  );
}

interface MoroccoContourMap3DProps {
  campaigns: Campaign[];
  activeId: string | null;
  burstKey: number;
  pinRefs: RefObject<(HTMLDivElement | null)[]>;
  onHoverSpot: (id: string) => void;
  onLeaveSpot: () => void;
}

export default function MoroccoContourMap3D({
  campaigns,
  activeId,
  burstKey,
  pinRefs,
  onHoverSpot,
  onLeaveSpot,
}: MoroccoContourMap3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "250px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="absolute inset-0 h-full w-full">
      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 2]}
        camera={{ position: [-0.35, 10.6, 4.5], fov: 36, near: 0.1, far: 45 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <ContourScene
          campaigns={campaigns}
          activeId={activeId}
          burstKey={burstKey}
          pinRefs={pinRefs}
          onHoverSpot={onHoverSpot}
          onLeaveSpot={onLeaveSpot}
        />
      </Canvas>
    </div>
  );
}
