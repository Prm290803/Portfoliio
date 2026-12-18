// BuildCrew "glass blocks" scene (plain three.js, loaded on demand).
//
// Hundreds of glass blocks fly in and assemble the BUILDCREW wordmark. As the
// visitor scrolls, the blocks break apart into a tunnel the camera flies
// through, then settle into a loose cloud behind the closing headline.
//
// The React side only feeds in numbers (assembly progress, scroll progress,
// pointer position); everything else happens here, outside React renders.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// Seeded random, so the layout is the same on every visit.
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

// Draws the wordmark on a canvas and returns one cell per filled pixel block.
function sampleWordmark(lines, cols) {
  const canvas = document.createElement("canvas");
  const w = cols * 10;
  const lineH = Math.round(w / Math.max(...lines.map((l) => l.length)) * 1.25);
  canvas.width = w;
  canvas.height = lineH * lines.length;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = lineH;
  const font = (s) => `900 ${s}px Archivo, "Arial Black", Arial, sans-serif`;
  ctx.font = font(size);
  while (size > 8 && Math.max(...lines.map((l) => ctx.measureText(l).width)) > w * 0.96) {
    size -= 2;
    ctx.font = font(size);
  }
  lines.forEach((l, i) => ctx.fillText(l, w / 2, lineH * (i + 0.5)));

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = 10;
  const rows = Math.floor(canvas.height / step);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // A cell counts as filled when most of its pixels are ink.
      let ink = 0;
      for (let y = 2; y < step; y += 3) {
        for (let x = 2; x < step; x += 3) {
          if (data[((r * step + y) * canvas.width + (c * step + x)) * 4 + 3] > 128) ink++;
        }
      }
      if (ink >= 5) cells.push({ c, r });
    }
  }
  return { cells, cols, rows };
}

function makeBackground() {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#fbfcfd");
  grad.addColorStop(0.55, "#eef1f5");
  grad.addColorStop(1, "#dfe5ec");
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlassScene(canvas, { quality = "high", aspect = 16 / 9 } = {}) {
  const portrait = aspect < 0.9;
  const high = quality === "high";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: high, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = makeBackground();
  const FOG = new THREE.Color("#eef1f5");
  scene.fog = new THREE.Fog(FOG, 14, 46);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  const START_Z = portrait ? 19 : 15;
  const END_Z = -54;
  camera.position.set(0, 0, START_Z);

  const key = new THREE.DirectionalLight("#ffffff", 1.4);
  key.position.set(4, 6, 8);
  scene.add(key);
  scene.add(new THREE.AmbientLight("#dfe7f2", 0.5));

  // ---- Layout ------------------------------------------------------------
  const lines = portrait ? ["BUILD", "CREW"] : ["BUILDCREW"];
  const cols = portrait ? 44 : high ? 78 : 64;
  const { cells, rows } = sampleWordmark(lines, cols);
  // Fit the wordmark to ~84% of the visible width at its distance.
  const visibleWidth = 2 * START_Z * Math.tan(THREE.MathUtils.degToRad(17.5)) * aspect;
  const logoWidth = Math.min(portrait ? 9 : 13, visibleWidth * 0.84);
  const cell = logoWidth / cols;
  const extra = high ? 180 : 80;
  const count = cells.length + extra;
  const rand = rng(20260101);

  const logo = new Float32Array(count * 3);
  const start = new Float32Array(count * 3);
  const tunnel = new Float32Array(count * 3);
  const cloud = new Float32Array(count * 3);
  const spin = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  const scale = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const isLogo = i < cells.length;
    let x, y, z;
    if (isLogo) {
      const { c, r } = cells[i];
      x = (c - cols / 2 + 0.5) * cell;
      y = -(r - rows / 2 + 0.5) * cell;
      z = (rand() - 0.5) * cell * 0.6;
      scale[i] = cell * 0.96;
      delay[i] = clamp01((x / logoWidth + 0.5) * 0.7 + rand() * 0.3);
    } else {
      // Loose "dust" blocks drifting around the wordmark.
      const a = rand() * Math.PI * 2;
      const rad = 7 + rand() * 9;
      x = Math.cos(a) * rad * (portrait ? 0.6 : 1);
      y = Math.sin(a) * rad * 0.55;
      z = -4 - rand() * 14;
      scale[i] = cell * (0.6 + rand() * 1.6);
      delay[i] = rand();
    }
    logo.set([x, y, z], i * 3);

    // Fly in from far away, roughly from the direction they sit in.
    const dir = new THREE.Vector3(x + (rand() - 0.5) * 6, y + (rand() - 0.5) * 6, 4 + rand() * 8).normalize();
    const dist = 14 + rand() * 16;
    start.set([x + dir.x * dist, y + dir.y * dist, z + dir.z * dist - 10], i * 3);

    // Tunnel the camera flies through.
    const ta = rand() * Math.PI * 2;
    const tr = (portrait ? 2.2 : 3.4) + rand() * (portrait ? 2.2 : 3.2);
    tunnel.set([Math.cos(ta) * tr, Math.sin(ta) * tr * 0.8, 8 - rand() * 66], i * 3);

    // Cloud behind the closing headline: keep the middle clear for the text.
    let cx = (rand() - 0.5) * (portrait ? 12 : 30);
    let cy = (rand() - 0.5) * (portrait ? 18 : 15);
    if (Math.abs(cx) < (portrait ? 4 : 9) && Math.abs(cy) < (portrait ? 5 : 3.5)) {
      cx += Math.sign(cx || 1) * (portrait ? 4 : 9);
    }
    cloud.set([cx, cy, END_Z - 14 - rand() * 16], i * 3);

    spin.set([(rand() - 0.5) * 2, (rand() - 0.5) * 2, (rand() - 0.5) * 2], i * 3);
  }

  // ---- Blocks ------------------------------------------------------------
  const geometry = new RoundedBoxGeometry(1, 1, 1, high ? 3 : 2, 0.14);
  const material = high
    ? new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        metalness: 0,
        roughness: 0.08,
        transmission: 1,
        thickness: 0.9,
        ior: 1.5,
        attenuationColor: new THREE.Color("#6d8bb3"),
        attenuationDistance: 1.1,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        iridescence: 0.35,
        iridescenceIOR: 1.3,
        envMapIntensity: 1.3,
        specularIntensity: 1,
      })
    : new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        metalness: 0.15,
        roughness: 0.15,
        transparent: true,
        opacity: 0.9,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.1,
      });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  // Wordmark blocks are tinted deeper than the loose ones so the letters read.
  const ink = new THREE.Color("#6f8fbd");
  const mist = new THREE.Color("#e4ecf6");
  for (let i = 0; i < count; i++) mesh.setColorAt(i, i < cells.length ? ink : mist);
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  // ---- State fed from React ---------------------------------------------
  const state = { assemble: 0, progress: 0, px: 0, py: 0, running: true };
  const camPointer = { x: 0, y: 0 };

  const dummy = new THREE.Object3D();
  const clock = new THREE.Clock();
  let frame = 0;

  function update() {
    const t = clock.getElapsedTime();
    const p = state.progress;
    const intoTunnel = smooth(0.06, 0.4, p);
    const intoCloud = smooth(0.6, 0.9, p);

    for (let i = 0; i < count; i++) {
      const k = i * 3;
      const d = delay[i];
      const a = easeOutCubic(clamp01((state.assemble - d * 0.45) / 0.55));
      const toT = easeInOutCubic(clamp01((intoTunnel - d * 0.35) / 0.65));
      const toC = easeInOutCubic(clamp01((intoCloud - (1 - d) * 0.3) / 0.7));

      // logo (with fly-in) → tunnel → cloud
      let x = lerp(start[k], logo[k], a);
      let y = lerp(start[k + 1], logo[k + 1], a);
      let z = lerp(start[k + 2], logo[k + 2], a);
      x = lerp(x, tunnel[k], toT);
      y = lerp(y, tunnel[k + 1], toT);
      z = lerp(z, tunnel[k + 2], toT);
      x = lerp(x, cloud[k], toC);
      y = lerp(y, cloud[k + 1], toC);
      z = lerp(z, cloud[k + 2], toC);

      // Gentle float, stronger once the blocks are loose.
      const loose = Math.max(1 - a, toT);
      const bob = Math.sin(t * 0.8 + d * 12) * (0.02 + loose * 0.12);
      dummy.position.set(x, y + bob, z);

      const r = (1 - a) * 3 + loose * (t * 0.35 + d * 6);
      dummy.rotation.set(spin[k] * r, spin[k + 1] * r + (1 - toT) * camPointer.x * 0.15, spin[k + 2] * r);
      const sc = scale[i] * (0.25 + 0.75 * a) * (1 + toC * 0.4);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    // Camera: hold on the wordmark, fly down the tunnel, ease into the cloud.
    const fly = easeInOutCubic(smooth(0.12, 0.86, p));
    camPointer.x += (state.px - camPointer.x) * 0.05;
    camPointer.y += (state.py - camPointer.y) * 0.05;
    camera.position.set(camPointer.x * 0.7, -camPointer.y * 0.45, lerp(START_Z, END_Z, fly));
    camera.lookAt(camPointer.x * 0.2, -camPointer.y * 0.1, camera.position.z - 20);
    camera.rotation.z = Math.sin(fly * Math.PI) * 0.18;
  }

  function render() {
    if (!state.running) return;
    update();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  }

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  frame = requestAnimationFrame(render);

  return {
    set assemble(v) {
      state.assemble = v;
    },
    set progress(v) {
      state.progress = v;
    },
    pointer(x, y) {
      state.px = x;
      state.py = y;
    },
    pause() {
      state.running = false;
      cancelAnimationFrame(frame);
    },
    resume() {
      if (state.running) return;
      state.running = true;
      clock.getDelta();
      frame = requestAnimationFrame(render);
    },
    resize,
    dispose() {
      state.running = false;
      cancelAnimationFrame(frame);
      geometry.dispose();
      material.dispose();
      scene.background.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
