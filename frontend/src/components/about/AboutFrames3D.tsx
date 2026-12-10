import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";

interface FrameDef {
  label: string;
  src: string;
  a: string;
  b: string;
  start: [number, number, number];
  end: [number, number, number];
}

const FRAME_DEFS: FrameDef[] = [
  {
    label: "Giving",
    src: "/images/life.jpg",
    a: "#ffcfae",
    b: "#8a4a6a",
    start: [-3, 1.4, -1.8],
    end: [-0.3, -0.15, 0],
  },
  {
    label: "Volunteering",
    src: "/images/volunteering.jpg",
    a: "#7a6fe0",
    b: "#12102B",
    start: [-1, -1.5, 1.5],
    end: [-0.08, -0.05, -0.28],
  },
  {
    label: "Receiving support",
    src: encodeURI("/images/help and assistance.jpg"),
    a: "#d8d1c8",
    b: "#5B4BDB",
    start: [2.6, 1.2, -0.6],
    end: [0.14, 0.05, -0.56],
  },
  {
    label: "Community",
    src: "/images/education.jpg",
    a: "#a79df0",
    b: "#2e2580",
    start: [3.2, -1, 2],
    end: [0.36, 0.15, -0.84],
  },
];

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintCardFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  def: FrameDef,
  img?: HTMLImageElement
) {
  ctx.clearRect(0, 0, w, h);

  // Outer white card with rounded corners matching Athar cards
  ctx.save();
  traceRoundedRect(ctx, 4, 4, w - 8, h - 8, 34);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // Inner image slot with rounded corners
  const pad = 16;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  ctx.save();
  traceRoundedRect(ctx, pad, pad, iw, ih, 24);
  ctx.clip();

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = pad + (iw - drawW) / 2;
    const dy = pad + (ih - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, def.a);
    grad.addColorStop(1, def.b);
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, iw, ih);
  }

  const scrim = ctx.createLinearGradient(0, pad + ih * 0.58, 0, pad + ih);
  scrim.addColorStop(0, "rgba(18, 16, 43, 0)");
  scrim.addColorStop(1, "rgba(18, 16, 43, 0.82)");
  ctx.fillStyle = scrim;
  ctx.fillRect(pad, pad + ih * 0.58, iw, ih * 0.42);

  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.font = '600 17px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(def.label.toUpperCase(), pad + 20, pad + ih - 22);
  ctx.restore();
}

interface AboutFrames3DProps {
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

export default function AboutFrames3D({ progressRef, reducedMotion }: AboutFrames3DProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);

    let disposed = false;
    let isVisible = true;
    let rafId = 0;

    const frameGroups: Array<{
      group: THREE.Group;
      start: THREE.Vector3;
      end: THREE.Vector3;
    }> = [];

    const textures: THREE.CanvasTexture[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    FRAME_DEFS.forEach((def) => {
      const offscreen = document.createElement("canvas");
      offscreen.width = 440;
      offscreen.height = 580;
      const ctx = offscreen.getContext("2d");
      if (ctx) {
        paintCardFrame(ctx, offscreen.width, offscreen.height, def);
      }

      const texture = new THREE.CanvasTexture(offscreen);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);

      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (disposed || !ctx) return;
        paintCardFrame(ctx, offscreen.width, offscreen.height, def, img);
        texture.needsUpdate = true;
      };
      img.src = def.src;

      const cardGeo = new THREE.PlaneGeometry(1.76, 2.32);
      const cardMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
      });
      geometries.push(cardGeo);
      materials.push(cardMat);

      const cardMesh = new THREE.Mesh(cardGeo, cardMat);
      const group = new THREE.Group();
      group.add(cardMesh);
      scene.add(group);

      frameGroups.push({
        group,
        start: new THREE.Vector3(...def.start),
        end: new THREE.Vector3(...def.end),
      });
    });

    const updateSize = () => {
      const width = section.clientWidth || window.innerWidth;
      const height = section.clientHeight || window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      const s = camera.aspect < 1 ? 0.72 : 1;
      frameGroups.forEach((entry) => entry.group.scale.setScalar(s));
    };

    updateSize();
    window.addEventListener("resize", updateSize);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(section);

    const renderFrame = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(renderFrame);
      if (!isVisible) return;

      const k = reducedMotion ? 1 : progressRef.current;
      const eased = k * k * (3 - 2 * k);
      const angle = (1 - eased) * 1.1 - 0.15;
      const radius = 8;

      camera.position.set(Math.sin(angle) * radius, 0.6, Math.cos(angle) * radius);
      camera.lookAt(0, 0, 0);

      frameGroups.forEach((entry, idx) => {
        entry.group.position.lerpVectors(entry.start, entry.end, eased);
        entry.group.rotation.y = (1 - eased) * (idx % 2 ? 0.5 : -0.5);
        entry.group.lookAt(
          camera.position.x * (1 - eased) * 0.5,
          0,
          camera.position.z
        );
      });

      renderer.render(scene, camera);
    };

    renderFrame();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateSize);
      observer.disconnect();
      geometries.forEach((g) => g.dispose());
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [progressRef, reducedMotion]);

  return (
    <section
      id="frm"
      ref={sectionRef}
      data-header-theme="light"
      className="relative h-screen overflow-hidden border-y border-[#12102B]/10 bg-[#f7f7fc] px-[5vw] text-[#12102B]"
    >
      <div className="relative z-[2] mx-auto flex h-full max-w-7xl flex-col justify-between py-20 sm:py-28">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B4BDB]">
          Different people · Different actions
        </p>

        <div
          id="about-frames-title"
          className={`pointer-events-none max-w-md text-[clamp(30px,4.2vw,56px)] leading-[1.05] font-medium tracking-[-0.03em] text-[#12102B] ${
            reducedMotion ? "opacity-100" : "opacity-0"
          }`}
        >
          One shared purpose.
        </div>
      </div>

      {!webglFailed ? (
        <canvas
          ref={canvasRef}
          aria-label="Four photographic cards drifting together into one shared composition"
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <div className="absolute right-[5vw] top-[18vh] grid w-[min(46vw,520px)] grid-cols-2 gap-4 max-[800px]:inset-x-[5vw] max-[800px]:w-auto">
          {FRAME_DEFS.map((frame) => (
            <div
              key={frame.label}
              className="aspect-[3/4] overflow-hidden rounded-3xl border-4 border-white bg-[#12102B] shadow-lg"
            >
              <img
                src={frame.src}
                alt={frame.label}
                className="block h-full w-full object-cover object-center"
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
