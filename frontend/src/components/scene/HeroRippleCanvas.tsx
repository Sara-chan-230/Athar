import { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroRippleCanvasProps {
  reducedMotion: boolean;
}

const VERTEX_SHADER = /* glsl */ `
void main() {
  gl_Position = vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ ` 
precision highp float;

uniform vec2 uR;
uniform float uT;
uniform vec2 uM;
uniform vec3 uK[6];

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uR) / uR.y;
  vec2 m = (uM - 0.5 * uR) / uR.y;
  float d = length(uv - m);

  // Clean ripple field radiating from the center ball
  float wave = sin(d * 34.0 - uT * 1.8) * exp(-d * 2.5);
  vec3 c = vec3(0.043, 0.03, 0.125);
  c += vec3(0.42, 0.30, 0.94) * smoothstep(0.18, 1.0, wave) * 0.85;
  c += vec3(0.18, 0.10, 0.45) * smoothstep(0.55, 0.0, d) * 0.45;

  // Expanding coral click ripples
  for (int i = 0; i < 6; i++) {
    float a = uT - uK[i].z;
    if (uK[i].z > 0.0 && a < 4.0) {
      vec2 p = (uK[i].xy - 0.5 * uR) / uR.y;
      float dd = length(uv - p);
      c += vec3(1.0, 0.45, 0.28) * smoothstep(0.028, 0.0, abs(dd - a * 0.42)) * (1.0 - a / 4.0);
    }
  }

  // Soft outer corona glow behind the ball
  float halo = exp(-d * 7.5) * 0.38;
  c += vec3(1.0, 0.42, 0.26) * halo;

  // Crisp analytical 3D shaded Coral-Orange sphere in center
  float R = 0.095;
  float mask = smoothstep(R + 0.0035, R - 0.002, d);
  if (mask > 0.001) {
    vec2 local = clamp((uv - m) / R, vec2(-1.0), vec2(1.0));
    float z = sqrt(max(0.0, 1.0 - dot(local, local)));
    vec3 N = normalize(vec3(local.x, local.y, z));
    vec3 L = normalize(vec3(-0.42, 0.62, 0.85));
    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 34.0);
    float rim = pow(1.0 - z, 2.2);

    vec3 deepCoral = vec3(0.86, 0.25, 0.16);
    vec3 brightOrange = vec3(1.0, 0.52, 0.32);
    vec3 sphereCol = mix(deepCoral, brightOrange, diff * 0.88 + 0.12);
    sphereCol += vec3(1.0, 0.90, 0.78) * spec * 0.72;
    sphereCol += vec3(1.0, 0.68, 0.48) * rim * 0.24;

    c = mix(c, sphereCol, mask);
  }

  gl_FragColor = vec4(c, 1.0);
}
`;

export default function HeroRippleCanvas({ reducedMotion }: HeroRippleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    if (!canvas || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const clicks: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      clicks.push(new THREE.Vector3(0, 0, -100));
    }

    const uniforms = {
      uR: { value: new THREE.Vector2(1, 1) },
      uT: { value: 0 },
      uM: { value: new THREE.Vector2() },
      uK: { value: clicks },
    };

    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
    });
    const quad = new THREE.Mesh(geo, mat);
    scene.add(quad);

    const size = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      uniforms.uR.value.set(w * dpr, h * dpr);
    };
    size();

    const tgt = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let clickIndex = 0;

    const setTarget = (clientX: number, clientY: number) => {
      const b = canvas.getBoundingClientRect();
      tgt.x = (clientX - b.left) * dpr;
      tgt.y = (b.height - (clientY - b.top)) * dpr;
    };

    // Place the crisp 3D Coral ball dead-center horizontally in the open upper stage
    setTarget(window.innerWidth * 0.5, window.innerHeight * 0.34);
    cur.x = tgt.x;
    cur.y = tgt.y;

    const onPointerMove = (e: PointerEvent) => {
      if (!reducedMotion) setTarget(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      const b = canvas.getBoundingClientRect();
      clicks[clickIndex % 6].set(
        (e.clientX - b.left) * dpr,
        (b.height - (e.clientY - b.top)) * dpr,
        uniforms.uT.value,
      );
      clickIndex += 1;
    };

    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerdown", onPointerDown);

    const clock = new THREE.Clock();
    let rafId = 0;
    let visible = true;

    const renderLoop = () => {
      if (!visible) {
        rafId = 0;
        return;
      }
      uniforms.uT.value = reducedMotion ? 0 : clock.getElapsedTime();
      cur.x += (tgt.x - cur.x) * 0.06;
      cur.y += (tgt.y - cur.y) * 0.06;
      uniforms.uM.value.set(cur.x, cur.y);
      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderLoop);
      }
    };

    let obs: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      obs = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible && !rafId) {
            renderLoop();
          }
        },
        { rootMargin: "120px" },
      );
      obs.observe(container);
    }

    renderLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      obs?.disconnect();
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerdown", onPointerDown);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      id="gl"
      className="absolute inset-0 block h-full w-full"
      aria-hidden="true"
    />
  );
}
