import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { isReducedMotion } from "../hooks/motion";

/**
 * Welcome composition — a restrained 3D interpretation of the Athar mark:
 * three concentric arcs orbiting a coral core, with small satellites
 * representing people connected through acts of giving.
 *
 * Pointer-responsive, low polygon count, disabled on small screens and for
 * reduced-motion users (a static SVG composition takes its place).
 */

function Rings({ interactive }: { interactive: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Group>(null);
  const midRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const target = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;

    if (interactive) {
      target.current.x = state.pointer.y * 0.42;
      target.current.y = state.pointer.x * 0.6;
      g.rotation.x += (target.current.x - g.rotation.x) * Math.min(1, delta * 3.4);
      g.rotation.y += (target.current.y - g.rotation.y) * Math.min(1, delta * 3.4);
    }

    if (outerRef.current) outerRef.current.rotation.z += delta * 0.16;
    if (midRef.current) midRef.current.rotation.z -= delta * 0.24;
    if (innerRef.current) innerRef.current.rotation.z += delta * 0.34;
  });

  const ring = (radius: number, tube: number, color: string, emissive: number) => (
    <mesh>
      <torusGeometry args={[radius, tube, 16, 96]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={emissive}
        roughness={0.35}
        metalness={0.15}
      />
    </mesh>
  );

  return (
    <group ref={groupRef}>
      {/* outer arc */}
      <group ref={outerRef} rotation={[0.32, 0.18, 0]}>
        {ring(1.62, 0.035, "#8b7bff", 0.45)}
      </group>
      {/* middle arc */}
      <group ref={midRef} rotation={[-0.42, 0.3, 0]}>
        {ring(1.14, 0.035, "#5b4bdb", 0.5)}
      </group>
      {/* inner arc */}
      <group ref={innerRef} rotation={[0.6, -0.34, 0]}>
        {ring(0.68, 0.032, "#efeaff", 0.35)}
      </group>

      {/* coral core */}
      <mesh>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial
          color="#ff6b4a"
          emissive="#ff6b4a"
          emissiveIntensity={0.75}
          roughness={0.3}
        />
      </mesh>

      {/* satellites — people connected through giving */}
      {[
        { r: 1.62, a: 0.4, s: 0.075, c: "#ffffff" },
        { r: 1.62, a: 3.5, s: 0.06, c: "#8b7bff" },
        { r: 1.14, a: 1.7, s: 0.08, c: "#ff6b4a" },
        { r: 1.14, a: 4.6, s: 0.055, c: "#efeaff" },
        { r: 0.68, a: 2.6, s: 0.06, c: "#ffffff" },
      ].map((p, i) => (
        <mesh
          key={i}
          position={[
            Math.cos(p.a) * p.r,
            Math.sin(p.a) * p.r * 0.42,
            Math.sin(p.a) * p.r * 0.7,
          ]}
        >
          <sphereGeometry args={[p.s, 20, 20]} />
          <meshStandardMaterial
            color={p.c}
            emissive={p.c}
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

function StaticFallback() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "grid",
        placeItems: "center",
      }}
    >
      {[168, 122, 76].map((d, i) => (
        <span
          key={d}
          style={{
            position: "absolute",
            width: d,
            height: d,
            borderRadius: "999px",
            border: "2px solid",
            borderColor: i === 1 ? "rgba(255,107,74,.7)" : "rgba(139,123,255,.75)",
            transform: `rotate(${i * 26}deg) scaleY(.62)`,
          }}
        />
      ))}
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: 99,
          background: "#ff6b4a",
          boxShadow: "0 0 34px rgba(255,107,74,.85)",
        }}
      />
    </div>
  );
}

export default function WelcomeScene() {
  const [mode, setMode] = useState<"static" | "3d">("static");

  useEffect(() => {
    const decide = () => {
      const ok =
        !isReducedMotion() &&
        window.innerWidth >= 900 &&
        !window.matchMedia("(pointer: coarse)").matches;
      setMode(ok ? "3d" : "static");
    };
    decide();
    window.addEventListener("resize", decide);
    return () => window.removeEventListener("resize", decide);
  }, []);

  if (mode === "static") return <StaticFallback />;

  return (
    <div style={{ width: "100%", height: "100%" }} aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 5.4], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.55} />
        <pointLight position={[4, 3, 5]} intensity={26} color="#8b7bff" />
        <pointLight position={[-4, -2, 3]} intensity={16} color="#ff6b4a" />
        <pointLight position={[0, 4, -3]} intensity={10} color="#ffffff" />
        <Rings interactive />
      </Canvas>
    </div>
  );
}
