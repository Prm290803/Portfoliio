// Ambient background: a few dozen glass blocks drifting slowly, with a
// gentle parallax as the page scrolls. Much lighter than the hero scene.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createFieldScene(canvas, { theme = "light", count = 36, seed = 7, animate = true } = {}) {
  const dark = theme === "dark";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 18);

  const geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.14);
  const material = new THREE.MeshPhysicalMaterial({
    color: dark ? "#8fb0dc" : "#c7d5e8",
    metalness: 0.1,
    roughness: 0.12,
    transparent: true,
    opacity: dark ? 0.35 : 0.75,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: dark ? 0.8 : 1.2,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const rand = rng(seed);
  const blocks = Array.from({ length: count }, () => {
    // Keep blocks toward the sides so they sit behind margins, not text.
    const side = rand() < 0.5 ? -1 : 1;
    return {
      x: side * (5 + rand() * 9),
      y: (rand() - 0.5) * 26,
      z: -rand() * 14,
      s: 0.35 + rand() * 1.3,
      rx: rand() * Math.PI,
      ry: rand() * Math.PI,
      vr: (rand() - 0.5) * 0.25,
      depth: 0.4 + rand() * 0.9,
    };
  });

  const state = { progress: 0, px: 0, py: 0, running: true };
  const dummy = new THREE.Object3D();
  const clock = new THREE.Clock();
  let frame = 0;
  let cx = 0;
  let cy = 0;

  function draw() {
    const t = animate ? clock.getElapsedTime() : 0;
    cx += (state.px - cx) * 0.04;
    cy += (state.py - cy) * 0.04;
    blocks.forEach((b, i) => {
      // Parallax: nearer blocks move more with scroll.
      const y = b.y + (state.progress - 0.5) * 14 * b.depth + Math.sin(t * 0.5 + i) * 0.25;
      dummy.position.set(b.x + cx * b.depth * 0.6, y - cy * b.depth * 0.4, b.z);
      dummy.rotation.set(b.rx + t * b.vr, b.ry + t * b.vr * 0.7, 0);
      dummy.scale.setScalar(b.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function loop() {
    if (!state.running) return;
    draw();
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);

  return {
    set progress(v) {
      state.progress = v;
    },
    pointer(x, y) {
      state.px = x;
      state.py = y;
    },
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Narrow screens: pull the camera back so side blocks stay in view.
      camera.position.z = w / h < 0.9 ? 30 : 18;
      camera.updateProjectionMatrix();
      if (!state.running) draw();
    },
    pause() {
      state.running = false;
      cancelAnimationFrame(frame);
    },
    resume() {
      if (state.running) return;
      state.running = true;
      frame = requestAnimationFrame(loop);
    },
    dispose() {
      state.running = false;
      cancelAnimationFrame(frame);
      geometry.dispose();
      material.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
