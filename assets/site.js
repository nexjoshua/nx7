/* nx7 site behaviour. Shared by every marketing page; each block runs only if its element exists. */
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer:fine)").matches;
const sleep = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 300) : ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const chatTo = text => { if (window.nx7) window.nx7.send(text); };

/* ---------- Links to the wider Ainex family (edit here) ---------- */
const LINKS = { ainexbot: "https://ainexbot.com", ainexdev: "https://ainexdev.com", ainexdigital: "" };

/* ---------- Plans (one source for every page) ---------- */
const PLANS = [
  { id: "starter", n: "Starter", m: 19, d: "For solo shops getting started with one page.", f: ["1 channel + website chat widget", "1,000 AI replies a month", "Shared inbox, 1 seat", "AI trained on your FAQs and prices", "Lead capture", "Human handoff"] },
  { id: "growth", n: "Growth", m: 39, d: "Everything most small businesses need.", f: ["All 4 channels", "Unlimited AI replies*", "3 team seats", "Appointment booking + reminders", "Automatic follow-ups", "Everything in Starter"], hl: true },
  { id: "pro", n: "Pro", m: 79, d: "For busy teams with lots of chats.", f: ["All 4 channels, priority", "Unlimited AI replies*, priority", "5 team seats", "Save leads to Ainexbot CRM", "Same-day priority support", "Everything in Growth"] }
];
window.NX7_PLANS = PLANS;

/* ---------- Industries (home playground + solutions page) ---------- */
const IND = [
  { id: "hvac", who: "aircon business", n: "Aircon and HVAC", biz: "CoolPro Aircon", hi: "Hi! Thanks for messaging CoolPro Aircon. How can I help?",
    qa: [["How much is a cleaning?", "Split-type cleaning is $45 per unit and window-type is $30. Want me to book a technician?"], ["Can you come this Saturday?", "Saturday has 10:00 AM and 2:00 PM open. Which works for you?"], ["My aircon is leaking water", "That's usually a clogged drain line. Turn the unit off for now. I can book a repair visit today or tomorrow."]],
    pains: ["Price questions all day", "Missed after-hours booking requests", "Repair emergencies at night"], does: ["Quotes cleaning and install prices", "Books technician visits", "Flags urgent repairs to your team"] },
  { id: "clinic", who: "dental clinic", n: "Dental clinic", biz: "BrightSmile Dental", hi: "Hello! Welcome to BrightSmile Dental. How can we help today?",
    qa: [["Do you accept walk-ins?", "We see patients by appointment so you never wait. I can book you a slot today. What time suits you?"], ["How much is teeth cleaning?", "Cleaning starts at $60 and includes a check-up. Would you like to book?"], ["I have a toothache", "Sorry to hear that. I'll flag this as urgent and our front desk will call you within 15 minutes."]],
    pains: ["Phone lines busy at peak hours", "No-shows without reminders", "Same questions about prices and HMO"], does: ["Books and confirms appointments", "Sends reminders to cut no-shows", "Routes urgent cases to staff"] },
  { id: "salon", who: "salon", n: "Salon and spa", biz: "Luxe Salon", hi: "Hi there! You've reached Luxe Salon. Looking to book?",
    qa: [["Do you have slots tomorrow?", "Yes! Tomorrow has 11:00 AM, 1:30 PM and 4:00 PM. Which one should I hold for you?"], ["How much is a haircut and color?", "Haircut is $25 and full color starts at $70. Want both in one visit?"], ["Can I reschedule?", "Of course. Tell me your name and new preferred time and I'll move it."]],
    pains: ["DMs pile up on Instagram", "Double bookings", "Lost reschedules"], does: ["Shows open slots and books", "Handles reschedules", "Answers price and service questions"] },
  { id: "food", who: "restaurant", n: "Restaurant", biz: "Harbor Kitchen", hi: "Welcome to Harbor Kitchen! Reservations or delivery?",
    qa: [["Table for 4 tonight?", "We have 7:00 PM and 8:30 PM tonight for 4. Shall I reserve one?"], ["Do you deliver?", "Yes, within 5 km. Delivery is free on orders over $30."], ["Is there a vegan option?", "Yes! Our menu has 6 vegan dishes, including the mushroom risotto."]],
    pains: ["Reservation calls during rush", "Menu questions", "Event inquiries lost in DMs"], does: ["Takes reservations", "Answers menu and delivery questions", "Captures event inquiries"] },
  { id: "realty", who: "real estate agency", n: "Real estate", biz: "Prime Homes", hi: "Hi! Thanks for contacting Prime Homes. Buying or renting?",
    qa: [["Is the 2-bedroom unit still available?", "Yes, it's available. Would you like to schedule a viewing this week?"], ["What's the monthly payment?", "The 2-bedroom starts at $1,200 a month. I can send you the full price sheet."], ["Can I view on Sunday?", "Sunday 10:00 AM and 3:00 PM are open. Which one works?"]],
    pains: ["Leads from ads go cold", "Same listing questions", "Viewings hard to schedule"], does: ["Qualifies buyers by budget", "Books viewings", "Sends hot leads to agents"] },
  { id: "va", who: "virtual assistant", head: "Your AI assistant, answering clients while you work", n: "Virtual assistants", biz: "Ana Reyes, VA", hi: "Hi! I'm Ana's AI assistant. Ask me about her VA services, rates or availability.",
    qa: [["What services do you offer?", "Ana handles inbox and calendar management, customer support, GoHighLevel funnels and social media. Want her portfolio or a quick call?"], ["What's your hourly rate?", "Ana's rates start at $8 an hour, with monthly packages for ongoing work. Shall I book a 15-minute intro call?"], ["Are you available for US hours?", "Yes, Ana works US Eastern hours from the Philippines. She can start next week. What day suits you for a call?"]],
    pains: ["Client inquiries arrive while you're asleep", "Same questions about rates and tools", "Leads from your portfolio go cold"], does: ["Answers clients 24/7 on your portfolio, website, funnel, FB page and WhatsApp", "Books discovery calls into your calendar", "Sends you hot leads with their details"] },
  { id: "shop", who: "online shop", n: "Online shop", biz: "Urban Threads", hi: "Hey! Welcome to Urban Threads. What are you looking for?",
    qa: [["Do you have this in medium?", "Yes, medium is in stock in black and white. Want me to reserve one?"], ["How long is shipping?", "Orders ship in 1 to 2 days and arrive in 3 to 5 days."], ["Where is my order?", "Send me your order number and I'll check the status for you right away."]],
    pains: ["Size and stock questions", "Order status messages", "Abandoned chats"], does: ["Answers size and stock", "Checks order status", "Follows up on unsure buyers"] }
];

/* ---------- Theme toggle (circle reveal) ---------- */
const rootEl = document.documentElement, tog = $("#tog");
const isDark = () => rootEl.getAttribute("data-theme") === "dark";
function setTheme(dark) { rootEl.setAttribute("data-theme", dark ? "dark" : "light"); try { localStorage.setItem("nx7-theme", dark ? "dark" : "light"); } catch (e) {} if (tog) tog.setAttribute("aria-pressed", dark); }
if (tog) {
  tog.setAttribute("aria-pressed", isDark());
  tog.addEventListener("click", e => {
    const next = !isDark();
    if (!document.startViewTransition || reduce) return setTheme(next);
    const x = e.clientX || innerWidth - 60, y = e.clientY || 40, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => setTheme(next));
    vt.ready.then(() => rootEl.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  });
}

/* ---------- Nav, footer, chat buttons, progress ---------- */
if (window.NX7_FOOTER) window.NX7_FOOTER();
const nav = $("#nav"), prog = $("#prog");
addEventListener("scroll", () => {
  if (nav) nav.classList.toggle("s", scrollY > 8);
  if (prog) { const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; }
}, { passive: true });
if ($("#burger")) $("#burger").addEventListener("click", () => nav.classList.toggle("m"));
$$(".links a").forEach(a => a.addEventListener("click", () => nav.classList.remove("m")));
document.addEventListener("click", e => {
  const b = e.target.closest("[data-chat]");
  if (!b) return;
  e.preventDefault(); chatTo(b.dataset.chat);
});

/* ---------- Reveal, word splits, stagger ---------- */
const rvObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); rvObs.unobserve(e.target); } }), { threshold: .12 });
function splitWords(el) {
  [...el.childNodes].forEach(n => {
    if (n.nodeType !== 3 || !n.textContent.trim()) return;
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w)); else { const sp = document.createElement("span"); sp.className = "w"; sp.textContent = w; frag.appendChild(sp); } });
    n.replaceWith(frag);
  });
  el.querySelectorAll(".w").forEach((w, i) => w.style.setProperty("--i", i));
}
function revealAll() {
  $$(".split, .head.words h2").forEach(el => { if (!el.dataset.split) { el.dataset.split = 1; splitWords(el); } });
  $$(".split").forEach(el => el.classList.add("words"));
  $$("[data-stagger]").forEach(g => [...g.children].forEach((c, i) => { if (!c.classList.contains("rv")) { c.classList.add("rv"); c.style.setProperty("--d", (i * .09) + "s"); } }));
  $$(".rv:not(.in)").forEach(el => rvObs.observe(el));
}
const wObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); wObs.unobserve(e.target); } }), { threshold: .3 });

/* ---------- Pointer effects ---------- */
if (fine && !reduce) {
  document.addEventListener("pointermove", e => {
    const sp = e.target.closest(".spot");
    if (sp) { const r = sp.getBoundingClientRect(); sp.style.setProperty("--mx", (e.clientX - r.left) + "px"); sp.style.setProperty("--my", (e.clientY - r.top) + "px"); }
    const tl = e.target.closest(".tilt.in");
    if (tl) { const r = tl.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; tl.style.transform = `perspective(1000px) rotateX(${-dy * 5}deg) rotateY(${dx * 6}deg) translateY(-4px)`; }
    const bt = e.target.closest(".btn");
    if (bt) { const r = bt.getBoundingClientRect(); bt.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .12}px,${(e.clientY - r.top - r.height / 2) * .22}px)`; }
  }, { passive: true });
  document.addEventListener("pointerout", e => {
    const tl = e.target.closest(".tilt"); if (tl && !tl.contains(e.relatedTarget)) tl.style.transform = "";
    const bt = e.target.closest(".btn"); if (bt && !bt.contains(e.relatedTarget)) bt.style.transform = "";
  });
  const hero = $(".hero"), fls = $$(".fl");
  if (hero && fls.length) hero.addEventListener("pointermove", e => { const dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5; fls.forEach((f, i) => { const k = [18, 28, 22, 34][i] || 20; f.style.setProperty("--px", (-dx * k) + "px"); f.style.setProperty("--py", (-dy * k) + "px"); }); }, { passive: true });
}

/* ---------- Chat helpers ---------- */
const CH = { Messenger: ["fa-brands fa-facebook-messenger", "ms"], Instagram: ["fa-brands fa-instagram", "ig"], WhatsApp: ["fa-brands fa-whatsapp", "wa"], "Website chat": ["fa-solid fa-globe", "wb"] };
const avaHtml = (ini, ch) => `${esc(ini)}<span class="ch ${CH[ch][1]}"><span class="${CH[ch][0]}"></span></span>`;
function mb(box, who, text, by) {
  const d = document.createElement("div");
  d.className = "mb " + (who === "c" ? "c" : who === "a" ? "a" : "sys");
  if (who === "a") d.innerHTML = `<span class="by">${esc(by || "nx7 AI")}</span>`;
  d.appendChild(document.createTextNode(text));
  box.appendChild(d);
  while (box.children.length > 7) box.firstChild.remove();
  return d;
}
async function typingBubble(box) {
  const d = document.createElement("div");
  d.className = "mb a"; d.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
  box.appendChild(d); box.scrollTop = box.scrollHeight; await sleep(1000); d.remove();
}

/* ---------- Home: live inbox ---------- */
if ($("#ibList")) {
  const convos = [
    { n: "Andrea Reyes", i: "AR", ch: "Messenger", msgs: [["c", "Hi! How much is aircon cleaning for 2 split-type units?"], ["a", "Hi Andrea! Split-type cleaning is $45 per unit, so $90 for two. Would you like to book?"], ["c", "Yes, this Saturday?"], ["a", "Saturday has 10:00 AM and 2:00 PM free. Which works for you?"], ["c", "2 PM please"], ["s", "Appointment booked · Sat 2:00 PM"]] },
    { n: "Mark Torres", i: "MT", ch: "Instagram", msgs: [["c", "Do you install inverter units for offices?"], ["a", "Yes! We install inverter split and ceiling-mounted units. How many units, and where's the office?"], ["c", "6 units, downtown"], ["s", "Lead qualified · High value"], ["a", "Perfect. I've passed this to our project lead for a site visit quote today."]] },
    { n: "Jessa Lim", i: "JL", ch: "WhatsApp", msgs: [["c", "Are you open on Sundays?"], ["a", "We're open Monday to Saturday, 8 AM to 6 PM. I can book you for Monday morning if that helps!"], ["c", "Monday 9 AM please"], ["s", "Appointment booked · Mon 9:00 AM"]] },
    { n: "Paolo Dizon", i: "PD", ch: "Website chat", msgs: [["c", "My aircon is leaking water, is that urgent?"], ["a", "A leak usually means a clogged drain line. Turn the unit off to avoid water damage. Want a technician visit?"], ["c", "Yes please, ASAP"], ["s", "Handed to human · Urgent"]] }
  ];
  const ibList = $("#ibList"), ibMsgs = $("#ibMsgs");
  ibList.innerHTML = convos.map((c, k) => `<div class="cv" data-k="${k}"><div class="ava">${avaHtml(c.i, c.ch)}</div><div style="min-width:0"><b>${esc(c.n)}</b><p>${esc(c.msgs[0][1])}</p></div></div>`).join("");
  (async function heroLoop() {
    let k = 0;
    for (;;) {
      const c = convos[k];
      ibList.querySelectorAll(".cv").forEach(el => el.classList.toggle("on", +el.dataset.k === k));
      $("#ibAva").innerHTML = avaHtml(c.i, c.ch); $("#ibName").textContent = c.n; $("#ibCh").textContent = "via " + c.ch;
      ibMsgs.innerHTML = "";
      for (const [w, t] of c.msgs) { if (w === "a") await typingBubble(ibMsgs); mb(ibMsgs, w, t); await sleep(w === "c" ? 1000 : 1300); }
      await sleep(1800); k = (k + 1) % convos.length;
    }
  })();
}

/* ---------- Industries marquee ---------- */
if ($("#belt")) {
  const L = ["Virtual assistants", "Aircon and HVAC", "Dental clinics", "Salons and spas", "Restaurants and cafés", "Real estate", "Online shops", "Roofing and home services", "Schools and tutors", "Car services", "Gyms and studios"];
  $("#belt").innerHTML = [...L, ...L].map(x => `<span><i></i>${x}</span>`).join("");
}

/* ---------- How it works page: step list follows the film ---------- */
if ($("#hwSteps")) {
  const items = $$("#hwSteps li"), T = items.map(li => +li.dataset.t), DUR = (window.NX7Motion && NX7Motion.DUR) || 26;
  let last = -1;
  document.addEventListener("nx7:film", e => {
    const t = e.detail, i = T.reduce((a, v, k) => t >= v - .01 ? k : a, 0);
    items.forEach((li, k) => {
      const end = k + 1 < T.length ? T[k + 1] : DUR, f = Math.max(0, Math.min(1, (t - T[k]) / (end - T[k])));
      li.style.setProperty("--f", f); li.classList.toggle("on", k === i); li.classList.toggle("past", k < i);
    });
    if (i !== last) { last = i; }
  });
  items.forEach(li => li.querySelector("button").addEventListener("click", () => {
    const track = $("#filmTrack"), top = track.getBoundingClientRect().top + scrollY, span = track.offsetHeight - innerHeight;
    scrollTo({ top: top + (+li.dataset.t + .15) / DUR * span, behavior: reduce ? "auto" : "smooth" });
  }));
}
if ($("#ways")) {
  const C = window.NX7_CONTACT || {};
  const W = [["email", "fa-regular fa-envelope", "Email", v => "mailto:" + v, v => v], ["messenger", "fa-brands fa-facebook-messenger", "Messenger", v => v], ["whatsapp", "fa-brands fa-whatsapp", "WhatsApp", v => v], ["viber", "fa-brands fa-viber", "Viber", v => v], ["linkedin", "fa-brands fa-linkedin-in", "LinkedIn", v => v], ["call", "fa-regular fa-calendar", "Book a call", v => v]];
  $("#ways").innerHTML = W.filter(w => C[w[0]]).map(w => `<a class="way" href="${esc(w[3](C[w[0]]))}"${w[0] === "email" ? "" : ' target="_blank" rel="noopener"'}><i class="${w[1]}"></i><span><b>${w[2]}</b>${w[4] ? `<small>${esc(w[4](C[w[0]]))}</small>` : ""}</span><em class="fa-solid fa-arrow-right"></em></a>`).join("");
}
if ($("#axbLogo")) $("#axbLogo").innerHTML = window.NX7_BADGE ? NX7_BADGE("ainexbot", "A") : "A";

/* ---------- Industries: scattered real conversations that gather into one agent ---------- */
if ($("#stk")) {
  const CHB = { ms: ["fa-brands fa-facebook-messenger", "Messenger"], ig: ["fa-brands fa-instagram", "Instagram"], wa: ["fa-brands fa-whatsapp", "WhatsApp"], wb: ["fa-solid fa-globe", "Website"] };
  const av = (ini, ch) => `<span class="ava">${ini}<span class="ch ${ch}"><span class="${CHB[ch][0]}"></span></span></span>`;
  const head = (ini, ch, name, ind, icon) => `<div class="kc-h">${av(ini, ch)}<div><b>${name}</b><small>${ind} · ${CHB[ch][1]}</small></div><i class="kc-ind fa-solid fa-${icon}"></i></div>`;
  // [html, desktop x%, y%, rot, mobile x%, y% (or null to hide on phones), kind]
  const K = [
    [`${head("AR", "ms", "Andrea", "Aircon service", "snowflake")}<div class="kc-b c">How much to clean 2 split-type units?</div><div class="kc-b a">$45 per unit, so $90 for both. Saturday 2 PM is open. Book it?</div><div class="kc-ok"><i class="fa-solid fa-calendar-check"></i>Booked · Sat 2:00 PM</div>`, 12, 30, -5, 24, 12, "b"],
    [`<div class="kc-img dent"><i class="fa-solid fa-tooth"></i><span>Smile Dental</span></div><div class="kc-row"><b>Teeth cleaning</b><em>Confirmed</em></div><div class="kc-meta"><i class="fa-regular fa-clock"></i>Mon 10:00 AM · Dr. Cruz</div><div class="kc-meta"><i class="fa-solid fa-bell"></i>Reminder sent automatically</div>`, 88, 30, 4, 76, 12, "b"],
    [`${head("JL", "ig", "Jessa", "Hair salon", "scissors")}<div class="kc-b c">Any slot for balayage this Saturday?</div><div class="kc-b a">Yes! 11 AM with Mia, about 3 hours. Want me to hold it?</div>`, 8, 62, 3, null, null, "b"],
    [`<div class="kc-img rest"><i class="fa-solid fa-utensils"></i><span>Casa Lola</span></div><div class="kc-row"><b>Table for 6 · tonight</b><em>Reserved</em></div><div class="kc-meta"><i class="fa-brands fa-whatsapp"></i>Asked at 11:48 PM, answered in 4 sec</div>`, 91, 60, -4, null, null, "b"],
    [`<div class="kc-row"><b><i class="fa-solid fa-house-chimney"></i> New lead · Real estate</b><em class="hot">Hot</em></div><div class="kc-kv"><span>Looking for</span><b>2-bedroom condo</b><span>Budget</span><b>$180k</b><span>Move in</span><b>Within 3 months</b></div><div class="kc-meta"><i class="fa-solid fa-database"></i>Saved to Ainexbot CRM</div>`, 20, 88, 4, 24, 89, "l"],
    [`<div class="kc-shop"><div class="kc-img shop sm"><i class="fa-solid fa-bag-shopping"></i></div><div><b>Order #1042</b><small>2 items · Online shop</small></div><em>$58</em></div><div class="kc-b c">Can I still change the size to M?</div><div class="kc-b a">Done! Size M, ships tomorrow.</div>`, 80, 88, -3, 76, 89, "a"],
    [`<div class="kc-row"><b>Average reply time</b><em>Sample</em></div><div class="kc-big">4 sec</div><svg class="kc-spark" viewBox="0 0 160 40" preserveAspectRatio="none"><path d="M0 34 L20 30 L40 32 L60 22 L80 24 L100 14 L120 16 L140 8 L160 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><small class="kc-sub">Day and night, every channel</small>`, 31, 17, -2, null, null, "a"],
    [`${head("RM", "wb", "Rudy", "Roofing", "hammer")}<div class="kc-b c">Storm damage on my roof, can someone check?</div><div class="kc-ok"><i class="fa-solid fa-user-check"></i>Free inspection booked · Team notified</div>`, 69, 15, 3, null, null, "b"]
  ];
  const stage = $("#stkStage"), core = $("#stkCore"), sec = $("#stk");
  $("#stkLogo").innerHTML = window.NX7_LOGO || "";
  stage.insertAdjacentHTML("afterbegin", K.map((k, i) => `<div class="kc" data-i="${i}"${k[4] == null ? ' data-desk' : ""}><div class="kc-in" style="--fd:${(i % 4) * .7}s">${k[0]}</div></div>`).join(""));
  const cards = $$(".kc", stage);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const nA = $("#stkA"), nB = $("#stkB"), nL = $("#stkL");
  let tgt = 0, cur = -1, on = false;
  const prog = () => { const r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight; return span > 0 ? cl(-r.top / span, 0, 1) : 1; };
  const draw = p => {
    const W = stage.clientWidth, H = stage.clientHeight, mob = W < 760;
    let a = 0, b = 0, l = 0;
    const coreH = core.offsetHeight;
    let n = 0;
    cards.forEach((c, i) => {
      const k = K[i];
      if (mob && k[4] == null) { c.style.opacity = 0; return; }
      const slot = n++;
      const x = ((mob ? k[4] : k[1]) / 100 - .5) * W, y = ((mob ? k[5] : k[2]) / 100 - .5) * H;
      const enter = ease(cl((p - i * .012) / .12, 0, 1));
      const g = ease(cl((p - .3 - i * .045) / .26, 0, 1));
      const base = mob ? .6 : 1, fs = mob ? .48 : .62, ch = c.offsetHeight * fs;
      // final spot: a neat deck peeking out above the core card
      const fx = (slot % 2 ? 1 : -1) * (8 + slot * 3), fy = -coreH / 2 + ch / 2 - (14 + (slot % 4) * 6) - (slot > 3 ? 6 : 0);
      const fr = (slot % 2 ? 1 : -1) * (2 + slot % 3);
      const s = (base + (fs - base) * g) * (.9 + .1 * enter);
      c.style.transform = `translate(-50%,-50%) translate(${x + (fx - x) * g}px,${y + (fy - y) * g + (1 - enter) * 40}px) rotate(${k[3] + (fr - k[3]) * g}deg) scale(${s})`;
      c.style.opacity = enter;
      c.style.zIndex = g > .05 ? 3 : 6;
      c.classList.toggle("in-deck", g > .98);
      if (g > .9) { a++; if (k[6] === "b") b++; if (k[6] === "l" || k[6] === "b") l++; }
    });
    const gp = cl((p - .25) / .6, 0, 1);
    core.style.transform = `translate(-50%,-50%) scale(${.92 + .08 * ease(cl(p / .2, 0, 1)) + .03 * Math.sin(gp * Math.PI)})`;
    core.classList.toggle("glow", gp > .05 && gp < 1);
    core.classList.toggle("done", p > .86);
    nA.textContent = a * 37 + (a ? 12 : 0); nB.textContent = b * 6; nL.textContent = l * 9;
  };
  const tick = () => { if (Math.abs(tgt - cur) > .0005) { cur = cur < 0 || reduce ? tgt : cur + (tgt - cur) * .14; draw(cur); } if (on) requestAnimationFrame(tick); };
  addEventListener("scroll", () => { tgt = prog(); }, { passive: true });
  addEventListener("resize", () => { tgt = prog(); draw(cur = tgt); });
  new IntersectionObserver(es => { const w = on; on = es[0].isIntersecting; if (on && !w) requestAnimationFrame(tick); }, { rootMargin: "100px" }).observe(sec);
  tgt = prog(); draw(cur = tgt);
}

/* ---------- Film: scroll scrubs the promo timeline ---------- */
if ($("#filmCv") && window.NX7Motion) {
  const cv = $("#filmCv"), track = $("#filmTrack"), stickyEl = $("#filmSticky"), bar = $("#filmBar"), shint = $("#shint");
  const motion = NX7Motion(cv), DUR = NX7Motion.DUR;
  const CHAPS = window.NX7_CHAPS || [["The problem", 0], ["Meet nx7", 7.9], ["Automation", 10.6], ["Results", 20.5]];
  const split = stickyEl.hasAttribute("data-split");
  $("#chaps").innerHTML = CHAPS.map(c => `<button type="button" data-t="${c[1]}">${c[0]}</button>`).join("");
  let fT = 0, fTarget = 0, fDirty = true, fActive = false;
  const sizeFilm = () => {
    const vw = innerWidth, vh = stickyEl.clientHeight || innerHeight, portrait = vw < 760 || vh > vw * 1.15;
    let w, h;
    if (split && portrait) { h = Math.min(vh * .56, (vw - 32) * 16 / 9); w = h * 9 / 16; }
    else if (split) { w = Math.min(1100, vw * .58, (vh - 150) * 16 / 9); h = w * 9 / 16; }
    else if (portrait) { h = Math.min(vh - 215, (vw - 32) * 16 / 9); w = h * 9 / 16; } else { w = Math.min(1240, vw - 48, (vh - 200) * 16 / 9); h = w * 9 / 16; }
    cv.style.width = w + "px"; cv.style.height = h + "px"; stickyEl.style.setProperty("--cw", w + "px");
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    fDirty = true;
  };
  const filmTarget = () => { const r = track.getBoundingClientRect(), span = track.offsetHeight - innerHeight; return Math.min(1, Math.max(0, -r.top / span)) * DUR; };
  const tick = () => {
    const diff = fTarget - fT;
    if (Math.abs(diff) > .002) { fT += reduce ? diff : diff * .16; fDirty = true; } else if (fT !== fTarget) { fT = fTarget; fDirty = true; }
    if (fDirty) {
      motion.draw(fT); fDirty = false;
      bar.style.transform = `scaleX(${fT / DUR})`; shint.style.opacity = fT > .4 ? 0 : 1;
      const ci = CHAPS.reduce((a, c, i) => fT >= c[1] - .01 ? i : a, 0);
      $$("#chaps button").forEach((b, i) => b.classList.toggle("on", i === ci));
      document.dispatchEvent(new CustomEvent("nx7:film", { detail: fT }));
    }
    if (fActive) requestAnimationFrame(tick);
  };
  addEventListener("scroll", () => { fTarget = filmTarget(); }, { passive: true });
  addEventListener("resize", () => { sizeFilm(); fTarget = filmTarget(); });
  new IntersectionObserver(es => { const was = fActive; fActive = es[0].isIntersecting; if (fActive && !was) requestAnimationFrame(tick); }, { rootMargin: "200px" }).observe(track);
  sizeFilm(); fTarget = filmTarget(); motion.draw(0);
  Promise.all(["800 40px Inter", "500 40px Inter", "400 20px 'Font Awesome 6 Brands'", "900 20px 'Font Awesome 6 Free'"].map(f => document.fonts.load(f).catch(() => {}))).then(() => { fDirty = true; motion.draw(fT); });
  $("#chaps").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const top = track.getBoundingClientRect().top + scrollY, span = track.offsetHeight - innerHeight;
    scrollTo({ top: top + (+b.dataset.t + .05) / DUR * span, behavior: reduce ? "auto" : "smooth" });
  });
}
if ($("#vd")) {
  const vd = $("#vd"), vdv = $("#vdv");
  $$("[data-video]").forEach(b => b.addEventListener("click", () => {
    vdv.src = innerHeight > innerWidth ? "nx7-promo-9x16.mp4" : "nx7-promo-16x9.mp4";
    if (vd.showModal) vd.showModal(); else vd.setAttribute("open", "");
    vdv.play().catch(() => {});
  }));
  const closeVd = () => { vdv.pause(); vd.close ? vd.close() : vd.removeAttribute("open"); };
  $("#vdx").addEventListener("click", closeVd);
  vd.addEventListener("click", e => { if (e.target === vd) closeVd(); });
  vd.addEventListener("close", () => vdv.pause());
}

/* ---------- Automation flow ---------- */
if ($("#flow")) {
  const BRAND = { msg: ["\uf39f", "url(#bms)", "Font Awesome 6 Brands", 400], ig: ["\uf16d", "url(#big)", "Font Awesome 6 Brands", 400], wa: ["\uf232", "#25d366", "Font Awesome 6 Brands", 400], web: ["\uf0ac", "#0b0b14", "Font Awesome 6 Free", 900] };
  const ICONS = { kb: '<path d="M5 4h10l4 4v12H5z"/>', filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>', cal: '<rect x="4" y="6" width="16" height="14" rx="2"/><rect x="7" y="3" width="2" height="5"/><rect x="15" y="3" width="2" height="5"/>', db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6c0 1.7-3.1 3-7 3S5 7.7 5 6z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/>' };
  const NODES = [
    { id: "msg", label: "Messenger", sub: "Trigger", side: "in" }, { id: "ig", label: "Instagram", sub: "Trigger", side: "in" }, { id: "wa", label: "WhatsApp", sub: "Trigger", side: "in" }, { id: "web", label: "Website", sub: "Trigger", side: "in" },
    { id: "ai", label: "nx7 AI Agent", sub: "Understands intent", side: "ai" },
    { id: "kb", label: "Knowledge base", sub: "Prices · FAQs", ic: "kb", side: "out" }, { id: "qual", label: "Qualify lead", sub: "Score & tag", ic: "filter", side: "out" }, { id: "book", label: "Book appointment", sub: "Calendar", ic: "cal", side: "out" }, { id: "crm", label: "Ainexbot CRM", sub: "Save contact", ic: "db", side: "out" }, { id: "human", label: "Human handoff", sub: "Notify team", ic: "user", side: "out" }
  ];
  const svg = $("#flow"); let layout = null;
  const computeLayout = wide => {
    const pos = {}, ins = NODES.filter(n => n.side === "in"), outs = NODES.filter(n => n.side === "out");
    if (wide) { ins.forEach((n, i) => pos[n.id] = { x: 90, y: 100 + i * 90, w: 140, h: 54 }); pos.ai = { x: 400, y: 235, w: 176, h: 80 }; outs.forEach((n, i) => pos[n.id] = { x: 718, y: 55 + i * 90, w: 170, h: 54 }); return { W: 820, H: 470, pos, wide }; }
    ins.forEach((n, i) => pos[n.id] = { x: 48 + i * 88, y: 44, w: 82, h: 52 }); pos.ai = { x: 180, y: 200, w: 196, h: 72 };
    outs.forEach((n, i) => pos[n.id] = { x: i === 4 ? 180 : (i % 2 ? 268 : 92), y: 340 + Math.floor(i / 2) * 82, w: 160, h: 52 });
    return { W: 360, H: 560, pos, wide };
  };
  const wirePath = (a, b, L) => {
    const p = L.pos, s = a === "ai" ? p.ai : p[a], t = a === "ai" ? p[b] : p.ai;
    if (L.wide) { const x1 = s.x + s.w / 2, y1 = s.y, x2 = t.x - t.w / 2, y2 = t.y, m = (x1 + x2) / 2; return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`; }
    const x1 = s.x, y1 = s.y + s.h / 2, x2 = t.x, y2 = t.y - t.h / 2, m = (y1 + y2) / 2; return `M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}`;
  };
  const AIICON = '<g transform="translate(-14,-14) scale(.152)"><line x1="62" y1="52" x2="156" y2="52" stroke="#0b0b14" stroke-width="14" stroke-linecap="round"/><line x1="156" y1="52" x2="78" y2="164" stroke="#0b0b14" stroke-width="14" stroke-linecap="round"/><circle cx="38" cy="52" r="24" fill="none" stroke="#0b0b14" stroke-width="14"/><circle cx="156" cy="52" r="30" fill="#0b0b14"/><circle cx="78" cy="164" r="30" fill="#0b0b14"/></g>';
  const DEFS = '<defs><linearGradient id="ng" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b0b14"/><stop offset=".55" stop-color="#34344a"/><stop offset="1" stop-color="#8a8a9c"/></linearGradient><linearGradient id="wg" x1="0" x2="1"><stop offset="0" stop-color="#0b0b14"/><stop offset="1" stop-color="#8a8a9c"/></linearGradient><linearGradient id="bms" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0099ff"/><stop offset=".6" stop-color="#a033ff"/><stop offset="1" stop-color="#ff5280"/></linearGradient><radialGradient id="big" cx=".3" cy="1.07" r="1.1"><stop offset="0" stop-color="#fdf497"/><stop offset=".45" stop-color="#fd5949"/><stop offset=".6" stop-color="#d6249f"/><stop offset=".9" stop-color="#285aeb"/></radialGradient></defs>';
  const renderFlow = () => {
    const wide = svg.clientWidth > 640;
    if (layout && layout.wide === wide) return;
    layout = computeLayout(wide); const L = layout, p = L.pos;
    svg.setAttribute("viewBox", `0 0 ${L.W} ${L.H}`);
    const wires = []; NODES.forEach(n => { if (n.side === "in") wires.push([n.id, "ai"]); if (n.side === "out") wires.push(["ai", n.id]); });
    const wireSvg = wires.map(([a, b]) => `<path class="wire" id="w-${a}-${b}" d="${wirePath(a, b, L)}"/>`).join("");
    const nodeSvg = NODES.map(n => {
      const q = p[n.id], x = q.x - q.w / 2, y = q.y - q.h / 2, compact = !L.wide && n.side === "in";
      if (n.side === "ai") return `<g class="nd ai" id="n-ai"><circle class="ring" cx="${q.x}" cy="${q.y}" r="${q.w / 2}" style="transform-origin:${q.x}px ${q.y}px"/><rect class="box" x="${x}" y="${y}" width="${q.w}" height="${q.h}" rx="20"/><rect x="${x + 14}" y="${q.y - 20}" width="40" height="40" rx="12" fill="#fff"/><g transform="translate(${x + 34},${q.y})">${AIICON}</g><text x="${x + 66}" y="${q.y - 3}">${n.label}</text><text class="sub" x="${x + 66}" y="${q.y + 15}">${n.sub}</text></g>`;
      const b = BRAND[n.id];
      const ic = `<g transform="translate(${compact ? q.x - 13 : x + 12},${compact ? y + 7 : q.y - 13})">` + (b ? `<rect width="26" height="26" rx="8" fill="${b[1]}"/><text x="13" y="18.5" text-anchor="middle" fill="#fff" style="font:${b[3]} 15px '${b[2]}'">${b[0]}</text>` : `<rect class="icb" width="26" height="26" rx="8"/><g class="ic" transform="translate(4,4) scale(.75)">${ICONS[n.ic]}</g>`) + `</g>`;
      const label = compact ? `<text x="${q.x}" y="${y + q.h - 8}" text-anchor="middle" style="font-size:11px">${n.label}</text>` : `<text x="${x + 48}" y="${q.y - 2}">${n.label}</text><text class="sub" x="${x + 48}" y="${q.y + 14}">${n.sub}</text>`;
      const ports = L.wide ? `<circle class="port" cx="${n.side === "in" ? x + q.w : x}" cy="${q.y}" r="4.5"/>` : `<circle class="port" cx="${q.x}" cy="${n.side === "in" ? y + q.h : y}" r="4"/>`;
      return `<g class="nd" id="n-${n.id}"><rect class="box" x="${x}" y="${y}" width="${q.w}" height="${q.h}" rx="14"/>${ic}${label}${ports}</g>`;
    }).join("");
    svg.innerHTML = `${DEFS}<g>${wireSvg}</g><g>${nodeSvg}</g><g id="pulses"></g>`;
  };
  new ResizeObserver(renderFlow).observe(svg); renderFlow();
  const lit = (id, on) => { const g = document.getElementById("n-" + id); if (!g) return; g.classList.toggle("on", on); if (on && id === "ai") { const r = g.querySelector(".ring"); r.classList.remove("go"); void r.getBBox(); r.classList.add("go"); } };
  const travel = async (a, b, token) => {
    const path = document.getElementById(`w-${a}-${b}`); if (!path || token.dead) return;
    path.classList.add("on");
    if (!reduce) {
      const len = path.getTotalLength(), dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("r", 6); dot.setAttribute("class", "pulse"); $("#pulses").appendChild(dot);
      const t0 = performance.now();
      await new Promise(res => { (function f(now) { if (token.dead) { dot.remove(); return res(); } const k = Math.min(1, (now - t0) / 700), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; const pt = path.getPointAtLength(e * len); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); k < 1 ? requestAnimationFrame(f) : (dot.remove(), res()); })(t0); });
    } else await sleep(200);
    lit(b, true);
  };
  const reset = () => { svg.querySelectorAll(".nd.on").forEach(n => n.classList.remove("on")); svg.querySelectorAll(".wire.on").forEach(w => w.classList.remove("on")); };
  const log = $("#log");
  const logLine = html => { const d = document.createElement("div"); d.innerHTML = html; log.appendChild(d); while (log.children.length > 6) log.firstChild.remove(); };
  const stamp = () => new Date().toTimeString().slice(0, 8);
  const SCEN = [
    { name: "Price question", who: "Andrea Reyes", ini: "AR", ch: "msg", chName: "Messenger", steps: [{ c: "Hi! How much is aircon cleaning?" }, { log: 'nx7 AI → intent: <span class="k">pricing</span>' }, { go: "kb", log: 'Knowledge base → matched <span class="k">"Aircon cleaning"</span>' }, { b: "Hi Andrea! Split-type cleaning is $45 per unit and window-type is $30. How many units?" }, { c: "2 split-type units" }, { go: "qual", log: 'Qualify lead → <span class="k">2 units</span> · score <span class="g">warm</span>' }, { b: "That's $90 for 2 units. Want me to book a schedule for you?" }, { go: "crm", log: 'Ainexbot CRM → contact saved · tag <span class="k">cleaning</span>' }] },
    { name: "Booking", who: "Mark Torres", ini: "MT", ch: "ig", chName: "Instagram", steps: [{ c: "Can I book a cleaning this Saturday?" }, { log: 'nx7 AI → intent: <span class="k">book_appointment</span>' }, { go: "book", log: 'Calendar → free slots: <span class="k">Sat 10:00, 14:00</span>' }, { b: "Sure! Saturday has 10:00 AM and 2:00 PM open. Which one works?" }, { c: "2 PM works" }, { go: "book", log: 'Calendar → <span class="g">booked</span> Sat 14:00 · reminder set' }, { b: "Done! You're booked for Saturday at 2:00 PM. I'll send a reminder the day before." }, { go: "crm", log: 'Ainexbot CRM → stage <span class="k">Booked</span> · source Instagram' }] },
    { name: "Big lead + handoff", who: "Jessa Lim", ini: "JL", ch: "wa", chName: "WhatsApp", steps: [{ c: "We need 6 inverter units installed in our new office" }, { log: 'nx7 AI → intent: <span class="k">installation_quote</span>' }, { go: "qual", log: 'Qualify lead → <span class="k">6 units · commercial</span> · score <span class="g">hot</span>' }, { b: "Great project! Where's the office, and when do you need it done?" }, { c: "Downtown, before the end of the month" }, { go: "crm", log: 'Ainexbot CRM → deal created · value <span class="k">high</span>' }, { go: "human", log: 'Human handoff → <span class="g">team notified</span> by email' }, { b: "Thanks Jessa! I've sent this to our project lead, who'll message you today with a site visit time." }] },
    { name: "Website FAQ", who: "Paolo Dizon", ini: "PD", ch: "web", chName: "Website chat", steps: [{ c: "Can I pay after the service?" }, { log: 'nx7 AI → intent: <span class="k">payment_methods</span>' }, { go: "kb", log: 'Knowledge base → matched <span class="k">"Payments"</span>' }, { b: "Yes! You can pay by card, bank transfer or cash once the job is done." }, { c: "Great, thanks!" }, { b: "You're welcome, Paolo! Message us anytime." }] }
  ];
  const tabs = $("#scTabs"), phMsgs = $("#phMsgs");
  tabs.innerHTML = SCEN.map((s, i) => `<button role="tab" id="sc-${i}" aria-selected="${i === 0}">${esc(s.name)}</button>`).join("");
  let token = { dead: false }, current = 0, started = false;
  const play = async (i, tk) => {
    const s = SCEN[i];
    tabs.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-selected", k === i));
    $("#phAva").innerHTML = avaHtml(s.ini, s.chName); $("#phName").textContent = s.who; $("#phCh").textContent = "via " + s.chName;
    phMsgs.innerHTML = ""; log.innerHTML = ""; reset();
    logLine(`<span style="opacity:.5">${stamp()}</span> ▶ Run started · workflow <span class="k">AI chat agent</span>`);
    for (const st of s.steps) {
      if (tk.dead) return;
      if (st.c) { reset(); lit(s.ch, true); mb(phMsgs, "c", st.c); logLine(`<span style="opacity:.5">${stamp()}</span> ${esc(s.chName)} → new message received`); await sleep(500); await travel(s.ch, "ai", tk); await sleep(500); }
      if (st.go) { lit("ai", true); await travel("ai", st.go, tk); }
      if (st.log) { logLine(`<span style="opacity:.5">${stamp()}</span> ${st.log}`); await sleep(800); }
      if (st.b) { await typingBubble(phMsgs); if (tk.dead) return; mb(phMsgs, "a", st.b); logLine(`<span style="opacity:.5">${stamp()}</span> nx7 AI → reply sent <span class="g">✓</span>`); await sleep(1500); }
    }
    logLine(`<span style="opacity:.5">${stamp()}</span> <span class="g">■ Run finished</span>`); await sleep(2600);
  };
  const loop = async from => { token.dead = true; const tk = token = { dead: false }; let i = from; while (!tk.dead) { await play(i, tk); i = (i + 1) % SCEN.length; current = i; } };
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; current = +b.id.split("-")[1]; loop(current); });
  tabs.addEventListener("keydown", e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const n = (current + (e.key === "ArrowRight" ? 1 : SCEN.length - 1)) % SCEN.length; document.getElementById("sc-" + n).focus(); current = n; loop(n); });
  new IntersectionObserver(es => { if (es[0].isIntersecting && !started) { started = true; loop(0); } }, { threshold: .2 }).observe($("#how"));
}

/* ---------- Bento: lead table and slots ---------- */
if ($("#leadTbl")) {
  const LEADS = [["Andrea Reyes", "Messenger", "2 units cleaning", "Warm"], ["Mark Torres", "Instagram", "Office install", "Hot"], ["Jessa Lim", "WhatsApp", "Repair visit", "Warm"], ["Paolo Dizon", "Website", "Leak check", "Hot"], ["Carla Santos", "Messenger", "Window-type unit", "Warm"]];
  const tbl = $("#leadTbl");
  (async function leadLoop() { let k = 0; for (;;) { const rows = tbl.querySelectorAll(".r:not(:first-child)"); if (rows.length >= 4) rows[rows.length - 1].remove(); tbl.querySelectorAll(".r.new").forEach(r => r.classList.remove("new")); const [n, ch, need, st] = LEADS[k % LEADS.length]; const r = document.createElement("div"); r.className = "r new"; r.innerHTML = `<b>${esc(n)}</b><span>${esc(ch)}</span><span>${esc(need)}</span><span class="pill${st === "Hot" ? "" : " w"}">${esc(st)}</span>`; tbl.children[0].after(r); k++; await sleep(2200); } })();
}
if ($("#slots")) { const slots = $$("#slots span"); (async function () { let k = 0; for (;;) { slots.forEach((s, i) => s.classList.toggle("pick", i === [4, 1, 3][k % 3])); k++; await sleep(1800); } })(); }

/* ---------- Intelligent AI: typed Q&A ---------- */
if ($("#ans")) {
  const QA = [["How much is a general cleaning for a split-type unit?", "It's $45 per unit, including a chemical wash of the filters and coils. We still have slots this Saturday. Want me to book one?", ["Price list", "Booking calendar"]], ["Do you service Daikin and Carrier units?", "Yes! We service all major brands, including Daikin, Carrier, Panasonic and LG, for both window-type and split-type units.", ["Services page", "FAQ"]], ["Can I pay after the service?", "Of course. You can pay by card, bank transfer or cash once the job is done.", ["FAQ", "Payment policy"]]];
  const ans = $("#ans"), askq = $("#askq");
  (async function () { let k = 0; for (;;) { const [q, a, src] = QA[k % QA.length]; ans.innerHTML = ""; const as = $("#asrc"); if (as) { as.classList.remove("on"); as.innerHTML = "<span>Answered from</span>" + src.map(x => `<em>${x}</em>`).join(""); } askq.textContent = ""; for (let i = 1; i <= q.length; i++) { askq.textContent = q.slice(0, i); await sleep(reduce ? 0 : 26); } await sleep(500); askq.textContent = "Ask me anything…"; const qs = document.createElement("span"); qs.className = "q"; qs.textContent = "Customer: " + q; ans.appendChild(qs); const out = document.createElement("span"); ans.appendChild(out); const cur = document.createElement("span"); cur.className = "cur"; ans.appendChild(cur); const words = a.split(" "); for (let i = 1; i <= words.length; i++) { out.textContent = words.slice(0, i).join(" "); await sleep(reduce ? 0 : 65); } cur.remove(); if (as) as.classList.add("on"); await sleep(3200); k++; } })();
}

/* ---------- Pricing cards + billing toggle ---------- */
if ($("#pg")) {
  const pg = $("#pg"), billing = $("#billing");
  const money = n => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
  const render = yearly => {
    pg.innerHTML = PLANS.map(x => {
      const per = yearly ? x.m * 10 / 12 : x.m;
      return `<div class="pc spot${x.hl ? " hl" : ""}"><div class="nm">${x.n}${x.hl ? "<em>Most popular</em>" : ""}</div><div class="pr">${money(per)}<small> / month</small></div><p class="bill">${yearly ? `Billed $${x.m * 10} yearly · 2 months free` : "Billed monthly · cancel anytime"}</p><p class="ds">${x.d}</p><ul>${x.f.map(f => `<li>${f}</li>`).join("")}</ul><a class="btn${x.hl ? "" : " o"}" href="signup.html?plan=${x.id}">Start 14-day free trial</a></div>`;
    }).join("");
    pg.querySelectorAll(".pc").forEach(c => c.classList.add("rv", "in"));
  };
  render(false);
  if (billing) billing.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    billing.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    render(b.dataset.b === "y");
  });
}

/* ---------- Plan finder ---------- */
if ($("#finder")) {
  const r = $("#fRange"), out = $("#fOut");
  const steps = [100, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000, 15000, 20000];
  const upd = () => {
    const n = steps[+r.value], plan = n <= 1000 ? PLANS[0] : n <= 10000 ? PLANS[1] : PLANS[2];
    const extra = 0, price = plan.m, hours = Math.round(n * 2 / 60);   // Growth and Pro: unlimited AI replies (fair use)
    $("#fN").textContent = n.toLocaleString("en-US");
    out.innerHTML = `<div><span>Your plan</span><b>${plan.n}</b></div><div><span>Price</span><b>$${price}<small>/mo</small></b></div><div><span>Hours of replies saved</span><b>${hours.toLocaleString("en-US")}<small> h/mo</small></b></div>`;
    $("#fNote").textContent = extra ? `Includes ${extra} extra pack${extra > 1 ? "s" : ""} of 2,000 AI replies ($10 each). Hours assume about 2 minutes per manual reply.` : "Hours saved assume about 2 minutes per manual reply.";
    r.style.setProperty("--v", (+r.value / (steps.length - 1) * 100) + "%");
  };
  r.max = steps.length - 1; r.addEventListener("input", upd); upd();
}

/* ---------- Ainex family tabs ---------- */
if ($("#ftabs")) {
  const FAM = [
    { id: "ainexbot", t: "Ainexbot", k: "The platform", h: "Run your whole business from one dashboard", p: "Ainexbot is the all-in-one system behind nx7: CRM, booking, automations and client portals, built for local and international businesses.", f: ["CRM and pipeline", "Self-serve booking pages", "Email and calendar automations", "Client portal and project tracking", "SMS and missed-call text back", "nx7 chatbot built in"], cta: "Visit Ainexbot", plans: [["Pro + AI", "$397/mo", "nx7 + CRM, booking, SMS, automations"], ["Premium", "$1,499/mo", "Everything, plus ads and creatives done for you"]] },
    { id: "ainexdev", t: "ainexdev", k: "My portfolio", h: "Joshua's personal portfolio", p: "ainexdev is my personal portfolio: case studies of the websites, funnels, automations, apps and AI systems I've built for clients.", f: ["Websites and landing pages", "3D and animated websites", "Lead-gen funnels", "AI agents and chatbots", "Automations and integrations", "Dashboards and apps"], cta: "Open my portfolio" },
    { id: "ainexdigital", t: "ainexdigital", k: "Hire a team", h: "Hire a full team for your growth", p: "Get a dedicated team for marketing and operations: ads, creatives, SEO and automation management, without hiring in-house.", f: ["Meta and Google ads", "Video and image creatives", "SEO and content", "GHL, Zapier, Make and n8n", "Social media management", "Flexible, negotiable rates"], cta: "Hire the team" }
  ];
  const G = '<defs><linearGradient id="fg" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#8a8a9c"/></linearGradient></defs>';
  const ART = {
    ainexbot: `<svg viewBox="0 0 400 300" width="100%" height="100%">${G}<rect x="30" y="30" width="340" height="240" rx="14" fill="#15151f" stroke="#2a2a3a"/><rect x="30" y="30" width="80" height="240" rx="14" fill="#1c1c28"/>` + [70, 100, 130, 160].map((y, i) => `<rect x="48" y="${y}" width="44" height="8" rx="4" fill="${i === 0 ? "url(#fg)" : "#3a3a4a"}"/>`).join("") + [0, 1, 2].map(i => `<rect x="${130 + i * 78}" y="50" width="68" height="54" rx="8" fill="#20202c"/><rect x="${140 + i * 78}" y="62" width="30" height="6" rx="3" fill="#555"/><rect x="${140 + i * 78}" y="78" width="44" height="12" rx="4" fill="#fff"/>`).join("") + '<polyline points="135,230 170,205 205,215 240,175 275,185 310,140 350,150" fill="none" stroke="url(#fg)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ainexdev: `<svg viewBox="0 0 400 300" width="100%" height="100%">${G}<rect x="40" y="40" width="250" height="170" rx="12" fill="#15151f" stroke="#2a2a3a"/><circle cx="58" cy="56" r="4" fill="#555"/><circle cx="72" cy="56" r="4" fill="#555"/><circle cx="86" cy="56" r="4" fill="#555"/>` + [0, 1, 2, 3, 4].map(i => `<rect x="${60 + (i % 2) * 20}" y="${80 + i * 24}" width="${[150, 110, 170, 90, 130][i]}" height="8" rx="4" fill="${i === 2 ? "url(#fg)" : "#3a3a4a"}"/>`).join("") + '<rect x="250" y="120" width="110" height="150" rx="16" fill="#fff"/><rect x="264" y="140" width="82" height="50" rx="8" fill="#0b0b14"/><rect x="264" y="200" width="60" height="7" rx="3" fill="#ccc"/><rect x="264" y="214" width="76" height="7" rx="3" fill="#ccc"/><rect x="264" y="236" width="82" height="20" rx="10" fill="#0b0b14"/></svg>',
    ainexdigital: `<svg viewBox="0 0 400 300" width="100%" height="100%">${G}` + [[120, 110], [200, 80], [280, 110], [150, 195], [250, 195]].map(([x, y]) => `<line x1="200" y1="150" x2="${x}" y2="${y}" stroke="#34344a" stroke-width="2"/>`).join("") + [[120, 110], [200, 80], [280, 110], [150, 195], [250, 195]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="#1c1c28" stroke="#3a3a4a"/><circle cx="${x}" cy="${y - 6}" r="8" fill="#fff"/><path d="M${x - 13},${y + 14} q13,-16 26,0" fill="#fff"/>`).join("") + '<circle cx="200" cy="150" r="18" fill="url(#fg)"/><text x="200" y="262" text-anchor="middle" fill="#9ea3b8" font-family="Inter" font-size="13">Ads · Creatives · SEO · Automation</text></svg>'
  };
  $("#ftabs").innerHTML = FAM.map(f => `<a role="tab" href="#${f.id}" id="t-${f.id}" aria-selected="false">${f.t}</a>`).join("");
  $("#fpanes").innerHTML = FAM.map(f => {
    const url = LINKS[f.id];
    const main = url ? `<a class="btn" href="${url}" target="_blank" rel="noopener">${f.cta}</a>` : `<a class="btn" href="#contact">${f.cta}</a>`;
    const plans = f.plans ? `<div class="fplans">${f.plans.map(p => `<div><b>${p[0]}</b><span>${p[1]}</span><small>${p[2]}</small></div>`).join("")}</div>` : "";
    return `<div class="fpane" role="tabpanel" id="p-${f.id}" hidden><div><span class="k gt">${f.k}</span><h3>${f.h}</h3><p>${f.p}</p><ul>${f.f.map(x => `<li>${x}</li>`).join("")}</ul>${plans}<div class="acts">${main}<a class="btn o" href="#contact">Talk to Joshua</a></div></div><div class="fart">${ART[f.id]}</div></div>`;
  }).join("");
  const showFam = (id, scroll) => {
    if (!FAM.some(f => f.id === id)) id = "ainexbot";
    FAM.forEach(f => { document.getElementById("p-" + f.id).hidden = f.id !== id; document.getElementById("t-" + f.id).setAttribute("aria-selected", f.id === id); });
    if (scroll) $("#ainex").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };
  const famHash = () => { const h = location.hash.slice(1); if (FAM.some(f => f.id === h)) showFam(h, true); };
  showFam("ainexbot"); famHash(); addEventListener("hashchange", famHash);
}

/* ---------- FAQ ---------- */
if ($("#faqList")) {
  const FAQ = [
    ["How does nx7 work?", "When a customer messages you, nx7's AI reads the message, checks your knowledge base (prices, services, FAQs) and replies in seconds. It can qualify the lead, book an appointment, save the contact, or pass the chat to your team."],
    ["Is there a free trial?", "Yes. Every plan starts with a 14-day free trial with 300 AI replies. No card needed. If you don't continue, your bot pauses and nothing is deleted for 30 days."],
    ["Do I need an OpenAI account or API key?", "No. AI replies are included in your plan price. There's nothing extra to connect or pay for."],
    ["Can nx7 and my staff work in the same conversation?", "Yes. nx7 handles common questions, then hands the chat to a person whenever the customer needs one, with the full history. Your team can jump in anytime from the shared inbox."],
    ["Do I need technical skills?", "No. Sign up, tell us about your business, and we help you connect your channels. Done-for-you setup is $49 one time, or free on yearly plans."],
    ["What if the bot doesn't know an answer?", "It won't make things up. It asks a clarifying question or passes the chat to a human, and you can add the answer so it learns."],
    ["Can it reply in other languages?", "Yes. nx7 replies in the language your customer writes in. Your dashboard and support are in English."],
    ["What does WhatsApp cost?", "Replies to customers who message you first are free on Meta's side. Messages your business starts with a template are billed at Meta's rates."],
    ["How do I pay?", "Monthly or yearly, by card, Wise, GCash or bank transfer. Prices are in USD; PHP and AUD billing are available."],
    ["Can I cancel anytime?", "Yes. Monthly plans can be cancelled anytime and stay active until the end of the paid month."]
  ];
  const list = $("#faqList"), n = +(list.dataset.count || FAQ.length);
  list.innerHTML = FAQ.slice(0, n).map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("");
}

/* ---------- Contact / demo form ---------- */
if ($("#df")) {
  const df = $("#df"), ok = $("#dfOk");
  if ($("#fDate")) { const t = new Date(Date.now() + 864e5); $("#fDate").min = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; }
  df.addEventListener("submit", e => {
    e.preventDefault();
    const v = id => ($(id) ? $(id).value.trim() : "");
    if (!v("#fFirst")) { $("#fFirst").focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("#fEmail"))) { $("#fEmail").focus(); return; }
    const lead = { name: (v("#fFirst") + " " + v("#fLast")).trim(), email: v("#fEmail"), phone: v("#fPhone"), business: [v("#fBiz"), v("#fInd")].filter(Boolean).join(" · "), message: v("#fMsg") };
    try { lead.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (v("#fDate")) {
      const [y, m, d] = v("#fDate").split("-").map(Number), [hh, mm] = (v("#fTime") || "10:00").split(":").map(Number), dt = new Date(y, m - 1, d, hh, mm);
      if (!isNaN(dt)) { lead.preferred_iso = dt.toISOString(); lead.preferred = dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + " at " + dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
    }
    const sent = window.nx7 && window.nx7.lead ? window.nx7.lead(lead) : false;
    ok.textContent = sent ? `Thanks, ${v("#fFirst")}! ${lead.preferred ? "We got your request for " + lead.preferred + ". " : ""}Joshua will confirm by email with a Zoom link within 24 hours.` : `Thanks, ${v("#fFirst")}! The form isn't connected yet, so please email shuakai15@gmail.com.`;
    ok.hidden = false; df.reset();
  });
}

/* ---------- Home playground: try nx7 on your business ---------- */
if ($("#play")) {
  const chips = $("#plInd"), name = $("#plName"), box = $("#plMsgs"), qs = $("#plQs"), title = $("#plTitle");
  let cur = IND[0], busy = false;
  chips.innerHTML = IND.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${x.n}</button>`).join("");
  const biz = () => name.value.trim() || cur.biz;
  const start = () => {
    title.textContent = biz(); box.innerHTML = "";
    mb(box, "a", cur.hi.replace(cur.biz, biz()), biz() + " AI");
    qs.innerHTML = cur.qa.map((q, i) => `<button type="button" data-q="${i}">${esc(q[0])}</button>`).join("");
  };
  chips.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; chips.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); cur = IND[+b.dataset.i]; start(); });
  name.addEventListener("input", () => { title.textContent = biz(); });
  name.addEventListener("change", start);
  qs.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || busy) return; busy = true;
    const [q, a] = cur.qa[+b.dataset.q];
    mb(box, "c", q); box.scrollTop = box.scrollHeight; await typingBubble(box); mb(box, "a", a, biz() + " AI"); box.scrollTop = box.scrollHeight; busy = false;
  });
  start();
}

/* ---------- Solutions: industry tabs ---------- */
if ($("#solTabs")) {
  const tabs = $("#solTabs"), panel = $("#solPanel");
  let tk = { dead: false };
  tabs.innerHTML = IND.map(x => `<a href="#${x.id}" role="tab" id="st-${x.id}">${x.n}</a>`).join("");
  const show = async (id, scroll) => {
    const x = IND.find(i => i.id === id) || IND[0];
    tabs.querySelectorAll("a").forEach(a => a.setAttribute("aria-selected", a.id === "st-" + x.id));
    panel.innerHTML = `<div class="sp-l"><span class="k gt">${x.n}</span><h3>${x.head || "Your " + x.who + ", answering every chat"}</h3><div class="sp-cols"><div><b>Common headaches</b><ul>${x.pains.map(p => `<li>${p}</li>`).join("")}</ul></div><div><b>What nx7 handles</b><ul class="ok">${x.does.map(p => `<li>${p}</li>`).join("")}</ul></div></div><a class="btn" href="signup.html">Start 14-day free trial</a></div><div class="sp-r"><div class="phone mini"><div class="ph-top"><div class="ava">${esc(x.biz.split(" ").map(w => w[0]).join("").slice(0, 2))}</div><div><b>${esc(x.biz)}</b><small>AI agent · online</small></div></div><div class="ph-m" id="solMsgs"></div></div><p class="sample">Sample business and conversation.</p></div>`;
    if (scroll) $("#solutions").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    tk.dead = true; const me = tk = { dead: false }, box = $("#solMsgs");
    mb(box, "a", x.hi, x.biz + " AI");
    for (const [q, a] of x.qa) { if (me.dead) return; await sleep(900); if (me.dead) return; mb(box, "c", q); await typingBubble(box); if (me.dead) return; mb(box, "a", a, x.biz + " AI"); await sleep(1200); }
  };
  const fromHash = scroll => { const h = location.hash.slice(1); show(IND.some(i => i.id === h) ? h : IND[0].id, scroll && IND.some(i => i.id === h)); };
  addEventListener("hashchange", () => fromHash(true)); fromHash(true);
}

/* ---------- Integrations: channel details + widget builder ---------- */
if ($("#intg")) {
  const INT = [
    { id: "messenger", n: "Facebook Messenger", s: "Live", ic: "fa-brands fa-facebook-messenger", c: "ms", d: "Reply to every message on your Facebook Page.", how: ["Open Meta Business Suite > Settings > Partners.", "Add Ainexbot as a partner with messaging access.", "We switch nx7 on for your Page and test it with you."] },
    { id: "instagram", n: "Instagram DMs", s: "Live", ic: "fa-brands fa-instagram", c: "ig", d: "Answer DMs and story replies automatically.", how: ["Switch your Instagram to a professional account.", "Link it to your Facebook Page and turn on message access.", "Share access the same way as Messenger."] },
    { id: "whatsapp", n: "WhatsApp Business", s: "Live", ic: "fa-brands fa-whatsapp", c: "wa", d: "Chat with customers on the official WhatsApp Business Platform.", how: ["Choose a number that isn't active in the WhatsApp app (or move it off).", "We register it on the WhatsApp Business Platform with your display name.", "Customer-started chats are free on Meta's side; templates follow Meta's rates."] },
    { id: "website", n: "Website chat widget", s: "Live", ic: "fa-solid fa-globe", c: "wb", d: "Add the nx7 chat bubble to any website with one line of code.", how: ["Customize your widget below.", "Copy the code.", "Paste it before the closing </body> tag, or in your site builder's custom code box."] },
    { id: "gcal", n: "Google Calendar", s: "Live", ic: "fa-regular fa-calendar", c: "wb", d: "Bookings land straight in your calendar.", how: ["Connect your Google account in the nx7 dashboard.", "Pick the calendar and your open hours.", "nx7 only offers slots that are free."] },
    { id: "sheets", n: "Google Sheets", s: "Live", ic: "fa-solid fa-table", c: "wb", d: "Every new lead saved as a row.", how: ["Share a sheet with us or connect in the dashboard.", "Choose which fields to save.", "New leads appear within seconds."] },
    { id: "crm", n: "Ainexbot CRM", s: "Pro", ic: "fa-solid fa-database", c: "wb", d: "Leads, deals and bookings in your Ainexbot pipeline.", how: ["Available on Pro and Ainexbot plans.", "Sign in with the same Google account.", "Leads sync automatically."] },
    { id: "hooks", n: "Zapier, Make and n8n", s: "Live", ic: "fa-solid fa-bolt", c: "wb", d: "Send leads and events to 5,000+ apps with webhooks.", how: ["Copy your webhook URL from the dashboard.", "Create a trigger in Zapier, Make or n8n.", "Map the fields you need."] },
    { id: "tiktok", n: "TikTok", s: "Coming soon", ic: "fa-brands fa-tiktok", c: "wb", d: "Reply to TikTok business messages.", how: ["Join the waitlist and we'll tell you when it's ready."] },
    { id: "telegram", n: "Telegram", s: "Coming soon", ic: "fa-brands fa-telegram", c: "wb", d: "Bring nx7 to your Telegram bot.", how: ["Join the waitlist and we'll tell you when it's ready."] },
    { id: "viber", n: "Viber", s: "Coming soon", ic: "fa-brands fa-viber", c: "wb", d: "Answer Viber business chats.", how: ["Join the waitlist and we'll tell you when it's ready."] },
    { id: "line", n: "LINE", s: "Coming soon", ic: "fa-brands fa-line", c: "wb", d: "Reply on LINE official accounts.", how: ["Join the waitlist and we'll tell you when it's ready."] }
  ];
  const grid = $("#intg"), det = $("#intDetail");
  grid.innerHTML = INT.map(x => `<button type="button" class="ic-card spot${x.s === "Coming soon" ? " soon" : ""}" data-id="${x.id}"><span class="ib ${x.c}"><span class="${x.ic}"></span></span><b>${x.n}</b><small>${x.d}</small><em class="st${x.s === "Live" ? " live" : ""}">${x.s}</em></button>`).join("");
  const showInt = id => {
    const x = INT.find(i => i.id === id) || INT[0];
    grid.querySelectorAll(".ic-card").forEach(c => c.setAttribute("aria-pressed", c.dataset.id === x.id));
    det.innerHTML = `<div class="dh"><span class="ib ${x.c}"><span class="${x.ic}"></span></span><div><b>${x.n}</b><small>${x.s}</small></div></div><p>${x.d}</p><ol>${x.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol>${x.s === "Coming soon" ? `<button type="button" class="btn o" data-chat="Notify me when ${x.n} is ready">Join the waitlist</button>` : `<a class="btn" href="signup.html">Connect in your free trial</a>`}`;
    det.classList.remove("flash"); void det.offsetWidth; det.classList.add("flash");
  };
  grid.addEventListener("click", e => { const c = e.target.closest(".ic-card"); if (c) showInt(c.dataset.id); });
  showInt("messenger");
}
if ($("#wb")) {
  const f = { name: $("#wbName"), greet: $("#wbGreet"), pos: $("#wbPos"), color: $("#wbColors") };
  let color = "#0b0b14";
  const prev = $("#wbPrev"), code = $("#wbCode");
  const upd = () => {
    const n = f.name.value.trim() || "Assistant", g = f.greet.value.trim() || "Hi! How can we help?";
    prev.style.setProperty("--wc", color); prev.classList.toggle("left", f.pos.value === "left");
    $("#wbPN").textContent = n; $("#wbPG").textContent = g;
    code.textContent = `<script>
  window.nx7Config = {
    botName: ${JSON.stringify(n)},
    greeting: ${JSON.stringify(g)},
    color: ${JSON.stringify(color)},
    position: ${JSON.stringify(f.pos.value)},
    endpoint: "YOUR_NX7_ENDPOINT"
  };
</script>
<script src="https://YOUR-DOMAIN/nx7-widget.js" defer></script>`;
  };
  f.color.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; color = b.dataset.c; f.color.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); upd(); });
  [f.name, f.greet, f.pos].forEach(el => el.addEventListener("input", upd));
  $("#wbCopy").addEventListener("click", () => {
    const done = () => { $("#wbCopy").textContent = "Copied"; setTimeout(() => $("#wbCopy").textContent = "Copy code", 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(code.textContent).then(done, () => { $("#wbCopy").textContent = "Select and copy"; }); else $("#wbCopy").textContent = "Select and copy";
  });
  upd();
}


/* ---------- Real work (edit here). img: put a real screenshot in assets/work/ ; url: only once the client says it's OK ---------- */
const WORK = [
  { t: "AI sales agent for aircon companies", k: "ai", where: "Australia", d: "Qualifies every lead, books the quote visit and chases people who don't book, 24/7. Rolled out to aircon and roofing clients from reusable snapshots.", stack: ["AppointWise", "GoHighLevel", "Workflows"], img: "", url: "" },
  { t: "Lead-gen funnels for aircon and roofing", k: "web", where: "Australia", d: "Mobile-first landing and booking pages with a postcode checker, quote form, webhooks and new-lead alerts, for 10+ businesses.", stack: ["GoHighLevel", "Custom code", "Webhooks"], img: "", url: "" },
  { t: "Job and project automations", k: "auto", where: "Australia", d: "New bookings sent straight to ServiceM8, and each new roofing client's pricing sheet added to the project board automatically.", stack: ["Zapier", "Make", "monday.com"], img: "", url: "" },
  { t: "Roofing company website and local SEO", k: "web", where: "United States", d: "Website, ads landing page and local SEO for a Bay Area roofer, with AI answering phone calls.", stack: ["GHL AI Studio", "SEO", "AI voice"], img: "", url: "" },
  { t: "Irish pub website", k: "web", where: "Ireland", d: "Website for a Dublin bar, built in GHL AI Studio.", stack: ["GHL AI Studio"], img: "", url: "" },
  { t: "Builder and contractor website", k: "web", where: "United Kingdom", d: "Website for a West Sussex builder, built from a creative agency's brief and assets.", stack: ["Web design", "Agency partner"], img: "", url: "" },
  { t: "Farm-to-table online store", k: "web", where: "Philippines", d: "Multi-page shop with cart, checkout and orders sent to a CRM by webhook.", stack: ["HTML/CSS/JS", "GHL webhook"], img: "", url: "" },
  { t: "Ainexbot platform", k: "auto", where: "Global", d: "My own platform: client dashboards, booking pages, Google sign-in and automations for small businesses.", stack: ["Supabase", "Apps Script", "JavaScript"], img: "", url: "https://ainexbot.com", own: true },
  { t: "nx7 AI chat agent", k: "ai", where: "Global", d: "This product: an AI agent for Messenger, Instagram, WhatsApp and websites, with a client dashboard.", stack: ["Claude", "Supabase", "JavaScript"], img: "", url: "index.html", own: true }
];
const KIND = { web: ["Website", "fa-solid fa-display"], auto: ["Automation", "fa-solid fa-bolt"], ai: ["AI agent", "fa-solid fa-robot"] };
const workCard = (p, i) => `<article class="wk spot tilt" data-k="${p.k}">
  <div class="wk-v">${p.img ? `<img src="${esc(p.img)}" alt="${esc(p.t)} screenshot" loading="lazy">` : `<div class="wk-mock"><div class="bar"><i></i><i></i><i></i></div><span class="${KIND[p.k][1]}"></span><b>${esc(p.t)}</b></div>`}</div>
  <div class="wk-b"><div class="wk-tags"><em>${KIND[p.k][0]}</em><small>${esc(p.where)}</small></div><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p><div class="wk-st">${p.stack.map(x => `<span>${esc(x)}</span>`).join("")}</div>${p.url ? `<a class="wk-l" href="${esc(p.url)}"${/^http/.test(p.url) ? ' target="_blank" rel="noopener"' : ""}>${p.own ? "Open" : "View live site"} <span class="fa-solid fa-arrow-right"></span></a>` : ""}</div>
</article>`;
if ($("#workGrid")) {
  const grid = $("#workGrid"), filt = $("#workFilter");
  const draw = k => { grid.innerHTML = WORK.filter(p => k === "all" || p.k === k).map(workCard).join(""); grid.querySelectorAll(".wk").forEach((c, i) => { c.classList.add("rv"); c.style.setProperty("--d", (i * .06) + "s"); rvObs.observe(c); }); };
  filt.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; filt.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(b.dataset.k); });
  draw("all");
}
if ($("#workFeat")) { $("#workFeat").innerHTML = [0, 1, 7].map(i => workCard(WORK[i], i)).join(""); }


/* ---------- Tools I build with (real logos from Simple Icons, CC0) ---------- */
const TOOLS = [["GoHighLevel", "", "", "GHL"], ["AppointWise", "", "", "AW"], ["Zapier", "zapier", "#FF4F00"], ["Make", "make", "#6D00CC"], ["n8n", "n8n", "#EA4B71"], ["Supabase", "supabase", "#3FCF8E"], ["Claude", "claude", "#D97757"], ["Apps Script", "googleappsscript", "#4285F4"], ["Google Sheets", "googlesheets", "#34A853"], ["Google Calendar", "googlecalendar", "#4285F4"], ["Meta", "meta", "#0467DF"], ["WhatsApp", "whatsapp", "#25D366"], ["Messenger", "messenger", "#00B2FF"], ["Instagram", "instagram", "#FF0069"], ["monday.com", "", "", "m"], ["HTML", "html5", "#E34F26"], ["CSS", "css3", "#1572B6"], ["JavaScript", "javascript", "#F7DF1E"], ["GitHub", "github", "#181717"]];
const toolHtml = t => `<span class="tl"><i class="${t[1] ? "" : "tx"}"${t[1] ? ` style="--u:url(${new URL("assets/logos/" + t[1] + ".svg", location.href).href});--c:${t[2]}"` : ""}>${t[1] ? "" : t[3]}</i>${t[0]}</span>`;
$$("[data-tools]").forEach(el => {
  const marq = el.dataset.tools === "marq", list = TOOLS.map(toolHtml).join("");
  el.innerHTML = marq ? `<div class="tools marq">${list}${list}</div>` : `<div class="tools">${list}</div>`;
});

/* ---------- Button ripple ---------- */
document.addEventListener("pointerdown", e => {
  const b = e.target.closest(".btn"); if (!b || reduce) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement("span");
  s.className = "rip"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(s); setTimeout(() => s.remove(), 650);
});

/* ---------- Mobile menu: icon + scroll lock ---------- */
if ($("#burger")) {
  const bg = $("#burger");
  new MutationObserver(() => { const open = nav.classList.contains("m"); bg.textContent = open ? "✕" : "☰"; bg.setAttribute("aria-expanded", open); document.documentElement.style.overflow = open ? "hidden" : ""; }).observe(nav, { attributes: true, attributeFilter: ["class"] });
}

/* ---------- Install as an app (PWA) ---------- */
try { if ("serviceWorker" in navigator && (location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {}
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let deferredPrompt = null;
window.NX7Install = {
  can: () => !!deferredPrompt || (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone),
  go: () => {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; hideBanner(); }); return; }
    const t = $("#install small"); if (t) t.textContent = "Tap the Share button, then “Add to Home Screen”.";
  }
};
function banner() {
  if (standalone || document.body.dataset.page === "auth" || $("#install")) return;
  try { if (localStorage.getItem("nx7_install_hide")) return; } catch (e) {}
  if (innerWidth > 700 || !NX7Install.can()) return;
  const el = document.createElement("div"); el.className = "install on"; el.id = "install"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Install the nx7 app");
  el.innerHTML = '<img src="assets/icons/icon-192.png" alt=""><div><b>Get the nx7 app</b><small>Add it to your home screen in one tap.</small></div><button class="btn" type="button">Install</button><button class="x" type="button" aria-label="Dismiss">×</button>';
  document.body.appendChild(el);
  lift();
  el.querySelector(".btn").onclick = () => NX7Install.go();
  el.querySelector(".x").onclick = () => { hideBanner(); try { localStorage.setItem("nx7_install_hide", "1"); } catch (e) {} };
}
function hideBanner() { const el = $("#install"); if (el) el.remove(); lift(); }
/* Lift the chat button above the install bar so it never covers "Install". */
function lift() {
  const el = $("#install"), r = document.documentElement.style;
  if (el) r.setProperty("--nx7-lift", Math.ceil(el.offsetHeight + 12) + "px"); else r.removeProperty("--nx7-lift");
}
addEventListener("resize", lift);
addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; document.dispatchEvent(new Event("nx7:installable")); setTimeout(banner, 4000); });
if (/iphone|ipad|ipod/i.test(navigator.userAgent)) setTimeout(banner, 6000);

/* ---------- Kick off reveals ---------- */
revealAll();
$$(".head.words").forEach(h => wObs.observe(h));
requestAnimationFrame(() => setTimeout(() => { document.body.classList.add("loaded"); $$(".split").forEach(el => el.classList.add("in")); }, 60));
}

/* ---------- Home: Bot Studio showcase (live studio in a frame, steps synced with it) ---------- */
if (document.getElementById("studio")) {
  const steps = [...document.querySelectorAll("#ssSteps li")], view = document.getElementById("ssView"), play = document.getElementById("ssPlay");
  let frame = null, cur = 0, timer = null;
  const mark = i => steps.forEach((s, k) => s.classList.toggle("on", k === i));
  const cycle = () => { if (frame || matchMedia("(prefers-reduced-motion: reduce)").matches) return; timer = setInterval(() => { cur = (cur + 1) % steps.length; mark(cur); }, 2200); };
  const load = i => {
    if (frame) { frame.contentWindow.postMessage({ nx7studio: 1, type: "go", i }, location.origin); return; }
    clearInterval(timer); view.classList.add("loading"); document.querySelector(".ss-frame").classList.add("live");
    frame = document.createElement("iframe");
    frame.title = "nx7 Bot Studio, live preview";
    frame.src = "studio.html?guest=1&embed=1&lesson=" + ["identity", "voice", "knowledge", "examples", "rules", "test"][i || 0];
    frame.allow = "clipboard-write";
    frame.addEventListener("load", () => { view.classList.remove("loading"); frame.classList.add("in"); view.querySelectorAll(".ss-poster,.ss-play").forEach(el => el.remove()); });
    view.appendChild(frame);
  };
  play.addEventListener("click", () => load(cur));
  steps.forEach((s, i) => s.addEventListener("click", () => { cur = i; mark(i); load(i); }));
  addEventListener("message", e => {
    if (e.origin !== location.origin || !e.data || !e.data.nx7studio) return;
    if (e.data.type === "lesson" && e.data.i < steps.length) { cur = e.data.i; mark(cur); }
    if (e.data.type === "level") {
      const d = e.data.done || {};
      ["identity", "voice", "knowledge", "examples", "rules", "test"].forEach((k, i) => steps[i].classList.toggle("done", !!d[k]));
      document.getElementById("ssBar").style.width = e.data.pct + "%"; document.getElementById("ssPct").textContent = e.data.pct + "%";
    }
  });
  mark(0);
  new IntersectionObserver(es => { if (es[0].isIntersecting && !timer) cycle(); else if (!es[0].isIntersecting) { clearInterval(timer); timer = null; } }).observe(document.getElementById("studio"));
}
