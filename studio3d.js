import * as THREE from 'three';
import { buildInterests } from './studio-objects.js?v=3';
THREE.ColorManagement.enabled = false;

const PALETTE = { paper: 0xf5efe6, paper2: 0xece3d6, ink: 0x232020, accent: 0xff8a1f, deep: 0xd45a00 };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = new THREE.Clock();
const gradMap = (() => {
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  return r;
}

function observeResize(canvas, onResize) {
  const ro = new ResizeObserver(() => onResize(canvas.getBoundingClientRect()));
  ro.observe(canvas);
  return ro;
}

function observeVisibility(canvas, onVisible) {
  const io = new IntersectionObserver(([e]) => onVisible(e.isIntersecting), { rootMargin: '100px' });
  io.observe(canvas);
  return io;
}

function ease(current, target, factor) { return current + (target - current) * factor; }

function setupPiece1() {
  const canvas = document.getElementById('hero-3d');
  if (!canvas) return;
  let renderer, scene, camera, group, objects = [], scrollY = 0, lastScrollY = window.scrollY, mx = 0, my = 0, looping = false, visible = true, pmx = 0, pmy = 0;
  try { renderer = makeRenderer(canvas); } catch { document.documentElement.classList.add('no-gl'); return; }
  document.documentElement.classList.add('gl-on');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 14;
  const light = new THREE.DirectionalLight(0xffffff, 2.2); light.position.set(4, 6, 8); scene.add(light);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  group = new THREE.Group(); scene.add(group);
  // interests as chunky ink-outlined objects; holder bobs, spinner turns, label stays upright
  const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap });
  const inkMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide });
  const FACE = { gear: [Math.PI / 2, 0], chip: [Math.PI / 2.6, 0], f1: [0.25, -0.5], chart: [0, -0.35], code: [0, 0], film: [0, 0.3] };
  buildInterests(THREE, toon).forEach((it, i) => {
    const meshes = []; it.object.traverse(m => m.isMesh && meshes.push(m));
    meshes.forEach(m => {
      const o = new THREE.Mesh(m.geometry, inkMat);
      o.scale.setScalar(1.08);
      m.add(o);
    });
    const [fx, fy] = FACE[it.key] || [0, 0];
    it.object.rotation.set(fx, fy, 0);
    const spinner = new THREE.Group(); spinner.add(it.object);
    const holder = new THREE.Group(); holder.add(spinner);
    holder.position.z = (i % 3) - 1;
    holder.userData = { key: it.key, spinner, phase: i * 1.3, speed: 0.35 + (i % 3) * 0.12, baseY: 0, extra: 0 };
    group.add(holder);
    objects.push(holder);
  });
  // each object sits on an HTML slot (.islot[data-k]) laid out by CSS, so it never lands on the type
  const slotEls = Object.fromEntries([...document.querySelectorAll('.islot[data-k]')].map(e => [e.dataset.k, e]));
  function onResize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    objects.forEach(o => {
      const el = slotEls[o.userData.key];
      o.visible = !!el && el.offsetParent !== null;
      if (!o.visible) return;
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2 - rect.left, cy = r.top + r.height / 2 - rect.top;
      const halfH = (camera.position.z - o.position.z) * tan, halfW = halfH * camera.aspect;
      o.position.x = (cx / rect.width * 2 - 1) * halfW;
      o.userData.baseY = -(cy / rect.height * 2 - 1) * halfH;
      o.position.y = o.userData.baseY;
      o.scale.setScalar((r.height / rect.height) * 2 * halfH / 2.4);
    });
    if (REDUCED) renderer.render(scene, camera); // setSize clears the one static frame
  }
  document.fonts?.ready.then(onResize);
  observeResize(canvas, onResize);
  onResize();
  window.addEventListener('pointermove', e => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; });
  function animate() {
    if (!visible || document.hidden) { looping = false; return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    const scrollDelta = window.scrollY - lastScrollY; lastScrollY = window.scrollY;
    pmx = ease(pmx, mx, 0.06); pmy = ease(pmy, my, 0.06);
    objects.forEach(o => {
      const u = o.userData;
      u.extra = THREE.MathUtils.lerp(u.extra, THREE.MathUtils.clamp(scrollDelta * 0.04, -3, 3), 0.1);
      // gentle sway so each object stays readable, plus a spin kick while scrolling
      u.spinner.rotation.y = pmx * 0.5 + Math.sin(t * u.speed + u.phase) * 0.6 + (u.spin = (u.spin || 0) + u.extra * dt);
      u.spinner.rotation.x = pmy * 0.3 + Math.sin(t * 0.5 + u.phase) * 0.15;
      o.position.y = u.baseY + Math.sin(t * 1.2 + u.phase) * 0.12 * o.scale.x;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  function start() { if (REDUCED) { renderer.render(scene, camera); return; } if (!looping) { looping = true; requestAnimationFrame(animate); } }
  observeVisibility(canvas, v => { visible = v; if (v) start(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) start(); });
  start();
}

function setupPiece2() {
  const canvas = document.getElementById('portrait-3d');
  if (!canvas || !canvas.dataset.src) return;
  let renderer;
  try { renderer = makeRenderer(canvas); } catch { document.documentElement.classList.add('no-gl'); return; }
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  camera.position.z = 5;
  const img = new Image();
  img.onerror = () => canvas.parentElement?.classList.add('gl-fail');
  img.onload = () => {
    const aspect = img.naturalWidth / img.naturalHeight;
    const cols = canvas.getBoundingClientRect().width < 420 ? 60 : 90;
    const rows = Math.round(cols / aspect);
    const oc = document.createElement('canvas');
    oc.width = cols; oc.height = rows;
    const octx = oc.getContext('2d', { willReadFrequently: true });
    octx.drawImage(img, 0, 0, cols, rows);
    const data = octx.getImageData(0, 0, cols, rows).data;
    const cell = 2 / cols, dots = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (data[i + 3] < 40) continue;
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      dots.push({ x: (x + 0.5 - cols / 2) * cell, y: (rows / 2 - y - 0.5) * cell, z: (1 - lum) * 0.9,
        s: cell * (0.25 + 0.95 * (1 - lum)), row: y, orange: lum > 0.72 });
    }
    const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), dots.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const ink = new THREE.Color(PALETTE.ink), orange = new THREE.Color(PALETTE.accent);
    dots.forEach((d, i) => mesh.setColorAt(i, d.orange ? orange : ink));
    mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    let mx = 0, my = 0, over = false, visible = false, introStart = -1, looping = false;
    const halfH = rows / cols;
    function fit(rect) {
      renderer.setSize(rect.width, rect.height, false);
      const ca = rect.width / Math.max(rect.height, 1), pad = 1.06;
      let w = pad, h = pad * halfH;
      if (w / h > ca) h = w / ca; else w = h * ca;
      Object.assign(camera, { left: -w, right: w, top: h, bottom: -h });
      camera.updateProjectionMatrix();
      if (REDUCED) { layout(0); renderer.render(scene, camera); }
    }
    observeResize(canvas, fit);
    fit(canvas.getBoundingClientRect());
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1; over = true;
    });
    canvas.addEventListener('pointerleave', () => { over = false; });
    function layout(t) {
      const prog = REDUCED ? 1 : Math.min((t - introStart) / 1.2, 1);
      const gx = (mx * (camera.right)), gy = (-my * camera.top), r = 9 * cell;
      dots.forEach((d, i) => {
        const delay = (d.row / rows) * 0.4, k = Math.max(0, Math.min(1, (prog - delay) / (1 - delay)));
        let s = d.s * (1 - Math.pow(1 - k, 3)), z = d.z;
        if (over) { const dist = Math.hypot(d.x - gx, d.y - gy); if (dist < r) { const f = (1 - dist / r) ** 2; z += f * 1.2; s *= 1 + f * 0.6; } }
        m.compose(p.set(d.x, d.y, z), q, sc.set(s, s, 1));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      return prog >= 1;
    }
    function frame() {
      if (!visible || document.hidden) { looping = false; return; }
      const t = performance.now() / 1000;
      if (introStart < 0) introStart = t;
      layout(t);
      mesh.rotation.x = ease(mesh.rotation.x, over ? my * 0.25 : 0, 0.08);
      mesh.rotation.y = ease(mesh.rotation.y, over ? mx * 0.35 : Math.sin(t * 0.4) * 0.12, 0.08);
      renderer.render(scene, camera);
      canvas.classList.add('gl-ready');
      requestAnimationFrame(frame);
    }
    function start() { if (REDUCED) { layout(0); renderer.render(scene, camera); canvas.classList.add('gl-ready'); return; } if (!looping) { looping = true; requestAnimationFrame(frame); } }
    observeVisibility(canvas, v => { visible = v; if (v) start(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) start(); });
  };
  img.src = canvas.dataset.src;
}

try { setupPiece1(); } catch (e) { console.warn("hero 3d:", e); }
try { setupPiece2(); } catch (e) { console.warn("portrait 3d:", e); }

export const __studio3d = true;