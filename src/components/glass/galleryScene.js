// Work page gallery: project covers on glass panels along a path the camera
// flies down as the visitor scrolls. Panels can be hovered and clicked.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const SPACING = 7;
const PANEL_W = 4.8;
const PANEL_H = 3;
const lerp = (a, b, t) => a + (b - a) * t;

function background() {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#fbfcfd");
  grad.addColorStop(0.6, "#eef1f5");
  grad.addColorStop(1, "#dfe5ec");
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Used when an image can't be loaded (offline, blocked, no CORS).
function placeholder(title, category) {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 600;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 960, 600);
  grad.addColorStop(0, "#dfe7f2");
  grad.addColorStop(1, "#b9c9de");
  g.fillStyle = grad;
  g.fillRect(0, 0, 960, 600);
  g.fillStyle = "rgba(15,23,42,0.5)";
  g.font = "500 28px Arial, sans-serif";
  g.fillText((category || "").toUpperCase(), 60, 90);
  g.fillStyle = "#0f172a";
  g.font = "900 64px Arial, sans-serif";
  const words = (title || "").split(" ");
  let line = "";
  let y = 330;
  for (const w of words) {
    if (g.measureText(line + w).width > 840) {
      g.fillText(line, 60, y);
      line = "";
      y += 74;
    }
    line += w + " ";
  }
  g.fillText(line, 60, y);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Crop the texture like CSS object-fit: cover.
function cover(texture, aspect) {
  const img = texture.image;
  const ia = img.width / img.height;
  texture.matrixAutoUpdate = true;
  if (ia > aspect) {
    texture.repeat.set(aspect / ia, 1);
    texture.offset.set((1 - aspect / ia) / 2, 0);
  } else {
    texture.repeat.set(1, ia / aspect);
    texture.offset.set(0, (1 - ia / aspect) / 2);
  }
}

export const galleryLength = (n) => Math.max(1, n);

export function createGalleryScene(canvas, projects, { quality = "high" } = {}) {
  const high = quality === "high";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = background();
  scene.fog = new THREE.Fog("#eef1f5", 10, 30);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  camera.position.set(0, 0, 9);

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");

  const frameGeo = new RoundedBoxGeometry(PANEL_W + 0.3, PANEL_H + 0.3, 0.16, 3, 0.08);
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0,
    roughness: 0.06,
    transmission: high ? 1 : 0,
    transparent: !high,
    opacity: high ? 1 : 0.6,
    thickness: 0.3,
    ior: 1.45,
    clearcoat: 1,
    envMapIntensity: 1.2,
  });
  const planeGeo = new THREE.PlaneGeometry(PANEL_W, PANEL_H);

  const panels = projects.map((p, i) => {
    const group = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    group.position.set(side * 2.4, ((i % 3) - 1) * 0.35, -i * SPACING);
    group.rotation.y = side * -0.32;

    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.z = -0.1;
    group.add(frame);

    const mat = new THREE.MeshBasicMaterial({ map: placeholder(p.title, p.category), toneMapped: false });
    const plane = new THREE.Mesh(planeGeo, mat);
    plane.userData.index = i;
    group.add(plane);
    scene.add(group);

    if (p.image) {
      loader.load(
        p.image,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          cover(tex, PANEL_W / PANEL_H);
          mat.map.dispose();
          mat.map = tex;
          mat.needsUpdate = true;
        },
        undefined,
        () => {} // keep the placeholder
      );
    }
    return { group, plane, mat, side, hover: 0 };
  });

  // Loose glass blocks along the path.
  const blockCount = high ? 70 : 30;
  const blockGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.14);
  const blockMat = new THREE.MeshPhysicalMaterial({
    color: "#c7d5e8",
    roughness: 0.12,
    transparent: true,
    opacity: 0.7,
    clearcoat: 1,
    envMapIntensity: 1.2,
  });
  const blocks = new THREE.InstancedMesh(blockGeo, blockMat, blockCount);
  const dummy = new THREE.Object3D();
  const seeds = [];
  for (let i = 0; i < blockCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 5 + Math.random() * 6;
    seeds.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r * 0.6,
      z: 4 - Math.random() * (projects.length * SPACING + 6),
      s: 0.2 + Math.random() * 0.7,
      r: Math.random() * 6,
      v: (Math.random() - 0.5) * 0.4,
    });
  }
  scene.add(blocks);

  const state = { progress: 0, px: 0, py: 0, running: true, hovered: -1 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  const clock = new THREE.Clock();
  const look = new THREE.Vector3();
  let frame = 0;
  let cx = 0;
  let cy = 0;

  const last = Math.max(0, projects.length - 1);

  function draw() {
    const t = clock.getElapsedTime();
    const pos = state.progress * last; // fractional panel index
    const i0 = Math.floor(pos);
    const f = pos - i0;
    const a = panels[i0];
    const b = panels[Math.min(last, i0 + 1)];
    // Camera sits in front of the current panel, offset toward it.
    const ax = a ? a.side * 2.4 * 0.3 : 0;
    const bx = b ? b.side * 2.4 * 0.3 : 0;
    cx += (state.px - cx) * 0.05;
    cy += (state.py - cy) * 0.05;
    camera.position.set(lerp(ax, bx, f) + cx * 0.4, -cy * 0.3 + 0.3, 9 - pos * SPACING);
    look.set(lerp(ax, bx, f) * 1.6, 0, camera.position.z - 9);
    camera.lookAt(look);

    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(panels.map((p) => p.plane))[0];
    state.hovered = hit ? hit.object.userData.index : -1;

    panels.forEach((p, i) => {
      p.hover += ((state.hovered === i ? 1 : 0) - p.hover) * 0.12;
      p.group.scale.setScalar(1 + p.hover * 0.05);
      p.group.rotation.y = p.side * -0.32 * (1 - p.hover * 0.6) + Math.sin(t * 0.4 + i) * 0.02;
      p.group.position.y = ((i % 3) - 1) * 0.35 + Math.sin(t * 0.6 + i * 2) * 0.06;
      // Panels the camera has passed slide out to the side, out of the way.
      const passed = Math.max(0, i - pos) === 0 ? Math.max(0, pos - i - 0.3) : 0;
      p.group.position.x = p.side * (2.4 + passed * 6);
    });

    seeds.forEach((s, i) => {
      dummy.position.set(s.x, s.y + Math.sin(t * 0.5 + i) * 0.2, s.z);
      dummy.rotation.set(s.r + t * s.v, s.r * 0.7 + t * s.v, 0);
      dummy.scale.setScalar(s.s);
      dummy.updateMatrix();
      blocks.setMatrixAt(i, dummy.matrix);
    });
    blocks.instanceMatrix.needsUpdate = true;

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
    get hovered() {
      return state.hovered;
    },
    // x, y in -1..1 (y down). Used for parallax and hover picking.
    pointer(x, y) {
      state.px = x;
      state.py = y;
      ndc.set(x, -y);
    },
    clearPointer() {
      ndc.set(9, 9);
    },
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 1 ? 55 : 40;
      camera.updateProjectionMatrix();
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
      panels.forEach((p) => {
        p.mat.map?.dispose();
        p.mat.dispose();
      });
      frameGeo.dispose();
      frameMat.dispose();
      planeGeo.dispose();
      blockGeo.dispose();
      blockMat.dispose();
      scene.background.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
