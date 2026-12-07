"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Three = typeof import("three");

let webglChecked: boolean | null = null;
function hasWebGL(): boolean {
  if (webglChecked !== null) return webglChecked;
  try {
    const canvas = document.createElement("canvas");
    webglChecked = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    webglChecked = false;
  }
  return webglChecked;
}

const UNIT = 7; // distance between two arches
const COUNT = 9; // how many arches the corridor has
const HALF_WIDTH = 4;
const START_Z = -6; // the first arch is a little ahead of the camera
const LOGO_Z = START_Z - UNIT * (COUNT - 1) - 3;

/** A soft round glow, drawn once on a canvas, used for the haze and the logo halo. */
function makeGlowTexture(THREE: Three, inner: string): import("three").CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

async function startScene(
  container: HTMLDivElement,
  options: { reduced: boolean },
  isCancelled: () => boolean,
): Promise<(() => void) | null> {
  const THREE = await import("three");
  if (isCancelled()) return null;

  let renderer: import("three").WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }

  const small = window.innerWidth < 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const haze = new THREE.Color("#0a0620");
  scene.background = haze;
  scene.fog = new THREE.FogExp2(haze, 0.026);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);
  camera.position.set(0, 3.1, 4);

  // ---- Lights: violet, magenta and a cool blue, like the reference's warm and cool split.
  scene.add(new THREE.HemisphereLight(0x9b86ff, 0x120a30, 0.9));
  const magenta = new THREE.PointLight(0xff4fd8, 260, 46, 1.6);
  magenta.position.set(-7, 5, -12);
  const blue = new THREE.PointLight(0x4f9bff, 230, 46, 1.6);
  blue.position.set(7, 4, -22);
  const halo = new THREE.PointLight(0xb18cff, 520, 50, 1.4);
  halo.position.set(0, 4.4, LOGO_Z + 7);
  scene.add(magenta, blue, halo);

  // ---- Shared materials and shapes.
  const stone = new THREE.MeshStandardMaterial({ color: 0x4a3a8f, roughness: 0.62, metalness: 0.12 });
  const stoneLight = new THREE.MeshStandardMaterial({ color: 0x6a58b8, roughness: 0.5, metalness: 0.15 });
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x120a2c, roughness: 0.28, metalness: 0.55 });

  const shaft = new THREE.CylinderGeometry(0.52, 0.6, 6.2, 28, 1);
  const base = new THREE.BoxGeometry(1.7, 0.45, 1.7);
  const capital = new THREE.BoxGeometry(1.75, 0.4, 1.75);
  const ring = new THREE.CylinderGeometry(0.72, 0.56, 0.35, 28);
  const arch = new THREE.TorusGeometry(HALF_WIDTH, 0.34, 14, 64, Math.PI);
  const beam = new THREE.BoxGeometry(0.7, 0.5, UNIT - 1.4);

  const corridor = new THREE.Group();
  for (let i = 0; i < COUNT; i++) {
    const z = START_Z - i * UNIT;
    for (const side of [-1, 1]) {
      const x = side * HALF_WIDTH;
      const column = new THREE.Group();
      const b = new THREE.Mesh(base, stone);
      b.position.y = 0.22;
      const s = new THREE.Mesh(shaft, stoneLight);
      s.position.y = 0.45 + 3.1;
      const r = new THREE.Mesh(ring, stone);
      r.position.y = 0.45 + 6.2 + 0.1;
      const c = new THREE.Mesh(capital, stone);
      c.position.y = 0.45 + 6.2 + 0.45;
      column.add(b, s, r, c);
      column.position.set(x, 0, z);
      corridor.add(column);

      if (i > 0 && i < COUNT - 1) {
        const link = new THREE.Mesh(beam, stone);
        link.position.set(x, 7.35, z - UNIT / 2);
        corridor.add(link);
      }
    }
    const a = new THREE.Mesh(arch, stoneLight);
    a.position.set(0, 7.3, z);
    corridor.add(a);
  }
  scene.add(corridor);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 120), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -45);
  scene.add(floor);

  // ---- Misty glows between the arches.
  const mistTexture = makeGlowTexture(THREE, "rgba(150,110,255,0.55)");
  const mistGroup = new THREE.Group();
  [-14, -26, -38, -50].forEach((z, i) => {
    const mist = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 14),
      new THREE.MeshBasicMaterial({
        map: mistTexture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.35 - i * 0.03,
        fog: false,
      }),
    );
    mist.position.set(0, 4.5, z);
    mistGroup.add(mist);
  });
  scene.add(mistGroup);

  // ---- The logo, glowing at the far end of the corridor.
  const logoHaloTexture = makeGlowTexture(THREE, "rgba(160,110,255,0.9)");
  const logoHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshBasicMaterial({
      map: logoHaloTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.75,
      depthTest: false,
      fog: false,
    }),
  );
  logoHalo.renderOrder = 9;
  logoHalo.position.set(0, 4.4, LOGO_Z - 0.3);
  scene.add(logoHalo);

  const logoGroup = new THREE.Group();
  logoGroup.position.set(0, 4.4, LOGO_Z);
  scene.add(logoGroup);

  const logoTexture = await new THREE.TextureLoader().loadAsync("/logo.png").catch(() => null);
  if (isCancelled()) {
    renderer.dispose();
    renderer.domElement.remove();
    return null;
  }
  let logoMaterial: import("three").MeshBasicMaterial | null = null;
  const logoGeometry = new THREE.PlaneGeometry(20, 20);
  if (logoTexture) {
    logoTexture.colorSpace = THREE.SRGBColorSpace;
    logoTexture.anisotropy = 4;
    logoMaterial = new THREE.MeshBasicMaterial({
      map: logoTexture,
      transparent: true,
      depthWrite: false,
      depthTest: false, // drawn over the far columns, so the whole logo shows
      toneMapped: false,
      fog: false,
    });
    const logoMesh = new THREE.Mesh(logoGeometry, logoMaterial);
    logoMesh.renderOrder = 10;
    logoGroup.add(logoMesh);
  }

  // ---- Size, pointer and loop.
  let frame = 0;
  let running = false;
  let visible = true;
  let drawNow: () => void = () => {};

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 68 : 52; // a little wider on tall phone screens
    // Shift the picture up a little, so the logo sits above the headline.
    camera.setViewOffset(w, h, 0, Math.round(h * 0.13), w, h);
    camera.updateProjectionMatrix();
    if (!running) drawNow(); // resizing clears the canvas, so draw again when nothing is animating
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  if (!options.reduced) window.addEventListener("pointermove", onPointerMove, { passive: true });

  const lookTarget = new THREE.Vector3();
  const render = (time: number) => {
    // Gentle idle sway, so touch screens and still mice are not frozen.
    const idle = options.reduced ? 0 : 1;
    const sway = Math.sin(time * 0.00018) * 0.18 * idle;
    smooth.x += (pointer.x + sway - smooth.x) * 0.045;
    smooth.y += (pointer.y - smooth.y) * 0.045;

    // Orbit: the camera slides one way and looks the other, so the corridor seems to turn.
    camera.position.x = smooth.x * 2.4;
    camera.position.y = 3.1 - smooth.y * 0.7;
    camera.position.z = 4 + Math.sin(time * 0.00022) * 0.8 * idle;
    lookTarget.set(-smooth.x * 3.2, 4.4 - smooth.y * 1.2, -40);
    camera.lookAt(lookTarget);

    logoGroup.position.y = 4.4 + Math.sin(time * 0.0007) * 0.22 * idle;
    logoGroup.rotation.y = smooth.x * 0.32;
    logoGroup.rotation.x = smooth.y * 0.12;
    logoHalo.material.opacity = 0.7 + Math.sin(time * 0.0009) * 0.08 * idle;
    renderer.render(scene, camera);
  };

  drawNow = () => render(0);
  const loop = (time: number) => {
    if (!running) return;
    render(time);
    frame = requestAnimationFrame(loop);
  };
  const update = () => {
    const shouldRun = visible && !document.hidden && !options.reduced;
    if (shouldRun && !running) {
      running = true;
      frame = requestAnimationFrame(loop);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(container);
  document.addEventListener("visibilitychange", update);

  render(0); // one frame always, so the reduced-motion version is not blank
  update();

  return () => {
    running = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", update);
    window.removeEventListener("pointermove", onPointerMove);
    [shaft, base, capital, ring, arch, beam, logoGeometry].forEach((g) => g.dispose());
    [stone, stoneLight, floorMaterial].forEach((m) => m.dispose());
    floor.geometry.dispose();
    mistTexture.dispose();
    logoHaloTexture.dispose();
    logoTexture?.dispose();
    logoMaterial?.dispose();
    mistGroup.children.forEach((child) => {
      const mesh = child as import("three").Mesh;
      mesh.geometry.dispose();
      (mesh.material as import("three").Material).dispose();
    });
    logoHalo.geometry.dispose();
    (logoHalo.material as import("three").Material).dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

/** Plain-CSS version for browsers or computers without WebGL. The layers still follow the mouse. */
function Fallback({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || reduced) return;
    const onMove = (event: PointerEvent) => {
      element.style.setProperty("--px", String((event.clientX / window.innerWidth) * 2 - 1));
      element.style.setProperty("--py", String((event.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 overflow-hidden bg-page" style={{ ["--px" as string]: 0, ["--py" as string]: 0 }}>
      <div
        className="absolute inset-[-10%]"
        style={{
          transform: "translate(calc(var(--px) * -18px), calc(var(--py) * -12px))",
          transition: "transform 0.4s ease-out",
          backgroundImage:
            "radial-gradient(40% 45% at 50% 48%, rgba(150,110,255,0.55), transparent 70%), radial-gradient(35% 40% at 18% 70%, rgba(255,79,216,0.25), transparent 70%), radial-gradient(35% 40% at 82% 30%, rgba(79,155,255,0.25), transparent 70%)",
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt=""
        width={768}
        height={768}
        className="absolute left-1/2 top-[42%] w-[min(46vh,70vw)] -translate-x-1/2 -translate-y-1/2"
        style={{
          transform: "translate(calc(-50% + var(--px) * 26px), calc(-50% + var(--py) * 16px))",
          transition: "transform 0.4s ease-out",
        }}
      />
    </div>
  );
}

const subscribeNothing = () => () => {};
type Support = "unknown" | "yes" | "no";

export function HeroScene() {
  // "unknown" on the server and during hydration, so the first paint is just the dark page colour.
  const support = useSyncExternalStore<Support>(subscribeNothing, () => (hasWebGL() ? "yes" : "no"), () => "unknown");
  const supported = support === "yes";
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !supported) return;
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    startScene(container, { reduced }, () => cancelled).then((dispose) => {
      if (cancelled) dispose?.();
      else cleanup = dispose;
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [supported, reduced]);

  if (support === "no") return <Fallback reduced={reduced} />;
  return <div ref={containerRef} className="absolute inset-0 bg-page" />;
}
