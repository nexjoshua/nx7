/* nx7 3D scenes (Three.js). Mounts on <canvas data-3d="core"> (logo + message flow) or <canvas data-3d="logo"> (logo only).
   Needs the import map in the page head:
   <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script> */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// nx7 logo points from the 200-unit SVG box, centred and scaled to 3D units
const P = (x, y) => new THREE.Vector3((x - 97) / 55, -(y - 108) / 55, 0);
const A = P(38, 52), B = P(156, 52), C = P(78, 164), R = 24 / 55, T = 6.5 / 55, BIG = 30 / 55;

function tube(from, to, r, mat) {
  const len = from.distanceTo(to), g = new THREE.CylinderGeometry(r, r, len, 32, 1, false);
  const m = new THREE.Mesh(g, mat);
  m.position.copy(from).add(to).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return m;
}

function buildLogo(mat) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, T, 32, 96), mat); ring.position.copy(A); g.add(ring);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(BIG, 64, 48), mat); s1.position.copy(B); g.add(s1);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(BIG, 64, 48), mat); s2.position.copy(C); g.add(s2);
  g.add(tube(A.clone().add(new THREE.Vector3(R, 0, 0)), B, T, mat));
  g.add(tube(B, C, T, mat));
  return g;
}

function mount(canvas) {
  const kind = canvas.dataset["3d"] || "core";
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.replaceWith(Object.assign(document.createElement("div"), { className: "no3d", textContent: "3D needs WebGL, which this browser has turned off." })); return; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  cam.position.set(0, 0, kind === "logo" ? 7 : 11.5);

  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .16, clearcoat: 1, clearcoatRoughness: .1 });
  const world = new THREE.Group(); scene.add(world);
  const logo = buildLogo(chrome); world.add(logo);
  scene.add(new THREE.AmbientLight(0xffffff, .35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);

  const movers = [];
  if (kind === "core") {
    // message streams: three channels in, three outcomes out
    const chans = [[0x0099ff, new THREE.Vector3(-4.2, 1.6, -1.2)], [0xe1306c, new THREE.Vector3(-4.6, -.2, 1.2)], [0x25d366, new THREE.Vector3(-4.0, -2.0, -.6)]];
    const outs = [new THREE.Vector3(4.2, 1.8, -.8), new THREE.Vector3(4.6, .1, 1.0), new THREE.Vector3(4.0, -1.9, -.4)];
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .14 });
    const addPath = (pts, color, n) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)), lineMat));
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), new THREE.MeshBasicMaterial({ color }));
        world.add(m); movers.push({ m, curve, off: i / n, speed: .12 + Math.random() * .05 });
      }
    };
    chans.forEach(([col, p]) => {
      const node = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 24), new THREE.MeshPhysicalMaterial({ color: col, metalness: .3, roughness: .25, clearcoat: 1, emissive: col, emissiveIntensity: .35 }));
      node.position.copy(p); world.add(node);
      addPath([p, p.clone().lerp(A, .5).add(new THREE.Vector3(0, .6, .8)), A], col, 4);
    });
    outs.forEach(p => {
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(.2), chrome); node.position.copy(p); world.add(node);
      addPath([C, C.clone().lerp(p, .5).add(new THREE.Vector3(0, -.4, .9)), p], 0xffffff, 3);
    });
    // drifting dust for depth
    const dust = new THREE.BufferGeometry(), N = 260, arr = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) arr[i] = (Math.random() - .5) * (i % 3 === 2 ? 6 : 14);
    dust.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    world.add(new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xffffff, size: .025, transparent: true, opacity: .35 })));
  }

  let tx = 0, ty = 0, rx = 0, ry = 0, visible = true, scrollK = 0;
  const host = canvas.parentElement;
  host.addEventListener("pointermove", e => { const r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; }, { passive: true });
  host.addEventListener("pointerleave", () => { tx = ty = 0; });
  addEventListener("scroll", () => { const r = canvas.getBoundingClientRect(); scrollK = Math.max(-1, Math.min(1, (innerHeight / 2 - (r.top + r.height / 2)) / innerHeight)); }, { passive: true });

  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(loop); }, { rootMargin: "100px" }).observe(canvas);

  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    rx += (ty * .25 - rx) * .06; ry += (tx * .45 - ry) * .06;
    world.rotation.x = rx + (reduce ? 0 : Math.sin(t * .4) * .05);
    world.rotation.y = ry + (reduce ? 0 : Math.sin(t * .25) * .35) + scrollK * .6;
    logo.position.y = reduce ? 0 : Math.sin(t * .9) * .06;
    movers.forEach(o => { const u = reduce ? o.off : (o.off + t * o.speed) % 1; o.m.position.copy(o.curve.getPoint(u)); o.m.scale.setScalar(.6 + Math.sin(u * Math.PI) * .8); });
    renderer.render(scene, cam);
    if (visible && !reduce) requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

document.querySelectorAll("canvas[data-3d]").forEach(mount);
