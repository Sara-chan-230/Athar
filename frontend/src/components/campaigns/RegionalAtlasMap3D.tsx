import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface RegionalCityNode {
  city: string;
  count: number;
  coords: { x: number; z: number };
  hasDonation: boolean;
}

const HEIGHT_SCALE = 1.28;

function terrainElevation(x: number, z: number): number {
  const peakMarrakech = Math.exp(-((x - 0.1) ** 2 / 2.6 + (z - 0.15) ** 2 / 1.9)) * 0.92;
  const peakFes = Math.exp(-((x - 2.8) ** 2 / 2.2 + (z + 1.05) ** 2 / 1.6)) * 0.78;
  const peakTangier = Math.exp(-((x - 1.5) ** 2 / 2.0 + (z + 2.05) ** 2 / 1.5)) * 0.68;
  const peakAgadir = Math.exp(-((x + 1.65) ** 2 / 2.3 + (z - 1.1) ** 2 / 1.7)) * 0.74;
  const peakDakhla = Math.exp(-((x + 3.2) ** 2 / 2.8 + (z - 2.15) ** 2 / 1.9)) * 0.58;
  const peakCasaRabat = Math.exp(-((x - 0.3) ** 2 / 2.0 + (z + 1.1) ** 2 / 1.5)) * 0.52;

  const wave = Math.sin(x * 1.0 + z * 0.8) * 0.04;
  const spineDist = Math.abs((z + x * 0.55) * 0.68);
  const spineMask = Math.exp(-(spineDist * spineDist) / 6.5);
  const edgeX = THREE.MathUtils.clamp(1 - (Math.abs(x) / 5.0) ** 2.6, 0, 1);
  const edgeZ = THREE.MathUtils.clamp(1 - (Math.abs(z) / 3.4) ** 2.6, 0, 1);

  return Math.max(
    0,
    ((peakMarrakech + peakFes + peakTangier + peakAgadir + peakDakhla + peakCasaRabat + 0.12) *
      spineMask +
      wave * spineMask) *
      edgeX *
      edgeZ,
  );
}

function buildReliefGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(10.6, 7.2, 92, 68);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const baseCol = new THREE.Color("#0d0928");
  const midCol = new THREE.Color("#291b6e");
  const peakCol = new THREE.Color("#5B4BDB");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const h = terrainElevation(pos.getX(i), pos.getZ(i));
    pos.setY(i, h * HEIGHT_SCALE - 0.02);
    const t = THREE.MathUtils.clamp(h / 0.9, 0, 1);
    if (t < 0.5) tmp.copy(baseCol).lerp(midCol, t * 2);
    else tmp.copy(midCol).lerp(peakCol, (t - 0.5) * 2);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function buildContourGeometry(): THREE.BufferGeometry {
  const cols = 104;
  const rows = 76;
  const minX = -5.3;
  const maxX = 5.3;
  const minZ = -3.6;
  const maxZ = 3.6;
  const dx = (maxX - minX) / (cols - 1);
  const dz = (maxZ - minZ) / (rows - 1);

  const grid: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const z = minZ + r * dz;
    const row: number[] = [];
    for (let c = 0; c < cols; c++) row.push(terrainElevation(minX + c * dx, z));
    grid.push(row);
  }

  const positions: number[] = [];
  const colors: number[] = [];
  const levels = 18;
  const colLow = new THREE.Color("#3b2d7a");
  const colMid = new THREE.Color("#8b73ff");
  const colHigh = new THREE.Color("#f6f4ff");
  const tmpCol = new THREE.Color();

  const interp = (a: number, b: number, lvl: number) =>
    Math.abs(b - a) < 1e-6 ? 0.5 : THREE.MathUtils.clamp((lvl - a) / (b - a), 0, 1);

  for (let li = 0; li < levels; li++) {
    const t = li / (levels - 1);
    const lvl = 0.07 + t * 0.86;
    const y = lvl * HEIGHT_SCALE + 0.01;
    if (t < 0.55) tmpCol.copy(colLow).lerp(colMid, t / 0.55);
    else tmpCol.copy(colMid).lerp(colHigh, (t - 0.55) / 0.45);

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
        if ((v0 < lvl) !== (v1 < lvl)) pts.push([x0 + interp(v0, v1, lvl) * dx, z0]);
        if ((v1 < lvl) !== (v2 < lvl)) pts.push([x1, z0 + interp(v1, v2, lvl) * dz]);
        if ((v2 < lvl) !== (v3 < lvl)) pts.push([x0 + interp(v3, v2, lvl) * dx, z1]);
        if ((v3 < lvl) !== (v0 < lvl)) pts.push([x0, z0 + interp(v0, v3, lvl) * dz]);

        if (pts.length === 2) {
          positions.push(pts[0][0], y, pts[0][1], pts[1][0], y, pts[1][1]);
          colors.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

interface SceneProps {
  cities: RegionalCityNode[];
  selectedCity: string | null;
  pinRefs: RefObject<(HTMLButtonElement | null)[]>;
  onSelectCity: (city: string) => void;
  reducedMotion: boolean;
}

function ZoomableScene({
  cities,
  selectedCity,
  pinRefs,
  onSelectCity,
  reducedMotion,
}: SceneProps) {
  const reliefGeo = useMemo(() => buildReliefGeometry(), []);
  const contourGeo = useMemo(() => buildContourGeometry(), []);
  const burstGroupRef = useRef<THREE.Group>(null);
  const burstStartRef = useRef(0);
  const burstOrigin = useRef(new THREE.Vector3());

  const cityCoords = useMemo(
    () =>
      cities.map((c) => {
        const y = terrainElevation(c.coords.x, c.coords.z) * HEIGHT_SCALE + 0.14;
        return new THREE.Vector3(c.coords.x, y, c.coords.z);
      }),
    [cities],
  );

  useEffect(() => {
    return () => {
      reliefGeo.dispose();
      contourGeo.dispose();
    };
  }, [reliefGeo, contourGeo]);

  useEffect(() => {
    if (!selectedCity) return;
    const idx = cities.findIndex((c) => c.city === selectedCity);
    if (idx >= 0 && cityCoords[idx]) {
      burstOrigin.current.copy(cityCoords[idx]);
      burstStartRef.current = performance.now();
    }
  }, [selectedCity, cities, cityCoords]);

  const lookTarget = useRef(new THREE.Vector3(0, 0.2, 0));
  const projTmp = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const idx = selectedCity ? cities.findIndex((c) => c.city === selectedCity) : -1;
    const focused = idx >= 0 && cityCoords[idx] ? cityCoords[idx] : null;

    const ptrX = reducedMotion ? 0 : state.pointer.x * 0.2;
    const ptrY = reducedMotion ? 0 : state.pointer.y * 0.12;

    // Smooth camera zoom directly onto selected city, or overview of Morocco when null
    const desiredPosX = focused ? focused.x + ptrX * 0.5 : -0.3 + ptrX;
    const desiredPosY = focused ? focused.y + 3.7 + ptrY * 0.5 : 8.6 + ptrY;
    const desiredPosZ = focused ? focused.z + 2.9 : 4.2;

    const desiredLookX = focused ? focused.x : 0;
    const desiredLookY = focused ? focused.y : 0.2;
    const desiredLookZ = focused ? focused.z : 0;

    const damp = reducedMotion ? 50 : 4.2;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, desiredPosX, damp, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, desiredPosY, damp, delta);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, desiredPosZ, damp, delta);

    lookTarget.current.x = THREE.MathUtils.damp(lookTarget.current.x, desiredLookX, damp, delta);
    lookTarget.current.y = THREE.MathUtils.damp(lookTarget.current.y, desiredLookY, damp, delta);
    lookTarget.current.z = THREE.MathUtils.damp(lookTarget.current.z, desiredLookZ, damp, delta);
    state.camera.lookAt(lookTarget.current);
    state.camera.updateMatrixWorld();

    const w = state.size.width;
    const h = state.size.height;
    cityCoords.forEach((pt, i) => {
      const el = pinRefs.current?.[i];
      if (!el) return;
      projTmp.current.copy(pt).project(state.camera);
      const sx = (projTmp.current.x * 0.5 + 0.5) * w;
      const sy = (-projTmp.current.y * 0.5 + 0.5) * h;
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
    });

    if (burstGroupRef.current) {
      const age = (performance.now() - burstStartRef.current) / 1000;
      burstGroupRef.current.position.copy(burstOrigin.current);
      const active = Boolean(selectedCity) && age < 1.3;
      burstGroupRef.current.visible = active;
      if (active) {
        burstGroupRef.current.children.forEach((child, ci) => {
          const ringAge = Math.max(0, age - ci * 0.16);
          const scale = 0.22 + ringAge * 1.45;
          child.scale.setScalar(scale);
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 0.85 * (1 - ringAge / 1.25));
        });
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#12102B"]} />
      <fog attach="fog" args={["#12102B", 11, 22]} />

      <mesh geometry={reliefGeo}>
        <meshBasicMaterial vertexColors transparent opacity={0.55} />
      </mesh>

      <lineSegments geometry={contourGeo}>
        <lineBasicMaterial vertexColors transparent opacity={0.92} />
      </lineSegments>

      {cities.map((c, i) => {
        const pt = cityCoords[i];
        const isSelected = c.city === selectedCity;
        return (
          <mesh
            key={c.city}
            position={[pt.x, pt.y, pt.z]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectCity(c.city);
            }}
          >
            <sphereGeometry args={[isSelected ? 0.17 : 0.11, 16, 16]} />
            <meshBasicMaterial
              color={isSelected ? "#ffffff" : c.hasDonation ? "#FF6B4A" : "#8b73ff"}
            />
          </mesh>
        );
      })}

      <group ref={burstGroupRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        {[0, 1, 2].map((k) => (
          <mesh key={k}>
            <ringGeometry args={[0.32, 0.37, 42]} />
            <meshBasicMaterial color="#FF6B4A" transparent opacity={0} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </>
  );
}

interface RegionalAtlasMap3DProps {
  cities: RegionalCityNode[];
  selectedCity: string | null;
  onSelectCity: (city: string) => void;
  reducedMotion: boolean;
}

export default function RegionalAtlasMap3D({
  cities,
  selectedCity,
  onSelectCity,
  reducedMotion,
}: RegionalAtlasMap3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "200px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden rounded-[28px] bg-[#12102B]">
      <Canvas
        frameloop={inView ? "always" : "never"}
        dpr={[1, 2]}
        camera={{ position: [-0.3, 8.6, 4.2], fov: 38, near: 0.1, far: 45 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <ZoomableScene
          cities={cities}
          selectedCity={selectedCity}
          pinRefs={pinRefs}
          onSelectCity={onSelectCity}
          reducedMotion={reducedMotion}
        />
      </Canvas>

      {/* Projected Clickable City Pin Overlays */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {cities.map((c, idx) => {
          const active = c.city === selectedCity;
          return (
            <button
              key={c.city}
              ref={(el) => {
                pinRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onSelectCity(c.city)}
              style={{ left: "50%", top: "50%" }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer p-1.5"
              aria-label={`Zoom to ${c.city}`}
            >
              <span className="flex items-center gap-1.5">
                <span
                  className={`block rounded-full border-2 border-white transition-all duration-200 ${
                    active
                      ? "size-4 scale-125 bg-[#FF6B4A] shadow-[0_0_18px_rgba(255,107,74,0.95)]"
                      : "size-2.5 bg-[#5B4BDB]"
                  }`}
                />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-white font-semibold text-[#12102B] shadow-lg"
                      : "bg-[#12102B]/80 text-[#e7e4fb] backdrop-blur-sm hover:bg-white hover:text-[#12102B]"
                  }`}
                >
                  {c.city}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
