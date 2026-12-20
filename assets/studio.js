/* nx7 Bot Studio (studio.html)
   Clients teach their AI chatbot lesson by lesson and test it. The chrome nx7 logo is the bot:
   its hollow start node is the eye, and every lesson learned grows a connected node, like a workflow.
   Saves to the same nx7_bots row as "Train your bot" in the dashboard (data.studio holds the extra settings). */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o == null ? null : o));
const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, p, v) => { const ks = p.split("."), last = ks.pop(); ks.reduce((a, k) => (a[k] = a[k] || {}), o)[last] = v; };
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DAY = 864e5;
const QS = new URLSearchParams(location.search);
const GUEST = QS.has("guest");               // try-it mode for visitors: no sign-in, saved in this browser only
const EMBED = QS.has("embed");               // shown inside the Bot Studio section of the home page
const toParent = m => { if (EMBED && parent !== window) try { parent.postMessage(Object.assign({ nx7studio: 1 }, m), location.origin); } catch (e) {} };
const LOGO = '<svg viewBox="6 18 184 180" fill="none" aria-hidden="true"><circle cx="38" cy="52" r="24" stroke="currentColor" stroke-width="12"/><path d="M62 52H156L78 164" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="156" cy="52" r="30" fill="currentColor"/><circle cx="78" cy="164" r="30" fill="currentColor"/></svg>';

const LESSONS = [
  { id: "identity", ic: "id-badge", g: "\uf2c1", t: "Identity" },
  { id: "voice", ic: "microphone-lines", g: "\uf3c9", t: "Voice" },
  { id: "knowledge", ic: "book-open", g: "\uf518", t: "Knowledge" },
  { id: "examples", ic: "comments", g: "\uf086", t: "Examples" },
  { id: "rules", ic: "shield-halved", g: "\uf3ed", t: "Rules" },
  { id: "test", ic: "flask", g: "\uf0c3", t: "Test" },
  { id: "live", ic: "rocket", g: "\uf135", t: "Go live" }
];
const SKILLS = LESSONS.slice(0, 6);
const FINISHES = [["chrome", "Chrome"], ["onyx", "Onyx"], ["pearl", "Pearl"], ["steel", "Steel"]];
const CHANNELS = [
  { id: "messenger", n: "Messenger", ic: "fa-brands fa-facebook-messenger", c: "ms" },
  { id: "instagram", n: "Instagram", ic: "fa-brands fa-instagram", c: "ig" },
  { id: "whatsapp", n: "WhatsApp", ic: "fa-brands fa-whatsapp", c: "wa" },
  { id: "website", n: "Website chat", ic: "fa-solid fa-globe", c: "wb" }
];
const INDUSTRIES = ["Aircon and HVAC", "Dental clinic", "Salon and spa", "Restaurant", "Real estate", "Online shop", "Home services", "Other"];

/* =========================================================
   data
   ========================================================= */
const A = window.NX7Auth, sb = A.client, live = A.live;
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const SAMPLE_BOT = {
  name: "CoolPro Aircon", industry: "Aircon and HVAC", hours: "Mon to Sat, 8 AM to 6 PM", location: "Downtown and nearby cities", web: "", tone: "friendly",
  services: "Split-type cleaning: $45 per unit\nWindow-type cleaning: $30 per unit\nInverter installation: from $180\nRepair check-up: $25 (waived if we do the repair)",
  faqs: [{ q: "Do you accept card payments?", a: "Yes, we accept card, bank transfer and cash after the service." }, { q: "How long does a cleaning take?", a: "About 45 minutes to 1 hour per unit." }, { q: "Do you service all brands?", a: "Yes, we service all major brands including Daikin, Carrier, LG and Panasonic." }],
  alert: "owner@coolpro.example", never: "Discounts not listed above", meta: {}
};
let user, acct, reqs = [];
const db = {
  async account() {
    if (!live) { let a = ls.get("nx7_demo_account"); if (!a) { a = { plan: "trial", trial_ends_at: new Date(Date.now() + 12 * DAY).toISOString(), created_at: new Date().toISOString(), channels: {} }; ls.set("nx7_demo_account", a); } return a; }
    let { data } = await sb.from("nx7_accounts").select("*").eq("user_id", user.id).maybeSingle();
    if (!data) { const ins = await sb.from("nx7_accounts").insert({ user_id: user.id, email: user.email || null, name: user.name, ...(user.phone ? { phone: user.phone } : {}) }).select().single(); data = ins.data; }
    return data || { plan: "trial", trial_ends_at: new Date(Date.now() + 14 * DAY).toISOString(), channels: {} };
  },
  async bot() {
    if (!live) return ls.get("nx7_demo_bot") || clone(SAMPLE_BOT);
    const { data, error } = await sb.from("nx7_bots").select("data").eq("user_id", user.id).maybeSingle();
    if (error) throw new Error("Couldn't load your bot. Check your connection and try again.");
    return (data && data.data) || { name: "", industry: "", hours: "", location: "", web: "", tone: "friendly", services: "", faqs: [], alert: user.email || "", never: "", meta: {} };
  },
  async saveBot(d) {
    if (!live) { ls.set("nx7_demo_bot", d); await new Promise(r => setTimeout(r, 450)); return true; }
    const { error } = await sb.from("nx7_bots").upsert({ user_id: user.id, data: d, updated_at: new Date().toISOString() });
    return !error;
  },
  async reqs() {
    if (!live) return ls.get("nx7_demo_reqs") || [];
    const { data } = await sb.from("nx7_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    return data || [];
  },
  async addReq(kind, payload) {
    const r = { kind, payload, created_at: new Date().toISOString(), status: "open" };
    if (!live) { reqs.unshift(r); ls.set("nx7_demo_reqs", reqs); return true; }
    const { error } = await sb.from("nx7_requests").insert({ user_id: user.id, kind, payload });
    if (!error) reqs.unshift(r);
    return !error;
  }
};

if (GUEST) {
  const GB = { name: "", industry: "", hours: "", location: "", web: "", tone: "friendly", services: "", faqs: [], alert: "", never: "", meta: {} };
  Object.assign(db, {
    async account() { return { plan: "trial", trial_ends_at: new Date(Date.now() + 30 * DAY).toISOString(), channels: {} }; },
    async bot() { return ls.get("nx7_guest_bot") || Object.assign(clone(SAMPLE_BOT), { meta: {}, studio: {} }); },
    async saveBot(d) { ls.set("nx7_guest_bot", d); await new Promise(r => setTimeout(r, 400)); return true; },
    async reqs() { return []; },
    async addReq() { return true; }
  });
  void GB;
}
function normal(b) {
  b = b || {}; b.faqs = Array.isArray(b.faqs) ? b.faqs : []; b.meta = b.meta || {}; b.tone = b.tone || "friendly";
  ["name", "industry", "hours", "location", "web", "services", "alert", "never"].forEach(k => { if (b[k] == null) b[k] = ""; });
  const s = b.studio = b.studio || {};
  s.identity = Object.assign({ name: "", greeting: "", finish: "chrome", language: "auto", logo: "", color: "" }, s.identity);
  s.voice = Object.assign({ warmth: 4, formality: 2, length: 2, emoji: 1, po: false }, s.voice);
  s.examples = Array.isArray(s.examples) ? s.examples : [];
  s.rules = Object.assign({ booking: true, leads: true, followup: true, handover_when: "", handover_msg: "" }, s.rules);
  return b;
}
const S = { bot: null, saved: null, lesson: 0, chat: [], channel: "messenger", busy: false, dirty: false, saving: false };
const botName = () => (S.bot && S.bot.studio.identity.name.trim()) || "your bot";
const biz = () => (S.bot && S.bot.name.trim()) || "your business";
function doneMap(b = S.saved) {
  const s = b.studio;
  return {
    identity: !!(s.identity.name.trim() && s.identity.greeting.trim()),
    voice: !!s.voice.set,
    knowledge: !!(b.name.trim() && b.services.trim().length > 10 && b.faqs.filter(f => f.q && f.a).length >= 2),
    examples: s.examples.filter(e => e.c && e.r).length >= 3,
    rules: !!s.rules.set,
    test: !!b.meta.tested
  };
}
const pctOf = d => Math.round(Object.values(d).filter(Boolean).length / 6 * 100);

/* =========================================================
   3D: the nx7 logo learns
   ========================================================= */
let scene = null;
async function load3D() {
  try {
    const T = await import("three");
    const [{ RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([import("three/addons/environments/RoomEnvironment.js"), import("three/addons/geometries/RoundedBoxGeometry.js")]);
    return { T, RoomEnvironment, RoundedBoxGeometry };
  } catch (e) { return null; }
}
function createScene(canvas, L) {
  const { T, RoomEnvironment, RoundedBoxGeometry } = L;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
  const mobile = matchMedia("(max-width: 980px)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const sc = new T.Scene();
  sc.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const cam = new T.PerspectiveCamera(32, 1, .1, 100); cam.position.set(0, 0, 12);
  const world = new T.Group(); sc.add(world);
  sc.add(new T.AmbientLight(0xffffff, .3));
  const key = new T.DirectionalLight(0xffffff, 2.1); key.position.set(3, 4, 5); sc.add(key);
  const rim = new T.DirectionalLight(0xffffff, 1.2); rim.position.set(-4, 2, -3); sc.add(rim);

  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.22, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glow = (size, op) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };

  const FIN = {
    chrome: { color: 0xffffff, metalness: 1, roughness: .15, clearcoat: 1, clearcoatRoughness: .1 },
    onyx: { color: 0x1a1a22, metalness: .9, roughness: .18, clearcoat: 1, clearcoatRoughness: .05 },
    pearl: { color: 0xf3f3f7, metalness: .12, roughness: .3, clearcoat: 1, clearcoatRoughness: .2 },
    steel: { color: 0xc2c2ca, metalness: 1, roughness: .44, clearcoat: .3, clearcoatRoughness: .4 }
  };
  const skin = new T.MeshPhysicalMaterial(FIN.chrome);

  /* --- the logo --- */
  const P = (x, y) => new T.Vector3((x - 97) / 55, -(y - 108) / 55, 0);
  const pA = P(38, 52), pB = P(156, 52), pC = P(78, 164), R = 24 / 55, TH = 6.5 / 55, BIG = 30 / 55;
  const tube = (a, b, r, m) => { const g = new T.CylinderGeometry(r, r, a.distanceTo(b), 32), o = new T.Mesh(g, m); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return o; };
  const logo = new T.Group(); world.add(logo);
  const ring = new T.Mesh(new T.TorusGeometry(R, TH, 32, 96), skin); ring.position.copy(pA); logo.add(ring);
  const sB = new T.Mesh(new T.SphereGeometry(BIG, 64, 48), skin); sB.position.copy(pB); logo.add(sB);
  const sC = new T.Mesh(new T.SphereGeometry(BIG, 64, 48), skin); sC.position.copy(pC); logo.add(sC);
  logo.add(tube(pA.clone().add(new T.Vector3(R, 0, 0)), pB, TH, skin), tube(pB, pC, TH, skin));
  // the eye: a light core inside the hollow start node
  const core = new T.Mesh(new T.SphereGeometry(.15, 32, 24), new T.MeshBasicMaterial({ color: 0xffffff })); core.position.copy(pA); logo.add(core);
  const coreGlow = glow(1.1, .7); coreGlow.position.copy(pA); logo.add(coreGlow);
  const gB = glow(2.2, 0), gC = glow(2.2, 0); gB.position.copy(pB).setZ(-.4); gC.position.copy(pC).setZ(-.4); logo.add(gB, gC);
  // level ring behind the logo: fills as the bot learns
  const lvBack = new T.Mesh(new T.TorusGeometry(2.05, .012, 8, 200), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .1 })); lvBack.position.z = -.8; world.add(lvBack);
  let lvArc = null, lvShown = 0, lvTarget = 0;
  const lvMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 });
  const setArc = k => { if (lvArc) { lvArc.geometry.dispose(); world.remove(lvArc); lvArc = null; } if (k <= .002) return; lvArc = new T.Mesh(new T.TorusGeometry(2.05, .022, 8, 200, Math.PI * 2 * k), lvMat); lvArc.rotation.z = Math.PI / 2; lvArc.scale.x = -1; lvArc.position.z = -.8; world.add(lvArc); };
  const halo = glow(7, .1); halo.position.z = -1.4; world.add(halo);

  /* --- skill nodes --- */
  const glyphTex = g => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = '900 64px "Font Awesome 6 Free"'; x.fillText(g, 64, 68); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const W = .66, H = .66, D = .26, CR = .14;
  const rr = new T.Shape(); rr.moveTo(-W / 2 + CR, -H / 2); rr.lineTo(W / 2 - CR, -H / 2); rr.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + CR); rr.lineTo(W / 2, H / 2 - CR); rr.quadraticCurveTo(W / 2, H / 2, W / 2 - CR, H / 2); rr.lineTo(-W / 2 + CR, H / 2); rr.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - CR); rr.lineTo(-W / 2, -H / 2 + CR); rr.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + CR, -H / 2);
  const rrPts = rr.getPoints(10).map(p => new T.Vector3(p.x, p.y, 0)); rrPts.push(rrPts[0].clone());
  const boxGeo = new RoundedBoxGeometry(W, H, D, 4, CR - .02);
  const dashMat = new T.LineDashedMaterial({ color: 0xffffff, dashSize: .06, gapSize: .05, transparent: true, opacity: .45 });
  const ghostMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .05, depthWrite: false });
  const nodes = SKILLS.map((s, i) => {
    const g = new T.Group(); world.add(g);
    const solid = new T.Mesh(boxGeo, skin); solid.visible = false; g.add(solid);
    const ghost = new T.Mesh(boxGeo, ghostMat); g.add(ghost);
    const outline = new T.Group();
    [D / 2, -D / 2].forEach(z => { const l = new T.Line(new T.BufferGeometry().setFromPoints(rrPts), dashMat); l.position.z = z; l.computeLineDistances(); outline.add(l); });
    g.add(outline);
    const iconMat = new T.MeshBasicMaterial({ map: glyphTex(s.g), transparent: true, opacity: .6, depthWrite: false });
    const icon = new T.Mesh(new T.PlaneGeometry(.36, .36), iconMat); icon.position.z = D / 2 + .004; g.add(icon);
    const port = new T.Mesh(new T.SphereGeometry(.045, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff })); g.add(port);
    const ng = glow(1.5, 0); ng.position.z = -.2; g.add(ng);
    return { g, solid, ghost, outline, icon, iconMat, port, ng, done: false, pop: 0, link: null, dash: null, grow: 1, pulses: [], home: new T.Vector3(), i };
  });
  const ANG = [150, 195, 240, 300, 345, 30].map(d => d * Math.PI / 180);
  const anchors = [pA, pB, pC];
  const linkMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 });
  const pulseMat = new T.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  let rx = 3.2, ry = 2.2;
  function layout(aspect) {
    if (aspect < 1) { rx = 2.5; ry = 2.85; } else { rx = 3.25; ry = 2.2; }
    nodes.forEach((n, i) => {
      n.home.set(Math.cos(ANG[i]) * rx, Math.sin(ANG[i]) * ry, (i % 2 ? .25 : -.15)); n.g.position.copy(n.home);
      const anchor = anchors.reduce((b, a) => a.distanceTo(n.home) < b.distanceTo(n.home) ? a : b, anchors[0]);
      const toward = anchor.clone().sub(n.home).normalize();
      const start = n.home.clone().add(toward.clone().multiplyScalar(.42)), end = anchor.clone().add(toward.clone().multiplyScalar(-(anchor === pA ? R + .05 : BIG + .02)));
      const mid = start.clone().lerp(end, .5).add(new T.Vector3(0, 0, .7));
      n.curve = new T.QuadraticBezierCurve3(start, mid, end);
      n.port.position.copy(toward.clone().multiplyScalar(.36));
      if (n.link) { n.link.geometry.dispose(); world.remove(n.link); }
      if (n.dash) { n.dash.geometry.dispose(); world.remove(n.dash); }
      n.link = new T.Mesh(new T.TubeGeometry(n.curve, 48, .02, 8, false), linkMat); n.link.visible = n.done; world.add(n.link);
      n.dash = new T.Line(new T.BufferGeometry().setFromPoints(n.curve.getPoints(48)), dashMat); n.dash.computeLineDistances(); n.dash.visible = !n.done; world.add(n.dash);
      n.total = n.link.geometry.index.count; setGrow(n, n.grow);
    });
  }
  const setGrow = (n, k) => { n.grow = k; n.link.geometry.setDrawRange(0, Math.floor(n.total * k / 6) * 6); };

  /* --- canvas grid (workflow-editor dots) and dust --- */
  {
    const pts = [], cols = [];
    for (let x = -14; x <= 14; x++) for (let y = -9; y <= 9; y++) { pts.push(x * .55, y * .55, -3.2); const f = Math.max(0, 1 - Math.hypot(x / 14, y / 9)); cols.push(f, f, f); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pts, 3)); g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    sc.add(new T.Points(g, new T.PointsMaterial({ size: .035, vertexColors: true, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false })));
  }
  const N = mobile ? 120 : 220, dpos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { dpos[i * 3] = (Math.random() - .5) * 13; dpos[i * 3 + 1] = (Math.random() - .5) * 9; dpos[i * 3 + 2] = (Math.random() - .5) * 5 - 1; }
  const dustG = new T.BufferGeometry(); dustG.setAttribute("position", new T.BufferAttribute(dpos, 3));
  const dust = new T.Points(dustG, new T.PointsMaterial({ color: 0xffffff, size: .025, transparent: true, opacity: .45, depthWrite: false })); world.add(dust);
  // burst when a node is learned
  const B = 70, bpos = new Float32Array(B * 3), bvel = [];
  const burstG = new T.BufferGeometry(); burstG.setAttribute("position", new T.BufferAttribute(bpos, 3));
  const burst = new T.Points(burstG, new T.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); world.add(burst);
  // thinking pulses along the 7
  const path7 = new T.CatmullRomCurve3([pA.clone().add(new T.Vector3(R, 0, 0)), pB, pC], false, "catmullrom", 0);
  const thinkers = [0, 1, 2].map(() => { const s = new T.Sprite(pulseMat.clone()); s.scale.setScalar(.38); s.material.opacity = 0; logo.add(s); return s; });

  const st = { mode: "idle", mx: 0, my: 0, speakUntil: 0, blinkAt: 2, sleep: false, burstT: -1, spinT: -1, focus: 0, finish: "chrome", visible: true };
  addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); st.mx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.6))); st.my = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * .45)) / (r.height / 1.6))); }, { passive: true });
  new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }).observe(canvas);

  const tanH = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
  let lastAspect = 0;
  const resize = () => {
    const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false);
    const aspect = r.width / Math.max(1, r.height); cam.aspect = aspect;
    if ((aspect < 1) !== (lastAspect < 1) || !lastAspect) layout(aspect); lastAspect = aspect;
    const needH = ry + 1.45, needW = rx + .8;
    cam.position.z = Math.max(needH / tanH, needW / (tanH * aspect)); cam.position.y = -.38; cam.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas.parentElement); resize();

  const tmp = new T.Vector3();
  const toScreen = v => { tmp.copy(v).project(cam); const r = canvas.getBoundingClientRect(); return { x: (tmp.x + 1) / 2 * r.width, y: (1 - tmp.y) / 2 * r.height, X: r.left + (tmp.x + 1) / 2 * r.width, Y: r.top + (1 - tmp.y) / 2 * r.height }; };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const clock = new T.Clock();
  const listeners = [];
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    if (!st.visible) return;
    const sp = st.sleep ? .3 : 1, talking = performance.now() < st.speakUntil, thinking = st.mode === "thinking";
    // whole graph: pointer parallax and a lean toward the current lesson
    const fn = nodes[st.focus] ? nodes[st.focus].home : null;
    const ty = (fn ? -fn.x / rx * .16 : 0) + st.mx * .22, tx = (fn ? fn.y / ry * .08 : 0) + st.my * .12;
    world.rotation.y += (ty - world.rotation.y) * .05; world.rotation.x += (tx - world.rotation.x) * .05;
    // logo float, spin flourish
    logo.position.y = Math.sin(t * 1.2 * sp) * .07;
    if (st.spinT >= 0) { st.spinT += dt; const k = Math.min(1, st.spinT / 1.3); logo.rotation.y = ease(k) * Math.PI * 2; if (k >= 1) { st.spinT = -1; logo.rotation.y = 0; } }
    else logo.rotation.z = Math.sin(t * .6) * .03;
    // the eye looks at you and blinks
    let ey = 1;
    if (st.sleep) ey = .15; else if (t > st.blinkAt) { const k = (t - st.blinkAt) / .16; ey = k < 1 ? Math.abs(1 - 2 * k) * .9 + .1 : 1; if (k >= 1) st.blinkAt = t + 2.4 + Math.random() * 3; }
    core.position.x = pA.x + st.mx * .1 * (1 - .6 * +thinking); core.position.y = pA.y - st.my * .08 + (thinking ? .07 : 0); core.position.z = .06;
    const cs = talking ? 1 + Math.abs(Math.sin(t * 16)) * .35 : thinking ? 1 + Math.sin(t * 9) * .12 : 1;
    core.scale.set(cs, cs * ey, cs); coreGlow.position.x = core.position.x; coreGlow.position.y = core.position.y;
    coreGlow.material.opacity = st.sleep ? .12 : (talking ? .95 : .6 + Math.sin(t * 2) * .1);
    const gk = talking ? .25 + Math.abs(Math.sin(t * 12)) * .25 : thinking ? .2 : 0;
    gB.material.opacity += (gk - gB.material.opacity) * .2; gC.material.opacity += (gk * .8 - gC.material.opacity) * .2;
    thinkers.forEach((s, i) => { const on = thinking; s.material.opacity += ((on ? .95 : 0) - s.material.opacity) * .15; if (s.material.opacity > .01) s.position.copy(path7.getPointAt(((t * .9) + i / 3) % 1)).setZ(.12); });
    // nodes
    nodes.forEach((n, i) => {
      const f = i === st.focus;
      n.g.position.y = n.home.y + Math.sin(t * 1.1 + i * 1.3) * .045;
      n.g.position.z = n.home.z + (f ? .35 : 0) * 1;
      n.pop = Math.max(0, n.pop - dt * 1.6);
      const s = (f ? 1.12 : 1) + Math.sin(n.pop * Math.PI * 3) * n.pop * .5;
      n.g.scale.setScalar(n.g.scale.x + (s - n.g.scale.x) * .2);
      n.g.rotation.y = Math.sin(t * .7 + i) * .12 - world.rotation.y * .3; n.g.rotation.x = Math.sin(t * .5 + i * 2) * .06;
      n.ng.material.opacity += (((n.done ? .16 : 0) + (f ? .1 : 0) + n.pop * .6) - n.ng.material.opacity) * .1;
      n.port.material.opacity = 1; n.port.visible = n.done;
      if (n.grow < 1) setGrow(n, Math.min(1, n.grow + dt / .9));
      // data flowing from the skill into the bot
      if (n.done && n.grow >= 1 && !RM) {
        if (!n.next || t > n.next) { n.next = t + (thinking ? .25 : 2.4 + Math.random() * 3); const p = new T.Sprite(pulseMat.clone()); p.scale.setScalar(.22); world.add(p); n.pulses.push({ p, k: 0 }); }
        n.pulses = n.pulses.filter(o => { o.k += dt * (thinking ? 1.6 : .7); if (o.k >= 1) { world.remove(o.p); o.p.material.dispose(); return false; } o.p.position.copy(n.curve.getPointAt(o.k)); o.p.material.opacity = Math.sin(o.k * Math.PI); return true; });
      }
    });
    dashMat.dashSize = .06; dust.rotation.y += dt * .02;
    // level ring fills smoothly
    if (Math.abs(lvShown - lvTarget) > .002) { lvShown += (lvTarget - lvShown) * Math.min(1, dt * 3); setArc(lvShown); }
    lvBack.rotation.z = t * .05; halo.material.opacity = .06 + lvShown * .12 + (talking ? .04 : 0);
    // burst
    if (st.burstT >= 0) {
      st.burstT += dt; const k = Math.min(1, st.burstT / 1), e = 1 - Math.pow(1 - k, 3);
      for (let i = 0; i < B; i++) { const v = bvel[i]; bpos[i * 3] = v.o.x + v.x * e; bpos[i * 3 + 1] = v.o.y + v.y * e - k * k * .3; bpos[i * 3 + 2] = v.o.z + v.z * e; }
      burstG.attributes.position.needsUpdate = true; burst.material.opacity = 1 - k; if (k >= 1) st.burstT = -1;
    }
    renderer.render(sc, cam);
    listeners.forEach(fn => fn());
  })();

  function applyDone(n, on) {
    n.done = on; n.solid.visible = on; n.ghost.visible = !on; n.outline.visible = !on; n.dash.visible = !on; n.link.visible = on;
    n.iconMat.color.set(on && st.finish !== "onyx" ? 0x0b0b14 : 0xffffff); n.iconMat.opacity = on ? 1 : .6;
  }
  return {
    setFinish(f) { st.finish = FIN[f] ? f : "chrome"; skin.setValues(FIN[st.finish]); skin.needsUpdate = true; nodes.forEach(n => applyDone(n, n.done)); },
    setDone(map, pct, animate) {
      SKILLS.forEach((s, i) => { const n = nodes[i], on = !!map[s.id]; if (on === n.done) return; applyDone(n, on); if (on && animate) { setGrow(n, 0); n.pop = 1; burstAt(n); } else setGrow(n, 1); });
      lvTarget = pct / 100; if (!animate) { lvShown = lvTarget; setArc(lvShown); }
    },
    flourish() { if (!RM) st.spinT = 0; },
    poke(i) { const n = nodes[i]; if (n) n.pop = .6; },
    mode(m) { st.mode = m; },
    speak(ms) { st.speakUntil = performance.now() + ms; },
    sleep(on) { st.sleep = !!on; },
    focus(i) { st.focus = i; },
    nodeScreen(i) { const n = nodes[i]; return n ? toScreen(n.g.getWorldPosition(new T.Vector3())) : toScreen(new T.Vector3(0, 0, 0)); },
    labelAt(i) { const n = nodes[i], v = n.g.getWorldPosition(new T.Vector3()); v.y -= .5 * n.g.scale.y; return toScreen(v); },
    sayAt() { return toScreen(logo.localToWorld(new T.Vector3(.2, 1.75, 0))); },
    eye() { return toScreen(core.getWorldPosition(new T.Vector3())); },
    onFrame(fn) { listeners.push(fn); }
  };
  function burstAt(n) {
    if (RM) return; const o = n.home.clone();
    for (let i = 0; i < B; i++) { const a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), r = .6 + Math.random() * 1.1; bvel[i] = { o, x: Math.sin(b) * Math.cos(a) * r, y: Math.cos(b) * r, z: Math.sin(b) * Math.sin(a) * r * .5 }; }
    st.burstT = 0;
  }
}

/* =========================================================
   page helpers
   ========================================================= */
function toast(msg, err) { const t = $("#toast"); t.textContent = msg; t.className = "st-toast show" + (err ? " err" : ""); clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = "st-toast"; }, 3200); }
function say(html, ms) { const b = $("#stSay"); if (!html) { b.classList.remove("show"); return; } b.innerHTML = html; b.classList.add("show"); clearTimeout(say.t); if (ms) say.t = setTimeout(() => b.classList.remove("show"), ms); }
function saveState(txt, dirty) { const s = $("#saveState"); s.textContent = txt; s.classList.toggle("dirty", !!dirty); }
function markDirty() { if (!S.dirty) { S.dirty = true; renderRail(); } saveState("Unsaved changes", true); }

function renderMeter(animate) {
  const d = doneMap(), pct = pctOf(d);
  $("#lvPct").textContent = pct + "%"; $("#lvRing").style.strokeDashoffset = 119.4 * (1 - pct / 100);
  const nm = S.saved.studio.identity.name.trim() || "your bot";
  $("#lvText").textContent = pct >= 100 ? nm + " is fully trained" : pct >= 50 ? nm + " is learning fast" : "Let’s teach " + nm;
  $("#topName").textContent = S.saved.studio.identity.name.trim() ? S.saved.studio.identity.name.trim() + " · " + (S.saved.name || "your business") : "Your AI chatbot";
  scene && scene.setDone(d, pct, animate);
  renderLabels();
  toParent({ type: "level", pct, done: d });
  const ch = (acct && acct.channels) || {}, on = CHANNELS.filter(c => ch[c.id] === "on").map(c => c.n), pill = $("#livePill");
  const paused = acct && acct.bot_on === false;
  pill.className = "st-live" + (paused ? " off" : on.length ? " on" : "");
  pill.querySelector("span").textContent = paused ? "Paused by the nx7 team" : on.length ? "Live on " + on.slice(0, 2).join(" + ") + (on.length > 2 ? " +" + (on.length - 2) : "") : "Not live yet";
}
function renderLabels() {
  const d = doneMap();
  $("#stLabels").innerHTML = scene ? SKILLS.map((s, i) => `<button type="button" class="st-node ${d[s.id] ? "done" : ""} ${i === S.lesson ? "on" : ""}" data-go="${i}" tabindex="-1"><i class="fa-solid fa-${s.ic}"></i><span>${s.t}</span></button>`).join("") : "";
  placeLabels();
}
function placeLabels() {
  if (!scene) return;
  $$("#stLabels .st-node").forEach((el, i) => { const p = scene.labelAt(i); el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,0)`; });
  const b = $("#stSay"); if (b.classList.contains("show")) {
    const p = scene.sayAt(), W = b.parentElement.clientWidth, w = b.offsetWidth, top = $(".st-top").offsetHeight + 6;
    b.style.left = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, p.x)) + "px"; b.style.top = Math.max(top + b.offsetHeight, p.y) + "px";
  }
}
function renderRail() {
  const d = doneMap();
  $("#rail").innerHTML = LESSONS.map((l, i) => `<button type="button" class="st-step ${i === S.lesson ? "on" : ""} ${d[l.id] ? "done" : ""} ${S.dirty && i === S.lesson ? "dirty" : ""}" data-go="${i}" aria-current="${i === S.lesson ? "step" : "false"}"><span class="n">${d[l.id] ? '<i class="fa-solid fa-check"></i>' : `<i class="fa-solid fa-${l.ic}"></i>`}</span>${l.t}</button>`).join("");
  const on = $("#rail .on"); on && on.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/* ---------- lesson views ---------- */
const head = (i, h, lead) => `<div class="st-kick">Lesson ${i + 1} of ${LESSONS.length}</div><h1>${h}</h1><p class="lead">${lead}</p>`;
const field = (k, label, o = {}) => {
  const v = get(S.bot, k) || "", ml = o.max || (o.area ? 2000 : 200);
  const input = o.area ? `<textarea class="st-in" data-k="${k}" rows="${o.rows || 3}" placeholder="${esc(o.ph || "")}" maxlength="${ml}">${esc(v)}</textarea>`
    : o.options ? `<select class="st-in" data-k="${k}"><option value="">Choose one</option>${o.options.map(x => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`
    : `<input class="st-in" data-k="${k}" value="${esc(v)}" placeholder="${esc(o.ph || "")}" maxlength="${ml}"${o.type ? ` type="${o.type}"` : ""}>`;
  return `<label class="st-f"><span>${label}${o.em ? ` <em>${o.em}</em>` : ""}</span>${input}${o.hint ? `<small class="st-hint">${o.hint}</small>` : ""}</label>`;
};
const tg = (k, title, sub) => `<div class="st-tg ${get(S.bot, k) ? "on" : ""}" data-tg="${k}" role="switch" aria-checked="${!!get(S.bot, k)}" tabindex="0"><div><b>${title}</b><small>${sub}</small></div><span class="sw"></span></div>`;
const teachBar = (next = true) => `<div class="st-acts"><button class="btn st-teach" type="button" data-teach>Teach ${esc(botName())} this</button><span class="sp"></span>${next ? '<button class="btn o sm" type="button" data-next>Next lesson <i class="fa-solid fa-arrow-right"></i></button>' : ""}</div>`;
const pairHtml = (kind, a, b) => kind === "faq"
  ? `<div class="st-pair" data-row="faq"><input class="st-in" data-faq="q" value="${esc(a)}" placeholder="Question, e.g. Do you work on Sundays?" maxlength="300" aria-label="Question"><textarea class="st-in" data-faq="a" rows="2" placeholder="Answer" maxlength="800" aria-label="Answer">${esc(b)}</textarea><button type="button" class="x" data-del="faq" aria-label="Remove this question"><i class="fa-solid fa-xmark"></i></button></div>`
  : `<div class="st-pair" data-row="ex"><input class="st-in" data-ex="c" value="${esc(a)}" placeholder="Customer says…" maxlength="300" aria-label="Customer says"><textarea class="st-in" data-ex="r" rows="2" placeholder="We reply…" maxlength="600" aria-label="We reply">${esc(b)}</textarea><button type="button" class="x" data-del="ex" aria-label="Remove this example"><i class="fa-solid fa-xmark"></i></button></div>`;

/* Website chat look: the business logo and colour shown on the widget customers see. */
const SWATCH = ["#0b0b14", "#6d4aff", "#2563eb", "#0f766e", "#16a34a", "#dc2626", "#ea580c", "#db2777"];
function brandHtml() {
  const id = S.bot.studio.identity, col = /^#[0-9a-f]{6}$/i.test(id.color || "") ? id.color : "#0b0b14";
  return `<div class="st-f"><span>Website chat look <em>what customers see on your site</em></span>
    <div class="st-brand">
      <div class="st-logo" id="logoBox">${id.logo ? `<img src="${esc(id.logo)}" alt="Your logo">` : `<b>${esc((botName() === "your bot" ? biz() : botName()).charAt(0).toUpperCase())}</b>`}</div>
      <div class="st-brand-acts">
        <label class="btn o sm st-up"><input type="file" accept="image/png,image/jpeg,image/webp" id="logoIn" hidden><i class="fa-solid fa-upload"></i>${id.logo ? "Change logo" : "Upload logo"}</label>
        ${id.logo ? `<button type="button" class="st-link" id="logoRm">Remove</button>` : ""}
      </div>
      <div class="st-sw" role="group" aria-label="Brand colour">${SWATCH.map(c => `<button type="button" class="st-swb${c === col ? " on" : ""}" data-color="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join("")}
        <label class="st-swb st-swc" title="Pick any colour"><input type="color" value="${col}" data-k="studio.identity.color" aria-label="Custom brand colour"><i class="fa-solid fa-eye-dropper"></i></label></div>
    </div><small class="st-hint">Square logo works best. No logo? We show your bot's first letter.</small></div>`;
}
function logoFile(f) {
  if (!f || !/^image\//.test(f.type)) return;
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const n = 160, c = document.createElement("canvas"); c.width = c.height = n;
    const x = c.getContext("2d"), s = Math.min(img.width, img.height);
    x.fillStyle = "#fff"; x.fillRect(0, 0, n, n);
    x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n);
    URL.revokeObjectURL(url);
    let d = c.toDataURL("image/webp", .85); if (!/^data:image\/webp/.test(d)) d = c.toDataURL("image/png");
    S.bot.studio.identity.logo = d; markDirty(); renderLesson();
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("That image couldn't be read. Try a PNG or JPG.", 1); };
  img.src = url;
}
document.addEventListener("change", e => { if (e.target.id === "logoIn") logoFile(e.target.files[0]); });
document.addEventListener("click", e => {
  const sw = e.target.closest("[data-color]"); if (sw) { S.bot.studio.identity.color = sw.dataset.color; markDirty(); $$(".st-swb").forEach(b => b.classList.toggle("on", b === sw)); return; }
  if (e.target.closest("#logoRm")) { S.bot.studio.identity.logo = ""; markDirty(); renderLesson(); }
});

const VOICE = {
  warmth: ["Warmth", ["", "Calm", "Professional", "Friendly", "Warm", "Bubbly"], "Calm", "Bubbly", 1, 5],
  formality: ["Formality", ["", "Super casual", "Casual", "Balanced", "Polite", "Formal"], "Casual", "Formal", 1, 5],
  length: ["Reply length", ["", "One line", "Short", "Medium", "Longer", "Detailed"], "Short", "Detailed", 1, 5],
  emoji: ["Emojis", ["None", "A little", "Some", "Lots"], "None", "Lots", 0, 3]
};
const EMO = ["", " 😊", " 😊✨", " 😊✨🙌"];
function firstOffer() {
  const lines = String(S.bot.services || "").split("\n").map(x => x.replace(/^[\s\-•*]+/, "").trim()).filter(Boolean);
  return lines.find(x => /[$₱€£]\s?\d|\d\s?(php|pesos?|usd|aud)/i.test(x)) || lines[0] || "";
}
function voicePreview() {
  const v = S.bot.studio.voice, po = v.po;
  const hi = v.formality >= 4 ? (po ? "Good day po!" : "Good day!") : v.warmth >= 5 ? (po ? "Hiii po!" : "Hiii!") : (po ? "Hi po!" : "Hi!");
  const off = firstOffer();
  let s = hi + " " + (off ? off.replace(/\.?$/, ".") : "Our most popular service starts at $45.");
  if (v.length >= 2) s += v.formality >= 4 ? " Would you like me to book a slot for you?" : " Want me to book you in?";
  if (v.length >= 4) s += S.bot.hours ? ` We're open ${S.bot.hours}, and I can check free times right now.` : " I can check our free times right now.";
  return s + EMO[v.emoji || 0];
}
const finBtn = ([k, t]) => `<button type="button" class="st-fin ${S.bot.studio.identity.finish === k ? "on" : ""}" data-finish="${k}" aria-pressed="${S.bot.studio.identity.finish === k}"><i class="f-${k}"></i>${t}</button>`;
const seg = (k, opts) => { const cur = (k === "_channel" ? S.channel : get(S.bot, k)) || opts[0][0];
  return `<div class="st-seg" data-seg="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${cur === v ? "on" : ""}" aria-pressed="${cur === v}">${t}</button>`).join("")}</div>`; };

const VIEWS = {
  identity: i => head(i, "Who am I?", `Give your bot a name and a first hello. This is how customers meet ${esc(biz())}, even at 2 AM.`) +
    `<div class="st-row2">${field("studio.identity.name", "Bot name", { ph: "e.g. Nova", max: 40 })}${field("name", "Business name", { ph: "CoolPro Aircon", max: 120 })}</div>` +
    field("studio.identity.greeting", "First hello", { area: 1, rows: 3, max: 400, ph: `Hi! 👋 I'm Nova from ${biz()}. How can I help you today?`, hint: "Your bot adapts this naturally for each customer." }) +
    brandHtml() +
    `<div class="st-f"><span>Finish</span><div class="st-finish">${FINISHES.map(finBtn).join("")}</div><small class="st-hint">The look of your nx7 bot in this studio.</small></div>` +
    `<div class="st-f"><span>Language</span>${seg("studio.identity.language", [["auto", "Match the customer"], ["english", "English"], ["taglish", "Taglish"], ["tagalog", "Tagalog"]])}</div>` + teachBar(),
  voice: i => head(i, "How do I talk?", "Slide until it sounds like your team. The preview updates as you go.") +
    Object.keys(VOICE).map(k => { const [lab, w, a, b, lo, hi] = VOICE[k], v = S.bot.studio.voice[k];
      return `<div class="st-slider"><div class="lab">${lab}<em data-word="${k}">${w[v]}</em></div><input type="range" min="${lo}" max="${hi}" step="1" value="${v}" data-k="studio.voice.${k}" data-num aria-label="${lab}"><div class="ends"><span>${a}</span><span>${b}</span></div></div>`; }).join("") +
    tg("studio.voice.po", "Say “po” and “opo”", "A polite Filipino touch for local customers") +
    `<div class="st-prev"><small>How I’d answer “how much?” (a rough preview)</small><div class="st-brow"><span class="st-b c">how much?</span></div><div class="st-brow r"><span class="st-b a" id="vPrev">${esc(voicePreview())}</span></div></div>` +
    field("studio.voice.notes", "Anything else about how we talk?", { area: 1, rows: 2, max: 600, em: "optional", ph: "e.g. Call customers ma’am or sir. Never use slang." }) + teachBar(),
  knowledge: i => head(i, "What do I know?", "Everything customers ask about. I only answer from this, so I never guess a price.") +
    `<div class="st-row2">${field("industry", "Industry", { options: INDUSTRIES })}${field("hours", "Opening hours", { ph: "Mon to Sat, 8 AM to 6 PM" })}</div>` +
    `<div class="st-row2">${field("location", "Location or service area", { ph: "Downtown and nearby cities" })}${field("web", "Website", { em: "optional", ph: "https://…", type: "url" })}</div>` +
    field("services", "Services and prices", { area: 1, rows: 5, max: 4000, ph: "Split-type cleaning: $45 per unit\nWindow-type cleaning: $30 per unit", hint: "One per line." }) +
    `<div class="st-f"><span>Questions customers ask <em>aim for 5 or more</em></span><div class="st-pairs" id="faqs">${(S.bot.faqs.length ? S.bot.faqs : [{ q: "", a: "" }]).map(f => pairHtml("faq", f.q, f.a)).join("")}</div><button class="st-add" type="button" data-add="faq"><i class="fa-solid fa-plus"></i>Add a question</button></div>` + teachBar(),
  examples: i => head(i, "Talk like us", "Show me how your team really replies. Copy a few from your inbox: this is what makes me sound like you.") +
    `<div class="st-chips">${["How much?", "Available today?", "Where are you located?", "Can I book for Saturday?", "Do you deliver?", "Thank you!"].map(c => `<button type="button" class="st-chip" data-quick="${esc(c)}"><i class="fa-solid fa-plus"></i> ${esc(c)}</button>`).join("")}</div>` +
    `<div class="st-pairs" id="pairs">${S.bot.studio.examples.map(e => pairHtml("ex", e.c, e.r)).join("") || '<p class="st-hint" id="pairsEmpty">No examples yet. Tap a question above to start.</p>'}</div>` +
    `<button class="st-add" type="button" data-add="ex"><i class="fa-solid fa-plus"></i>Add an example</button><small class="st-hint">Aim for 5 to 20. I learn your style, not just the words.</small>` + teachBar(),
  rules: i => head(i, "My rules", "What I’m allowed to do, and when to call a person.") +
    tg("studio.rules.booking", "Book appointments", "I offer free times and book customers in") +
    tg("studio.rules.leads", "Save leads", "I ask for their name and number and add them to your leads") +
    tg("studio.rules.followup", "Follow up once", "If they go quiet, one friendly nudge a few hours later") +
    field("studio.rules.handover_when", "Call a person when…", { area: 1, rows: 2, max: 800, ph: "Complaints, refunds, big orders, custom requests" }) +
    field("never", "Never talk about", { area: 1, rows: 2, max: 1200, ph: "Discounts not listed above, competitors, medical advice" }) +
    `<div class="st-row2">${field("studio.rules.handover_msg", "What I say when I hand over", { max: 300, ph: "Let me get a team member for you. They’ll reply here shortly!" })}${field("alert", "Alert this person", { max: 160, ph: "owner@business.com or mobile number" })}</div>` +
    `<small class="st-hint">If a customer sincerely asks whether I’m a bot, I always say I’m your virtual assistant and offer a person.</small>` + teachBar(),
  test: i => head(i, "Test me", "Chat like a customer. I use your latest edits, even unsaved ones.") +
    `<div class="st-ptools">${seg("_channel", CHANNELS.map(c => [c.id, c.n]))}<span class="sp" style="flex:1"></span><button class="btn o sm" type="button" data-reset><i class="fa-solid fa-rotate-left"></i>New chat</button></div>` +
    `<div class="st-phone ch-${S.channel}"><div class="st-ph-top"><span class="av">${LOGO}</span><div><b>${esc(biz())}</b><small>${esc(botName() === "your bot" ? "AI assistant" : botName())} · replies instantly</small></div>${(c => `<span class="chn ${c.c}"><i class="${c.ic}"></i></span>`)(CHANNELS.find(c => c.id === S.channel))}</div>
     <div class="st-msgs" id="msgs">${chatHtml()}</div><form class="st-ph-in" id="chatForm"><input id="chatIn" placeholder="Type like a customer…" autocomplete="off" maxlength="600" aria-label="Message"><button type="submit" aria-label="Send"><i class="fa-solid fa-paper-plane"></i></button></form></div>
     <div class="st-chips">${["Hi!", "How much?", "Are you open Sunday?", "Book me for Saturday 2 PM", "Are you a bot?", "Can I get a discount?"].map(c => `<button type="button" class="st-chip" data-try="${esc(c)}">${esc(c)}</button>`).join("")}</div>
     <small class="st-hint">This test is a quick preview built from your lessons. Once you go live, nx7’s AI writes fuller, natural replies from the same lessons.</small>`,
  live: i => {
    const ch = (acct && acct.channels) || {}, asked = reqs.some(r => r.kind === "golive" && r.status !== "done"), pct = pctOf(doneMap());
    return head(i, "Go live", pct >= 100 ? `${esc(botName())} is fully trained and ready for real customers.` : `${esc(botName())} is ${pct}% trained. You can go live now, or finish the lessons first for better replies.`) +
      `<div class="st-chs">${CHANNELS.map(c => { const on = ch[c.id] === "on", rq = reqs.some(r => r.kind === "channel" && r.payload && r.payload.channel === c.id);
        return `<div class="st-ch ${on ? "on" : ""}"><span class="ib ${c.c}"><i class="${c.ic}"></i></span><div><b>${c.n}</b><small>${on ? "Live" : rq ? "Requested" : "Not connected"}</small></div></div>`; }).join("")}</div>` +
      `<ol class="st-steps"><li>Connect at least one channel in ${GUEST ? "your dashboard" : '<a href="app.html#channels">Channels</a>'}.</li><li>Ask us to switch ${esc(botName())} on. We check your lessons and go live with you, usually within one working day.</li></ol>` +
      (GUEST ? `<div class="st-acts"><a class="btn" href="signup.html" target="_top"><i class="fa-solid fa-rocket"></i>Start free trial to go live</a><a class="btn o sm" href="pricing.html" target="_top">See plans</a></div>` :
      `<div class="st-acts"><button class="btn" type="button" data-golive ${asked ? "disabled" : ""}>${asked ? '<i class="fa-solid fa-check"></i>Go-live requested' : '<i class="fa-solid fa-rocket"></i>Ask nx7 to go live'}</button><a class="btn o sm" href="app.html#channels">Connect channels</a></div>`);
  }
};

const TIPS = {
  identity: () => S.bot.studio.identity.greeting.trim() ? esc(S.bot.studio.identity.greeting) : `Hi! I’m ${esc(botName() === "your bot" ? "your new bot" : botName())}. What should I call myself?`,
  voice: () => esc(voicePreview()),
  knowledge: () => "Teach me your prices and I’ll never guess. Promise.",
  examples: () => "Show me real replies from your inbox. I’ll pick up your style.",
  rules: () => "Tell me my limits. When in doubt, I’ll call a person.",
  test: () => "Go on, message me like a customer!",
  live: () => pctOf(doneMap()) >= 100 ? "I’m ready for real customers." : "Ready when you are."
};
function renderLesson(anim) {
  const l = LESSONS[S.lesson], card = $("#card");
  card.innerHTML = VIEWS[l.id](S.lesson);
  if (anim) { card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; }
  renderRail(); renderLabels(); say(TIPS[l.id]());
  if (scene) { scene.focus(S.lesson < 6 ? S.lesson : -1); scene.mode(l.id === "test" ? "listening" : "idle"); scene.speak(700); }
  if (l.id === "test") { const m = $("#msgs"); m.scrollTop = m.scrollHeight; }
  if (!GUEST) try { localStorage.setItem("nx7_studio_lesson", String(S.lesson)); } catch (e) {}
  toParent({ type: "lesson", i: S.lesson });
}
function go(i) {
  S.lesson = Math.max(0, Math.min(LESSONS.length - 1, i)); renderLesson(true);
  if (matchMedia("(max-width: 980px)").matches) $("#rail").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
}

/* ---------- editing ---------- */
function readRows(kind) {
  return $$(`[data-row="${kind}"]`).map(r => kind === "faq"
    ? { q: r.querySelector('[data-faq="q"]').value.trim(), a: r.querySelector('[data-faq="a"]').value.trim() }
    : { c: r.querySelector('[data-ex="c"]').value.trim(), r: r.querySelector('[data-ex="r"]').value.trim() }).filter(x => Object.values(x).some(Boolean));
}
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.k) {
    const v = t.dataset.num != null ? +t.value : t.value; set(S.bot, t.dataset.k, v); markDirty();
    if (t.dataset.k === "studio.identity.name") { $$("[data-teach]").forEach(b => { b.textContent = "Teach " + botName() + " this"; }); say(TIPS.identity()); }
    if (t.dataset.k === "studio.identity.greeting") { say(TIPS.identity()); scene && scene.speak(500); }
    if (t.dataset.k.startsWith("studio.voice.")) { const w = t.closest(".st-slider") && t.closest(".st-slider").querySelector("[data-word]"); if (w) w.textContent = VOICE[w.dataset.word][1][v]; const p = $("#vPrev"); if (p) p.textContent = voicePreview(); say(TIPS.voice()); scene && scene.speak(500); }
  }
  if (t.dataset.faq) { S.bot.faqs = readRows("faq"); markDirty(); }
  if (t.dataset.ex) { S.bot.studio.examples = readRows("ex"); markDirty(); }
  if (t.id === "chatIn" && scene) scene.mode(t.value ? "listening" : "idle");
});
document.addEventListener("change", e => { const t = e.target; if (t.tagName === "SELECT" && t.dataset.k) { set(S.bot, t.dataset.k, t.value); markDirty(); } });
document.addEventListener("click", e => {
  const t = e.target.closest("button,[data-tg]"); if (!t) return;
  if (t.dataset.go != null) return go(+t.dataset.go);
  if (t.dataset.next != null) return go(S.lesson + 1);
  if (t.dataset.finish) { S.bot.studio.identity.finish = t.dataset.finish; scene && scene.setFinish(t.dataset.finish); $$(".st-fin").forEach(b => { const on = b === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); markDirty(); scene && scene.flourish(); return; }
  if (t.dataset.v != null && t.parentElement.dataset.seg) {
    const k = t.parentElement.dataset.seg;
    if (k === "_channel") { S.channel = t.dataset.v; renderLesson(); return; }
    set(S.bot, k, t.dataset.v); markDirty(); t.parentElement.querySelectorAll("button").forEach(b => { const on = b === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return;
  }
  if (t.dataset.tg) { const v = !get(S.bot, t.dataset.tg); set(S.bot, t.dataset.tg, v); t.classList.toggle("on", v); t.setAttribute("aria-checked", v); markDirty(); if (t.dataset.tg === "studio.voice.po") { const p = $("#vPrev"); if (p) p.textContent = voicePreview(); say(TIPS.voice()); } return; }
  if (t.dataset.add) return addRow(t.dataset.add);
  if (t.dataset.quick) return addRow("ex", t.dataset.quick);
  if (t.dataset.del) { t.closest(".st-pair").remove(); if (t.dataset.del === "faq") S.bot.faqs = readRows("faq"); else S.bot.studio.examples = readRows("ex"); markDirty(); return; }
  if (t.dataset.teach != null) return teach(t);
  if (t.dataset.reset != null) { S.chat = []; renderLesson(); return; }
  if (t.dataset.try) { $("#chatIn").value = t.dataset.try; sendChat(); return; }
  if (t.dataset.golive != null) return goLive(t);
});
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-tg]")) { e.preventDefault(); e.target.click(); } });
document.addEventListener("submit", e => { if (e.target.id === "chatForm") { e.preventDefault(); sendChat(); } });
function addRow(kind, c) {
  const box = kind === "faq" ? $("#faqs") : $("#pairs"), empty = $("#pairsEmpty"); if (empty) empty.remove();
  if (box.querySelectorAll(".st-pair").length >= 40) return toast("That’s the most this lesson can hold.", 1);
  box.insertAdjacentHTML("beforeend", pairHtml(kind, c || "", ""));
  const row = box.lastElementChild; (row.querySelector(c ? "textarea" : "input")).focus();
  if (c) { S.bot.studio.examples = readRows("ex"); markDirty(); }
}

/* ---------- teach (save) ---------- */
const LEARNED = { identity: () => `${botName()} knows who they are`, voice: () => `${botName()} learned your voice`, knowledge: () => `${botName()} learned your business`, examples: () => `${botName()} learned how you talk`, rules: () => `${botName()} knows the rules` };
async function teach(btn) {
  if (S.saving) return;
  const id = LESSONS[S.lesson].id;
  if (id === "identity" && !S.bot.studio.identity.name.trim()) { toast("Give your bot a name first.", 1); const n = $('[data-k="studio.identity.name"]'); n && n.focus(); return; }
  if (id === "knowledge" && !S.bot.name.trim()) { toast("Add your business name in the Identity lesson first.", 1); return; }
  const d = clone(S.bot);
  if (id === "voice") { d.studio.voice.set = true; d.tone = d.studio.voice.warmth >= 5 ? "playful" : d.studio.voice.formality >= 4 ? "professional" : "friendly"; }
  if (id === "rules") d.studio.rules.set = true;
  d.meta = Object.assign({}, d.meta, { savedAt: new Date().toISOString() });
  const before = doneMap();
  S.saving = true; btn.disabled = true; btn.textContent = "Teaching…"; saveState("Saving…"); scene && scene.mode("thinking");
  let ok = false; try { ok = await db.saveBot(d); } catch (e) { ok = false; }
  S.saving = false; btn.disabled = false; btn.textContent = "Teach " + botName() + " this"; scene && scene.mode("idle");
  if (!ok) { toast("Couldn't save. Check your connection and try again.", 1); saveState("Not saved", true); return; }
  S.bot = normal(clone(d)); S.saved = normal(clone(d)); S.dirty = false; saveState("All changes saved");
  const after = doneMap(), fresh = SKILLS.findIndex(s => after[s.id] && !before[s.id]);
  sparks(btn, fresh >= 0 ? fresh : S.lesson);
  setTimeout(() => {
    renderMeter(true); renderRail();
    const msg = after[id] ? LEARNED[id]() : id === "knowledge" ? "Saved. Add 2 questions with answers to finish this lesson." : id === "examples" ? "Saved. Add at least 3 examples to finish this lesson." : id === "identity" ? "Saved. Add a first hello to finish this lesson." : "Saved";
    say(esc(msg), 3500); scene && scene.speak(1200); toast(msg);
    if (fresh >= 0) scene && scene.flourish(); else scene && scene.poke(S.lesson);
    if (pctOf(after) === 100 && pctOf(before) < 100) setTimeout(() => { say(`I’m fully trained! Ready when you are.`, 4000); scene && scene.flourish(); }, 1600);
  }, RM ? 0 : 700);
}
function sparks(from, i) {
  if (!scene || RM) return;
  const a = from.getBoundingClientRect(), to = scene.nodeScreen(i);
  for (let k = 0; k < 18; k++) {
    const s = document.createElement("i"); s.className = "st-spark"; document.body.appendChild(s);
    const x0 = a.left + Math.random() * a.width, y0 = a.top + Math.random() * a.height, mx = (x0 + to.X) / 2 + (Math.random() - .5) * 280, my = Math.min(y0, to.Y) - 40 - Math.random() * 160;
    s.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 }, { transform: `translate(${mx}px,${my}px) scale(1.5)`, opacity: 1, offset: .5 }, { transform: `translate(${to.X}px,${to.Y}px) scale(.3)`, opacity: 0 }],
      { duration: 650 + Math.random() * 250, delay: k * 18, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).onfinish = () => s.remove();
  }
}

/* ---------- test chat: a quick preview built from the lessons ---------- */
const STOP = new Set("the a an is are do does you your we our for to of in on at and or can i my me it this that what how when where with have has be will any there please po".split(" "));
const words = s => (String(s).toLowerCase().match(/[a-z0-9$₱]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
const overlap = (a, b) => { const B = new Set(words(b)); return words(a).filter(w => B.has(w)).length; };
function styled(text) {
  const v = S.bot.studio.voice;
  if (v.po) text = text.replace(/^(Hi|Hello|Yes|Sure|Thanks|Thank you|Of course|Good day)\b/, "$1 po");
  if (v.formality >= 4) text = text.replace(/^Hi\b/, "Good day").replace(/\bWant me to\b/g, "Would you like me to");
  if (v.warmth >= 5) text = text.replace(/^Hi\b/, "Hiii");
  if (v.length <= 1) text = text.split(/(?<=[.!?])\s|\n/)[0];
  return text + (/\p{Extended_Pictographic}$/u.test(text) ? "" : EMO[v.emoji || 0]);
}
function reply(q) {
  const d = S.bot, s = d.studio, t = q.toLowerCase(), name = s.identity.name.trim(), bn = d.name.trim() || "our business", did = [], r = s.rules;
  const price = () => { const lines = d.services.split("\n").map(x => x.trim()).filter(Boolean); const n = s.voice.length <= 2 ? 3 : 6; return lines.length ? `Here are our prices:\n${lines.slice(0, n).join("\n")}` : ""; };
  if (/\b(are you|r u|you a|is this)\b.*\b(bot|robot|ai|real|human|person)\b|\bbot ka\b|\btao ka\b/.test(t)) return { text: `I’m ${name || "the virtual assistant"}${name ? ", the virtual assistant" : ""} of ${bn}. If you’d like, a team member can reply too.`, did };
  if (r.handover_when && overlap(q, r.handover_when) > 0) return { text: r.handover_msg || "Let me get a team member for you. They’ll reply here shortly.", did: ["handover"] };
  if (/\b(human|person|staff|owner|manager|agent|call me)\b/.test(t)) return { text: r.handover_msg || "Of course. I’ve let the team know and someone will reply here shortly.", did: ["handover"] };
  if (d.never && overlap(q, d.never) > 0) return { text: "That’s something our team handles directly. I’ve passed your message on and they’ll reply soon.", did: ["handover"] };
  if (/(\+?\d[\d\s-]{8,}\d)/.test(q) && r.leads) return { text: `Thank you! I’ve saved your details and ${bn} will reach out soon.`, did: ["save_lead"] };
  let best = null, sc = 0;
  s.examples.forEach(e => { if (!e.c || !e.r) return; const o = overlap(q, e.c) + (e.c.toLowerCase().trim() === t.trim() ? 3 : 0); if (o > sc) { sc = o; best = e; } });
  if (best && sc >= 1) return { text: styled(best.r), did };
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|yo|kumusta|hii+)\b/.test(t)) return { text: styled(s.identity.greeting.trim() || `Hi! Thanks for messaging ${bn}${name ? ", I’m " + name : ""}. How can I help you today?`), did };
  let f = null; sc = 0;
  d.faqs.forEach(x => { if (!x.q || !x.a) return; const o = overlap(q, x.q); if (o > sc) { sc = o; f = x; } });
  if (f && sc >= 1) return { text: styled(f.a), did };
  if (/(book|appointment|schedule|reserve|slot|available|availability)/.test(t)) {
    if (!r.booking) return { text: styled(`Please send your preferred day and time and the team will confirm your booking.`), did: r.leads ? ["save_lead"] : [] };
    if (/\b\d{1,2}(:\d{2})?\s?(am|pm)\b|\b(mon|tue|wed|thu|fri|sat|sun)/.test(t) && /\d/.test(t)) return { text: styled(`You’re booked! We’ll see you then. Can I have your name and mobile number for the confirmation?`), did: ["book_appointment", ...(r.leads ? ["save_lead"] : [])] };
    return { text: styled(`I can book that for you! We have 10:00 AM, 1:00 PM or 3:30 PM free.${d.hours ? " We’re open " + d.hours + "." : ""} Which works?`), did: ["get_open_times"] };
  }
  if (/(price|cost|how much|magkano|rate|fee|hm\b)/.test(t)) { const p = price(); return { text: p ? styled(p + (r.booking ? "\n\nWant me to book you in?" : "")) : "Let me check our latest prices with the team and get back to you.", did: p ? [] : ["handover"] }; }
  if (/(hour|open|close|today|sunday|saturday|weekend|bukas)/.test(t)) return { text: d.hours ? styled(`We’re open ${d.hours}.`) : "Let me confirm our hours with the team.", did };
  if (/(where|location|address|area|near|saan|deliver)/.test(t)) return { text: d.location ? styled(`We serve ${d.location}.`) : "Let me confirm that with the team.", did };
  if (/(thank|salamat|thanks)/.test(t)) return { text: styled(`You’re welcome! Message us anytime.`), did };
  return { text: "Good question! I don’t have that answer yet, so I’ve passed it to the team and they’ll reply here soon.", did: ["handover"] };
}
const DID = { get_open_times: ["calendar", "Checked free times"], book_appointment: ["calendar-check", "Would book it (test)"], save_lead: ["address-book", "Would save the lead"], handover: ["user", "Would alert a person"] };
function chatHtml() {
  if (!S.chat.length) return `<div class="st-empty">Say hi like a customer would. Try “How much?” or “Are you a bot?”</div>`;
  return S.chat.map(m => m.role === "c" ? `<div class="row-c"><span class="st-b">${esc(m.text)}</span></div>`
    : `<div class="row-a"><span class="st-b">${esc(m.text)}</span></div>${m.did && m.did.length ? `<div class="st-did">${m.did.map(x => `<span><i class="fa-solid fa-${DID[x][0]}"></i>${DID[x][1]}</span>`).join("")}</div>` : ""}`).join("") + (S.busy ? '<div class="row-a"><span class="st-typing"><i></i><i></i><i></i></span></div>' : "");
}
async function sendChat() {
  const inp = $("#chatIn"), text = inp.value.trim(); if (!text || S.busy) return;
  inp.value = ""; S.chat.push({ role: "c", text }); S.busy = true; $("#msgs").innerHTML = chatHtml(); $("#msgs").scrollTop = 1e6;
  scene && scene.mode("thinking"); say('<span class="dots"><i></i><i></i><i></i></span>');
  await new Promise(r => setTimeout(r, 700 + Math.random() * 500));
  const r = reply(text); S.chat.push({ role: "a", text: r.text, did: r.did }); S.busy = false;
  const m = $("#msgs"); if (m) { m.innerHTML = chatHtml(); m.scrollTop = 1e6; }
  scene && (scene.mode("listening"), scene.speak(Math.min(4000, 400 + r.text.length * 30))); say(esc(r.text), 5000);
  if (!S.saved.meta.tested) {
    const d = clone(S.saved); d.meta = Object.assign({}, d.meta, { tested: true });
    if (await db.saveBot(d)) { S.saved.meta.tested = true; S.bot.meta.tested = true; renderMeter(true); renderRail(); scene && scene.flourish(); toast(`${botName() === "your bot" ? "Your bot" : botName()} passed its first test`); }
  }
  const i2 = $("#chatIn"); i2 && i2.focus({ preventScroll: true });
}
async function goLive(btn) {
  btn.disabled = true;
  if (await db.addReq("golive", { at: new Date().toISOString(), from: "studio" })) { toast(live ? "Go-live requested. We'll message you within one working day." : "Demo: go-live request saved in this browser."); scene && scene.flourish(); renderLesson(); }
  else { btn.disabled = false; toast("Couldn't send. Please try again.", 1); }
}

function lockScreen() {
  scene && scene.sleep(true); say("Zzz… your trial has ended.");
  const L = $("#lock"); L.hidden = false;
  L.innerHTML = `<div class="box"><div class="st-kick">Free trial ended</div><h1>Keep teaching your bot</h1><p>Your lessons are saved. Pick a plan to keep training and keep your bot answering customers.</p><div class="st-acts" style="border:0;padding:0"><a class="btn" href="app.html#billing">See plans</a><a class="btn o sm" href="app.html#overview">Back to dashboard</a></div></div>`;
}

/* ---------- theme ---------- */
$("#tog").addEventListener("click", () => {
  const cur = document.documentElement.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"), nx = cur === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nx); try { localStorage.setItem("nx7-theme", nx); } catch (e) {}
});

/* ---------- start ---------- */
(async function start() {
  $("#stMark").innerHTML = LOGO;
  user = GUEST ? { id: "guest", name: "Guest" } : await A.getUser().catch(() => null);
  if (!user) { try { sessionStorage.setItem("nx7_next", "studio.html"); } catch (e) {} location.replace("login.html"); return; }
  $("#demoBar").hidden = live && !GUEST;
  if (GUEST) {
    $("#demoBar").innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i><span><b>Try it free.</b> This preview saves in your browser only. <a href="signup.html" target="_top" style="color:inherit;font-weight:700">Start a free trial</a> to put your bot to work.</span>';
    const bk = $(".st-back"); bk.href = "signup.html"; bk.target = "_top"; bk.setAttribute("aria-label", "Start free trial"); bk.innerHTML = '<span>Start free trial</span><i class="fa-solid fa-arrow-right"></i>';
    document.body.classList.add("guest");
  }
  if (EMBED) {
    document.body.classList.add("embed");
    addEventListener("message", e => { if (e.origin === location.origin && e.data && e.data.nx7studio && e.data.type === "go") go(+e.data.i); });
  }
  const L3 = await load3D();
  if (L3) {
    try { await document.fonts.load('900 64px "Font Awesome 6 Free"'); } catch (e) {}
    scene = createScene($("#stCanvas"), L3);
  }
  if (!scene) $("#no3d").hidden = false;
  let raw;
  try { [acct, raw, reqs] = await Promise.all([db.account(), db.bot(), db.reqs()]); }
  catch (err) { $("#card").innerHTML = `<h1>Couldn’t load your bot</h1><p class="lead">${esc(err.message)}</p><button class="btn o sm" type="button" onclick="location.reload()">Try again</button>`; document.body.classList.remove("is-loading"); return; }
  S.bot = normal(raw); S.saved = normal(clone(raw));
  scene && scene.setFinish(S.bot.studio.identity.finish);
  document.body.classList.remove("is-loading");
  const q = new URLSearchParams(location.search).get("lesson"), saved = +(localStorage.getItem("nx7_studio_lesson") || 0);
  const firstOpen = SKILLS.findIndex(s => !doneMap()[s.id]);
  S.lesson = q ? Math.max(0, LESSONS.findIndex(l => l.id === q)) : (saved > 0 && saved < LESSONS.length ? saved : Math.max(0, firstOpen));
  renderMeter(false); renderLesson(true); saveState(S.saved.meta.savedAt ? "All changes saved" : "");
  scene && scene.onFrame(placeLabels);
  const expired = acct && acct.plan === "trial" && acct.trial_ends_at && new Date(acct.trial_ends_at) < new Date();
  if (expired) return lockScreen();
  if (!S.bot.studio.identity.name.trim()) setTimeout(() => { say(GUEST ? "Hi! I’m an nx7 bot. Give me a name and teach me something!" : "Hi! I’m your new nx7 bot. Let’s give me a name!", 5000); scene && scene.speak(1500); }, 700);
})();
addEventListener("beforeunload", e => { if (S.dirty) { e.preventDefault(); e.returnValue = ""; } });
