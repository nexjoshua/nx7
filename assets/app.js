/* nx7 client dashboard. Data lives in Supabase (tables in supabase/schema.sql) or, in demo mode, in this browser. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 864e5;
const PLANS = window.NX7_PLANS || [];
const CHANNELS = [
  { id: "messenger", n: "Facebook Messenger", ic: "fa-brands fa-facebook-messenger", c: "ms", field: "Facebook Page link", ph: "https://facebook.com/yourpage" },
  { id: "instagram", n: "Instagram DMs", ic: "fa-brands fa-instagram", c: "ig", field: "Instagram handle", ph: "@yourbusiness" },
  { id: "whatsapp", n: "WhatsApp Business", ic: "fa-brands fa-whatsapp", c: "wa", field: "WhatsApp number (with country code)", ph: "+1 555 123 4567" },
  { id: "website", n: "Website chat", ic: "fa-solid fa-globe", c: "wb", field: "Website address", ph: "https://yourbusiness.com" }
];
const VIEWS = { overview: "Overview", train: "Train your bot", channels: "Channels", widget: "Website widget", leads: "Leads", billing: "Plan and billing", settings: "Settings" };
const SAMPLE_BOT = {
  name: "CoolPro Aircon", industry: "Aircon and HVAC", hours: "Mon to Sat, 8 AM to 6 PM", location: "Downtown and nearby cities", web: "", tone: "friendly",
  services: "Split-type cleaning: $45 per unit\nWindow-type cleaning: $30 per unit\nInverter installation: from $180\nRepair check-up: $25 (waived if we do the repair)",
  faqs: [{ q: "Do you accept card payments?", a: "Yes, we accept card, bank transfer and cash after the service." }, { q: "How long does a cleaning take?", a: "About 45 minutes to 1 hour per unit." }, { q: "Do you service all brands?", a: "Yes, we service all major brands including Daikin, Carrier, LG and Panasonic." }],
  alert: "owner@coolpro.example", never: "Discounts not listed above", meta: {}
};
const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 3200); };


/* ---------- visit tracking + admin shortcut ---------- */
function device() {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /FBAN|FBAV|Instagram/.test(ua) ? "In-app browser" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return os + " · " + br;
}
function trackVisit() {
  if (!live) return;
  try { if (sessionStorage.getItem("nx7_touched")) return; sessionStorage.setItem("nx7_touched", "1"); } catch (e) {}
  sb.rpc("nx7_touch", { p_provider: user.provider || null, p_device: device(), p_avatar: user.avatar || null }).then(() => {}, () => {});
}
async function adminLink() {
  let ok = !live;
  if (live) { try { const { data } = await sb.rpc("nx7_is_admin"); ok = data === true; } catch (e) {} }
  if (!ok || $("#adminLink")) return;
  const a = document.createElement("a"); a.className = "it"; a.id = "adminLink"; a.href = "admin.html";
  a.innerHTML = '<i class="fa-solid fa-user-shield"></i>Admin';
  $("#side .me").before(a);
}

/* ---------- data layer ---------- */
let user, acct, bot, reqs = [];
const A = window.NX7Auth, sb = A.client, live = A.live;
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const db = {
  async account() {
    if (!live) { let a = ls.get("nx7_demo_account"); if (!a) { a = { plan: "trial", trial_ends_at: new Date(Date.now() + 12 * DAY).toISOString(), created_at: new Date(Date.now() - 2 * DAY).toISOString(), channels: {} }; ls.set("nx7_demo_account", a); } return a; }
    let { data } = await sb.from("nx7_accounts").select("*").eq("user_id", user.id).maybeSingle();
    if (!data) { const ins = await sb.from("nx7_accounts").insert({ user_id: user.id, email: user.email || null, name: user.name, ...(user.phone ? { phone: user.phone } : {}) }).select().single(); data = ins.data; }
    return data || { plan: "trial", trial_ends_at: new Date(Date.now() + 14 * DAY).toISOString(), channels: {} };
  },
  async bot() {
    if (!live) return ls.get("nx7_demo_bot") || JSON.parse(JSON.stringify(SAMPLE_BOT));
    const { data } = await sb.from("nx7_bots").select("data").eq("user_id", user.id).maybeSingle();
    return (data && data.data) || { name: "", industry: "", hours: "", location: "", web: "", tone: "friendly", services: "", faqs: [], alert: user.email, never: "", meta: {} };
  },
  async saveBot(d) {
    if (!live) { ls.set("nx7_demo_bot", d); return true; }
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

/* ---------- routing ---------- */
function show(view) {
  if (!VIEWS[view]) view = "overview";
  $$(".view").forEach(v => v.hidden = v.id !== "v-" + view);
  $$(".side a.it, .btab a").forEach(a => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + view));
  $("#vTitle").textContent = VIEWS[view];
  $("#app").classList.remove("nav");
  if (view === "overview") renderOverview();
  if (view === "channels") renderChannels();
  if (view === "widget") renderWidget();
  if (view === "leads") renderLeads();
  if (view === "billing") renderBilling();
  scrollTo(0, 0);
}
addEventListener("hashchange", () => show(location.hash.slice(1)));
$("#menuBtn").addEventListener("click", () => $("#app").classList.toggle("nav"));
$("#moreBtn").addEventListener("click", () => $("#app").classList.toggle("nav"));
$("#app").addEventListener("click", e => { if (e.target === $("#app") || e.target.classList.contains("mainp")) $("#app").classList.remove("nav"); });
{
  const ib = $("#installApp"), sh = () => { if (window.NX7Install && NX7Install.can()) ib.hidden = false; };
  sh(); document.addEventListener("nx7:installable", sh);
  ib.addEventListener("click", () => { const ios = /iphone|ipad|ipod/i.test(navigator.userAgent); NX7Install.go(); if (ios) $("#helloSub").textContent = "To install: tap the Share button, then “Add to Home Screen”."; });
}

/* ---------- overview ---------- */
const daysLeft = () => Math.max(0, Math.ceil((Date.parse(acct.trial_ends_at) - Date.now()) / DAY));
const planName = () => acct.plan === "trial" ? "Free trial" : (PLANS.find(p => p.id === acct.plan) || { n: acct.plan }).n;
function steps() {
  const m = bot.meta || {};
  return [
    ["Add your business profile", !!(bot.name && bot.industry && bot.hours), "train"],
    ["Add services and prices", (bot.services || "").trim().length > 10, "train"],
    ["Add at least 5 customer questions", (bot.faqs || []).filter(f => f.q && f.a).length >= 5, "train"],
    ["Test your bot", !!m.tested, "train"],
    ["Connect a channel", reqs.some(r => r.kind === "channel") || Object.values(acct.channels || {}).includes("on"), "channels"],
    ["Add the widget to your website", !!m.copied, "widget"]
  ];
}
function renderPill() {
  const pill = $("#planPill span");
  pill.textContent = acct.bot_on === false ? "AI paused by the nx7 team" : acct.plan === "trial" ? `Free trial · ${daysLeft()} days left` : `${planName()} plan`;
}
function renderOverview() {
  renderPill();
  const total = 14, left = daysLeft();
  $("#trialTitle").textContent = acct.plan === "trial" ? "Your free trial" : `${planName()} plan`;
  $("#trialSub").textContent = acct.plan === "trial" ? `Ends on ${new Date(acct.trial_ends_at).toLocaleDateString("en-US", { month: "long", day: "numeric" })}. Pick a plan any time to keep your bot running.` : "Your plan is active.";
  $("#trialDays").textContent = acct.plan === "trial" ? `${left} days left` : "Active";
  $("#trialBar").style.width = acct.plan === "trial" ? `${Math.min(100, (total - left) / total * 100)}%` : "100%";
  $("#trialRep").textContent = acct.plan === "trial" ? "Includes 300 AI replies and all 4 channels." : "";
  const st = steps(), done = st.filter(s => s[1]).length;
  $("#checklist").innerHTML = st.map(s => `<li class="${s[1] ? "done" : ""}"><a href="#${s[2]}"><span class="bx2">${s[1] ? "✓" : ""}</span><span>${esc(s[0])}</span><i class="fa-solid fa-chevron-right"></i></a></li>`).join("");
  $("#ringArc").style.strokeDashoffset = 188.5 * (1 - done / st.length);
  $("#ringTxt").textContent = `${done}/${st.length}`;
  const asked = reqs.some(r => r.kind === "golive");
  const gl = $("#goLive"); gl.disabled = asked || done < 3; gl.textContent = asked ? "Go-live requested · we'll be in touch" : done < 3 ? "Finish the first 3 steps to go live" : "Request go-live";
  gl.style.opacity = gl.disabled ? .55 : 1;
  const sample = !live;
  const IC = ["comments", "user-plus", "calendar-check", "headset"];
  const S = sample ? [["Chats answered", "128", "+18%"], ["Leads captured", "34", "+9%"], ["Bookings made", "19", "+12%"], ["Handed to you", "6", "−3%"]] : [["Chats answered", "0"], ["Leads captured", "0"], ["Bookings made", "0"], ["Handed to you", "0"]];
  $("#stats").innerHTML = S.map((s, i) => `<div class="cardx stat" style="--k:${i}"><span class="si"><i class="fa-solid fa-${IC[i]}"></i></span><b data-n="${s[1]}">${s[1]}</b><span>${s[0]}</span>${s[2] ? `<em class="dl${s[2][0] === "+" ? "" : " dn"}">${s[2]} this week</em>` : ""}</div>`).join("");
  $$("#stats b[data-n]").forEach(b => { const n = +b.dataset.n; if (!n || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 900); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  $("#statsNote").textContent = sample ? "Sample numbers for the demo." : "Numbers update once your bot is live.";
}
$("#goLive").addEventListener("click", async () => { if (await db.addReq("golive", { at: new Date().toISOString() })) { toast(live ? "Go-live requested. We'll message you within one working day." : "Demo: go-live request saved in this browser."); renderOverview(); } });

/* ---------- train + test chat ---------- */
const F = { name: "#tName", industry: "#tInd", hours: "#tHours", location: "#tLoc", web: "#tWeb", tone: "#tTone", services: "#tServ", alert: "#tAlert", never: "#tNever" };
function faqRow(f, i) {
  return `<div class="faqr"><input id="fq${i}" placeholder="Question, e.g. Do you work on Sundays?" value="${esc(f.q)}" aria-label="Question ${i + 1}"><textarea id="fa${i}" rows="2" placeholder="Your answer" aria-label="Answer ${i + 1}">${esc(f.a)}</textarea><button type="button" data-del="${i}" aria-label="Remove question ${i + 1}"><i class="fa-solid fa-trash-can"></i></button></div>`;
}
function fillForm() {
  Object.entries(F).forEach(([k, sel]) => { $(sel).value = bot[k] || (k === "tone" ? "friendly" : ""); });
  const faqs = (bot.faqs && bot.faqs.length) ? bot.faqs : [{ q: "", a: "" }];
  $("#faqRows").innerHTML = faqs.map(faqRow).join("");
  $("#tcName").textContent = (bot.name || "Your bot") + " AI";
  $("#savedAt").textContent = bot.meta && bot.meta.savedAt ? "Last saved " + new Date(bot.meta.savedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : "Not saved yet";
}
function readForm() {
  const d = Object.assign({}, bot);
  Object.entries(F).forEach(([k, sel]) => { d[k] = $(sel).value.trim(); });
  d.faqs = $$("#faqRows .faqr").map(r => ({ q: r.querySelector("input").value.trim(), a: r.querySelector("textarea").value.trim() })).filter(f => f.q || f.a);
  return d;
}
$("#addFaq").addEventListener("click", () => { const n = $$("#faqRows .faqr").length; $("#faqRows").insertAdjacentHTML("beforeend", faqRow({ q: "", a: "" }, n)); $("#fq" + n).focus(); });
$("#faqRows").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (!b) return; b.closest(".faqr").remove(); if (!$$("#faqRows .faqr").length) $("#faqRows").innerHTML = faqRow({ q: "", a: "" }, 0); });
$("#trainForm").addEventListener("submit", async e => {
  e.preventDefault();
  const d = readForm(); d.meta = Object.assign({}, bot.meta, { savedAt: new Date().toISOString() });
  if (await db.saveBot(d)) { bot = d; fillForm(); toast("Saved. Your bot now uses this info."); tcReset(); } else toast("Couldn't save. Please try again.");
});
const STOP = new Set("the a an is are do does you your we our for to of in on at and or can i my me it this that what how when where with have has be will any there".split(" "));
const words = s => (s.toLowerCase().match(/[a-z0-9$]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
function answer(q) {
  const d = readForm(), t = q.toLowerCase(), biz = d.name || "our business";
  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t)) return `Hi! Thanks for messaging ${biz}. How can I help you today?`;
  const qw = words(q); let best = null, score = 0;
  (d.faqs || []).forEach(f => { if (!f.q || !f.a) return; const fw = new Set(words(f.q)); const s = qw.filter(w => fw.has(w)).length; if (s > score) { score = s; best = f; } });
  if (best && score >= 1) return best.a;
  if (/(price|cost|how much|rate|fee)/.test(t)) return d.services ? `Here are our prices:\n${d.services.split("\n").slice(0, 6).join("\n")}\n\nWould you like to book?` : "Let me check our latest prices with the team and get back to you.";
  if (/(hour|open|close|today|sunday|saturday|weekend)/.test(t)) return d.hours ? `We're open ${d.hours}.` : "Let me confirm our hours with the team.";
  if (/(where|location|address|area|near)/.test(t)) return d.location ? `We serve ${d.location}.` : "Let me confirm our location with the team.";
  if (/(book|appointment|schedule|reserve|slot|available)/.test(t)) return `I can book that for you! What day and time work best?${d.hours ? " We're open " + d.hours + "." : ""}`;
  if (/(human|person|staff|owner|manager|call me)/.test(t)) return "Of course. I've let the team know and someone will reply here shortly.";
  if (d.never && words(d.never).some(w => qw.includes(w))) return "That's something our team handles directly. I've passed your message on and they'll reply soon.";
  return "Good question! I don't have that answer yet, so I've passed it to the team and they'll reply here soon.";
}
const tcBox = $("#tcMsgs");
function tcBubble(who, text) { const d = document.createElement("div"); d.className = "mb " + (who === "c" ? "c" : "a"); if (who !== "c") d.innerHTML = `<span class="by">${esc((readForm().name || "Your bot") + " AI")}</span>`; d.appendChild(document.createTextNode(text)); tcBox.appendChild(d); tcBox.scrollTop = tcBox.scrollHeight; }
function tcReset() {
  tcBox.innerHTML = ""; const d = readForm();
  tcBubble("a", `Hi! Thanks for messaging ${d.name || "us"}. How can I help?`);
  const sug = ["How much does it cost?", "What are your hours?", "Can I book for Saturday?"].concat((d.faqs || []).filter(f => f.q).slice(0, 2).map(f => f.q));
  $("#tcQs").innerHTML = sug.map(s => `<button type="button">${esc(s)}</button>`).join("");
}
async function tcAsk(q) {
  q = q.trim(); if (!q) return;
  tcBubble("c", q);
  const ty = document.createElement("div"); ty.className = "mb a"; ty.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; tcBox.appendChild(ty); tcBox.scrollTop = tcBox.scrollHeight;
  await new Promise(r => setTimeout(r, 650)); ty.remove(); tcBubble("a", answer(q));
  if (!(bot.meta && bot.meta.tested)) { bot.meta = Object.assign({}, bot.meta, { tested: true }); db.saveBot(bot); }
}
$("#tcQs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) tcAsk(b.textContent); });
$("#tcForm").addEventListener("submit", e => { e.preventDefault(); const v = $("#tcIn").value; $("#tcIn").value = ""; tcAsk(v); });
$("#tName").addEventListener("input", () => { $("#tcName").textContent = ($("#tName").value.trim() || "Your bot") + " AI"; });

/* ---------- channels ---------- */
function chStatus(id) {
  if ((acct.channels || {})[id] === "on") return ["Connected", "on"];
  if (reqs.some(r => r.kind === "channel" && r.payload && r.payload.channel === id)) return ["Requested", "req"];
  return ["Not connected", ""];
}
function renderChannels() {
  $("#chCards").innerHTML = CHANNELS.map(c => {
    const [label, cls] = chStatus(c.id);
    const msg = cls === "on" ? "Live. Your bot is answering here." : cls === "req" ? "Requested. Joshua is connecting it and will message you when it's live." : c.id === "website" ? "Paste the widget code on your site, then tell us your address so we can check it." : "Follow a few quick steps, then we connect it for you.";
    return `<div class="cardx chc" id="ch-${c.id}"><div class="hd"><span class="ib ${c.c}"><span class="${c.ic}"></span></span><b>${c.n}</b><span class="badge ${cls}">${label}</span></div>
      <p class="m2" style="margin:0">${msg}</p>
      ${cls === "on" ? "" : `<button class="btn ${cls ? "o" : ""}" type="button" data-connect="${c.id}" style="width:fit-content">${cls ? "See the steps again" : "Connect " + c.n.replace(/ (DMs|Business|chat)$/, "")}</button>`}</div>`;
  }).join("");
}

/* ---------- connect a channel: clear steps, then the client tells Joshua ---------- */
const OWNER = { email: "shuakai15@gmail.com", wa: "639696171479", waShow: "+63 969 617 1479", bizId: "1715065170003031" };
const CONNECT = {
  messenger: { t: "Connect Facebook Messenger", time: "About 3 minutes", field: "Your Facebook Page link", ph: "https://facebook.com/yourpage",
    steps: [
      ["Open Meta Business Suite", 'Go to <a href="https://business.facebook.com/settings/pages" target="_blank" rel="noopener">business.facebook.com → Settings → Pages</a> and choose your business Page.'],
      ["Add nx7 as a Partner", "Click <b>Partners</b> → <b>Add partner</b> → <b>Give a partner access to your Page</b>, then paste this Business ID:<span class=\"cx-copy\"><code>" + OWNER.bizId + "</code><button type=\"button\" class=\"btn o sm\" data-copy=\"" + OWNER.bizId + "\"><i class=\"fa-regular fa-copy\"></i>Copy</button></span>"],
      ["Allow messages", "Turn on access to <b>Messages</b> (choosing <b>Full control</b> is easiest), then click <b>Save</b>."]],
    check: "I added nx7 as a Partner on my Page" },
  instagram: { t: "Connect Instagram DMs", time: "About 4 minutes", field: "Your Instagram username", ph: "@yourbusiness",
    steps: [
      ["Use a Professional account", "In Instagram: <b>Settings → Account type and tools</b>. Switch to a <b>Business</b> or <b>Creator</b> account if you haven't."],
      ["Link it to your Facebook Page", "In Meta Business Suite → <b>Settings → Instagram accounts</b>, connect your Instagram to your business Page."],
      ["Add nx7 as a Partner", "In the same Settings, choose your Instagram account → <b>Partners</b> → <b>Add partner</b> and paste:<span class=\"cx-copy\"><code>" + OWNER.bizId + "</code><button type=\"button\" class=\"btn o sm\" data-copy=\"" + OWNER.bizId + "\"><i class=\"fa-regular fa-copy\"></i>Copy</button></span>"],
      ["Allow access to messages", "In the Instagram app: <b>Settings → Messages and story replies → Message controls → Connected tools</b> → turn on <b>Allow access to messages</b>."]],
    check: "I added the Partner and turned on Allow access to messages" },
  whatsapp: { t: "Connect WhatsApp Business", time: "Early access", field: "The WhatsApp number to use (with country code)", ph: "+63 917 123 4567",
    steps: [
      ["Pick the number", "Use a number that <b>isn't active</b> in the WhatsApp or WhatsApp Business app, or one you can move off the app."],
      ["Keep it close", "You'll get a verification code by SMS or call on that number when we register it."],
      ["We'll set it up with you", "WhatsApp is in early access. Joshua will message you to do the setup together."]],
    check: "This number is not active in the WhatsApp app (or I can move it)" },
  website: { t: "Connect your website", time: "About 2 minutes", field: "Your website address", ph: "https://yourbusiness.com",
    steps: [
      ["Copy your widget code", 'Open <a href="#widget">Website widget</a> and click <b>Copy code</b>.'],
      ["Paste it on your site", "Paste it just before <code>&lt;/body&gt;</code> on every page (or in your site builder's \"custom code\" or \"footer code\" box)."],
      ["Check it", "Open your site: the chat bubble should show your bot's name."]],
    check: "I pasted the widget code on my website" }
};
let cxId = null;
function openConnect(id) {
  cxId = id; const c = CONNECT[id], ch = CHANNELS.find(x => x.id === id), sent = chStatus(id)[1] === "req";
  const body = $("#payBody");
  body.innerHTML = `<div class="pay-hd"><span class="pay-kick"><span class="${ch.ic}"></span> ${esc(c.time)}</span><h3 id="payT">${esc(c.t)}</h3></div>
    <ol class="cx-steps">${c.steps.map((st, i) => `<li><span class="cx-n">${i + 1}</span><div><b>${st[0]}</b><p>${st[1]}</p></div></li>`).join("")}</ol>
    ${sent ? `<div class="cx-done"><i class="fa-solid fa-circle-check"></i><div><b>Request sent</b><p>Joshua is connecting it, usually within one working day. Questions? Message him below.</p></div></div>` : `
    <form class="cx-form" id="cxForm"><label>${esc(c.field)}<input id="cxVal" placeholder="${esc(c.ph)}" required autocomplete="off"></label>
      <label class="cx-tick"><input type="checkbox" id="cxTick" required><span>${esc(c.check)}</span></label>
      <button class="btn" type="submit" id="cxSend"><i class="fa-solid fa-paper-plane"></i>I'm done, notify Joshua</button></form>`}
    <div class="cx-alt"><span>${sent ? "Talk to Joshua" : "Prefer to message him yourself?"}</span>
      <a class="btn o sm" id="cxMail" target="_blank" rel="noopener"><i class="fa-regular fa-envelope"></i>Email</a>
      <a class="btn o sm" id="cxWa" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i>WhatsApp</a></div>`;
  cxLinks();
  $("#payBk").hidden = false; $("#pay").hidden = false; requestAnimationFrame(() => { $("#payBk").classList.add("on"); $("#pay").classList.add("on"); });
  document.body.style.overflow = "hidden";
  const v = $("#cxVal"); if (v) setTimeout(() => v.focus(), 250);
}
function cxText() {
  const c = CONNECT[cxId], v = ($("#cxVal") && $("#cxVal").value.trim()) || "", biz = bot.name || acct.name || user.email;
  return `Hi Joshua! I've done the steps to connect ${CHANNELS.find(x => x.id === cxId).n} for ${biz}.${v ? `\n${c.field}: ${v}` : ""}\nMy nx7 email: ${user.email || ""}`;
}
function cxLinks() {
  const t = cxText(), m = $("#cxMail"), w = $("#cxWa"); if (!m) return;
  m.href = `mailto:${OWNER.email}?subject=${encodeURIComponent("Connect my " + CHANNELS.find(x => x.id === cxId).n)}&body=${encodeURIComponent(t)}`;
  w.href = `https://wa.me/${OWNER.wa}?text=${encodeURIComponent(t)}`;
}
$("#chCards").addEventListener("click", e => { const b = e.target.closest("[data-connect]"); if (b) openConnect(b.dataset.connect); });
function closeConnect() { cxId = null; closePay(); }
$("#pay").addEventListener("click", e => { if (!payState && cxId && e.target.closest("#payX")) closeConnect(); });
$("#payBk").addEventListener("click", () => { cxId = null; });
document.addEventListener("keydown", e => { if (e.key === "Escape" && cxId && !payState) closeConnect(); });
$("#payBody").addEventListener("click", e => { if (e.target.closest('a[href="#widget"]')) closeConnect(); });
$("#payBody").addEventListener("input", e => { if (e.target.id === "cxVal") cxLinks(); });
$("#payBody").addEventListener("click", e => {
  const cp = e.target.closest("[data-copy]"); if (!cp) return;
  const v = cp.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast("Business ID copied."), () => prompt("Business ID", v));
});
$("#payBody").addEventListener("submit", async e => {
  if (e.target.id !== "cxForm") return;
  e.preventDefault();
  const v = $("#cxVal").value.trim(), id = cxId, btn = $("#cxSend");
  if (!v) { $("#cxVal").focus(); return; }
  if (!$("#cxTick").checked) { toast("Tick the box once you've done the steps."); return; }
  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>Sending…';
  const ok = await db.addReq("channel", { channel: id, value: v, steps_done: true, at: new Date().toISOString() });
  if (!ok) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i>I\'m done, notify Joshua'; toast("Couldn't send. Check your connection, or use Email or WhatsApp below."); return; }
  if (window.NX7_LEAD_URL && live) fetch(window.NX7_LEAD_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ source: "nx7-channel", channel: id, value: v, name: acct.name || "", email: user.email || "", business: bot.name || "", page: location.href }) }).catch(() => {});
  toast(live ? "Sent! Joshua will connect it, usually within one working day." : "Demo: request saved in this browser.");
  renderChannels(); openConnect(id);
});

/* ---------- widget ---------- */
function renderWidget() {
  const n = (bot.name || "Your business") + " Assistant";
  $("#wCode").textContent = `<script>
  window.nx7Config = {
    botName: ${JSON.stringify(n)},
    clientId: ${JSON.stringify(user.id)},
    endpoint: "https://nowrqacpfeggidryuygl.supabase.co/functions/v1/nx7-chat"
  };
</script>
<script src="${new URL("nx7-widget.js", location.href).href}" defer></script>`;
  $("#wPrevName").textContent = n;
  $("#wLau").innerHTML = window.NX7_LOGO || "";
}
$("#wCopy").addEventListener("click", () => {
  const mark = () => { bot.meta = Object.assign({}, bot.meta, { copied: true }); db.saveBot(bot); };
  if (navigator.clipboard) navigator.clipboard.writeText($("#wCode").textContent).then(() => { toast("Code copied. Paste it on your website."); mark(); }, () => toast("Select the code and copy it."));
  else toast("Select the code and copy it.");
});

/* ---------- leads ---------- */
function renderLeads() {
  if (!live) {
    const L = [["Andrea Reyes", "Messenger", "2 units cleaning", "Booked Sat 2 PM", "Hot"], ["Mark Torres", "Instagram", "Office install", "Site visit", "Hot"], ["Jessa Lim", "WhatsApp", "Repair visit", "Booked Mon 9 AM", "Warm"], ["Paolo Dizon", "Website", "Leak check", "Handed to you", "Warm"]];
    $("#leadsBox").innerHTML = `<div style="overflow-x:auto"><table class="ltab"><thead><tr><th>Name</th><th>Channel</th><th>Need</th><th>Status</th><th>Score</th></tr></thead><tbody>${L.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="sample" style="margin-top:12px">Sample leads for the demo.</p>`;
  } else $("#leadsBox").innerHTML = `<div class="empty"><i class="fa-regular fa-address-book"></i><b>No leads yet</b><p>Leads appear here as soon as your bot is live and customers start chatting.</p><a class="btn o" href="#overview">See what's left to go live</a></div>`;
}

/* ---------- billing: QR payments (GCash / bank), checked and approved by Joshua in Admin ---------- */
// Prices in pesos for QR payments (monthly). Yearly = 10 months. 0 = not set yet, so the USD price shows.
const PAY = {
  php: { starter: 0, growth: 0, pro: 0 },
  card: false,          // true once PayMongo is connected (Supabase function nx7-checkout): checkout that turns the plan on by itself
  cardLabel: "Pay instantly with QR Ph", cardSub: "Secure checkout by PayMongo. Any bank or e-wallet app. Your plan turns on by itself.",
  methods: [
    { id: "gcash", n: "GCash", ic: "fa-solid fa-wallet", qr: "assets/img/pay-gcash.png", name: "Joshua M.", tip: "Scan with GCash, Maya or any bank app",
      emv: "00020101021127830012com.p2pqrpay0111GXCHPHM2XXX02089996440303152170200000006560417DWQM4TK3JDO7JOQYB5204601653036085802PH5909JO***A M.6014San Roque (Pob6104123463041F07" },
    { id: "bank", n: "BPI", ic: "fa-solid fa-building-columns", qr: "assets/img/pay-bank.png", name: "Joshua Mendoza", tip: "Scan with any bank or e-wallet app (InstaPay QR Ph)",
      emv: "00020101021127610012com.p2pqrpay0111BOPIPHMMXXX0208999644030414000040595086315204601653036085802PH5906Joshua6011Makati City6304A20E" },
    { id: "wise", n: "Wise", ic: "fa-solid fa-globe", wise: true, link: "https://wise.com/pay/me/joshuam4970", tag: "@joshuam4970", name: "Joshua Mendoza", tip: "Pay from anywhere, in your own currency" }
  ]
};
/* QR Ph with the amount filled in: same account, plus the amount (tag 54), new checksum */
function emvWithAmount(emv, amount) {
  const tl = []; let i = 0;
  while (i + 4 <= emv.length) { const t = emv.slice(i, i + 2), l = +emv.slice(i + 2, i + 4); tl.push([t, emv.slice(i + 4, i + 4 + l)]); i += 4 + l; }
  const m = new Map(tl.filter(x => x[0] !== "63")); m.set("01", "12"); m.set("54", Number(amount).toFixed(2));
  let out = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([t, v]) => t + String(v.length).padStart(2, "0") + v).join("") + "6304";
  let c = 0xFFFF; for (const ch of out) { c ^= ch.charCodeAt(0) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
  return out + c.toString(16).toUpperCase().padStart(4, "0");
}
let qrLib = null;
const loadQr = () => qrLib || (qrLib = new Promise((ok, no) => { if (window.qrcode) return ok(window.qrcode); const sc = document.createElement("script"); sc.src = "assets/vendor/qrcode.js"; sc.onload = () => ok(window.qrcode); sc.onerror = no; document.head.appendChild(sc); }));
async function drawQr(cv, text) {
  const q = (await loadQr())(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), pad = 4, px = 8, size = (n + pad * 2) * px, g = cv.getContext("2d");
  cv.width = cv.height = size; g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.fillStyle = "#0b0b14";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + pad) * px, (r + pad) * px, px, px);
}
let yearly = false, payState = null;
/* currencies: prices are in USD; other currencies use today's exchange rate */
const CURS = ["USD", "PHP", "AUD", "SGD", "EUR", "GBP", "CAD", "NZD", "AED", "JPY"];
let FX = null, showCur = ls.get("nx7_cur") || (/Manila/.test((Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "") ? "PHP" : "USD");
async function loadFx() {
  const c = ls.get("nx7_fx");
  if (c && Date.now() - c.t < 6 * 36e5) { FX = c; return; }
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD"), j = await r.json();
    if (j && j.result === "success" && j.rates && j.rates.PHP) { FX = { t: Date.now(), rates: j.rates }; ls.set("nx7_fx", FX); }
  } catch (e) { if (c) FX = c; }
}
const rate = c => c === "USD" ? 1 : (FX && FX.rates[c]) || 0;
const whole = c => c === "PHP" || c === "JPY";
const money = (v, c) => new Intl.NumberFormat("en", { style: "currency", currency: c, maximumFractionDigits: whole(c) ? 0 : 2, minimumFractionDigits: whole(c) || Number.isInteger(v) ? 0 : 2 }).format(v);
const conv = (usd, c) => { const r = rate(c); if (!r) return null; const v = usd * r; return whole(c) ? Math.ceil(v) : Math.ceil(v * 100) / 100; };
const peso = n => "₱" + Number(n).toLocaleString("en-PH");
const priceFor = (S) => S.m && S.m.wise ? { txt: "$" + (S.yr ? S.p.m * 10 : S.p.m), amt: S.yr ? S.p.m * 10 : S.p.m, cur: "USD", usd: S.yr ? S.p.m * 10 : S.p.m } : priceOf(S.p, S.yr);
const priceOf = (p, yr) => {
  const usd = yr ? p.m * 10 : p.m, fixed = PAY.php[p.id] ? (yr ? PAY.php[p.id] * 10 : PAY.php[p.id]) : 0, php = fixed || conv(usd, "PHP");
  return php ? { txt: peso(php), amt: php, cur: "PHP", usd, approx: !fixed } : { txt: "$" + usd, amt: usd, cur: "USD", usd };
};
const dateL = d => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
function renderBilling() {
  const pick = ls.get("nx7_plan_pick") || localStorage.getItem("nx7_plan_pick");
  const pend = reqs.find(r => r.kind === "payment" && r.status === "open"), rej = reqs.find(r => r.kind === "payment" && r.status === "rejected");
  const paid = acct.plan !== "trial" && acct.plan !== "paused";
  let line = acct.plan === "trial" ? `Free trial · ${daysLeft()} days left` : `${planName()} plan · ${acct.paid_until ? "paid until " + dateL(acct.paid_until) : "active"}`;
  if (pend) line += ` · ${(PLANS.find(p => p.id === pend.payload.plan) || {}).n || ""} payment submitted, we're checking it`;
  else if (rej && (!paid || Date.parse(rej.created_at) > Date.parse(acct.paid_until || 0) - 40 * DAY)) line += " · We couldn't match your last payment. Check the reference number and try again, or reply to our email.";
  $("#curPlan").textContent = line;
  const sel = $("#curSel"); if (sel && !sel.options.length) sel.innerHTML = CURS.map(c => `<option value="${c}">${c}</option>`).join("");
  if (sel) sel.value = showCur;
  const fxn = $("#fxNote");
  if (fxn) fxn.textContent = showCur === "USD" ? "Prices are in US dollars." : rate(showCur) ? `Shown in ${showCur} at today's rate ($1 = ${new Intl.NumberFormat("en", { style: "currency", currency: showCur, maximumFractionDigits: 2 }).format(rate(showCur))}). Plans are priced in USD${showCur === "PHP" ? "; pay the peso amount by QR" : ""}.` : "Couldn't load today's rates, so prices show in US dollars.";
  $("#aPlans").innerHTML = PLANS.map(x => {
    const per = yearly ? x.m * 10 / 12 : x.m, cur = acct.plan === x.id, pr = priceOf(x, yearly), isPend = pend && pend.payload.plan === x.id;
    const label = isPend ? "Payment under review" : cur ? "Pay for the next " + (yearly ? "year" : "month") : "Choose " + x.n;
    const loc = showCur !== "USD" && conv(per, showCur) != null, total = yearly ? x.m * 10 : x.m, usdM = Number.isInteger(per) ? per : per.toFixed(2);
    const big = loc ? money(conv(per, showCur), showCur) : "$" + usdM;
    const bill = loc ? `${yearly ? "Billed " + money(conv(total, showCur), showCur) + " yearly" : "Billed monthly"} · $${usdM} USD a month` : (yearly ? `Billed $${total} yearly` : "Billed monthly");
    return `<div class="pc${x.hl ? " hl" : ""}"><div class="nm">${x.n}${cur ? "<em>Your plan</em>" : pick === x.id ? "<em>Your pick</em>" : x.hl ? "<em>Most popular</em>" : ""}</div><div class="pr">${loc ? '<span class="approx">≈</span>' : ""}${big}<small> / month</small></div><p class="bill">${bill}</p><ul>${x.f.slice(0, 5).map(f => `<li>${f}</li>`).join("")}</ul><button type="button" class="btn${x.hl ? "" : " o"}" data-plan="${x.id}" ${isPend ? "disabled" : ""}>${label}</button></div>`;
  }).join("");
}
$("#aBilling").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; yearly = b.dataset.b === "y"; $$("#aBilling button").forEach(x => x.setAttribute("aria-pressed", x === b)); renderBilling(); });
document.addEventListener("change", e => { if (e.target.id === "curSel") { showCur = e.target.value; ls.set("nx7_cur", showCur); renderBilling(); } });
$("#aPlans").addEventListener("click", e => { const b = e.target.closest("[data-plan]"); if (!b || b.disabled) return; openPay(PLANS.find(x => x.id === b.dataset.plan)); });

function openPay(p) {
  payState = { p, yr: yearly, m: PAY.methods.find(x => x.id === (/Manila/.test((Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "") ? "gcash" : "wise")) || PAY.methods[0], step: 1, last: document.activeElement, amtQr: priceOf(p, yearly).cur === "PHP" };
  $("#payBk").hidden = false; $("#pay").hidden = false; requestAnimationFrame(() => { $("#payBk").classList.add("on"); $("#pay").classList.add("on"); });
  document.body.style.overflow = "hidden"; payRender();
}
function closePay() {
  $("#payBk").classList.remove("on"); $("#pay").classList.remove("on"); document.body.style.overflow = "";
  setTimeout(() => { $("#payBk").hidden = true; $("#pay").hidden = true; }, 250);
  if (payState && payState.last) payState.last.focus(); payState = null;
}
function payRender() {
  const S = payState, pr = priceFor(S), m = S.m, body = $("#payBody");
  const head = `<div class="pay-hd"><span class="pay-kick">${S.p.n} · ${S.yr ? "yearly" : "monthly"}</span><h3 id="payT">${S.step === 3 ? "Payment sent for checking" : m.wise ? "Pay with Wise" : "Pay with QR"}</h3></div>`;
  if (S.step === 1) {
    body.innerHTML = head + `<div class="pay-amt"><small>Amount to pay</small><b>${pr.txt}${m.wise ? " USD" : ""}</b>${m.wise ? "<span>Wise shows this in your own currency and converts it for you.</span>" : pr.cur === "USD" ? "<span>Send the peso amount at today's rate, or reply to our email for the exact amount.</span>" : pr.approx ? `<span>= $${pr.usd} USD at today's rate ($1 = ₱${rate("PHP").toFixed(2)}). Please pay exactly ${pr.txt}.</span>` : ""}<button type="button" class="lnk2" id="payCopy"><i class="fa-regular fa-copy"></i> Copy amount</button></div>
      ${PAY.card ? `<button type="button" class="btn pay-card" id="payCard"><i class="fa-solid fa-bolt"></i> ${PAY.cardLabel}</button><small class="pay-sub">${PAY.cardSub}</small><div class="ordiv">or pay us directly, we confirm within hours</div>` : ""}
      <div class="pay-seg" role="tablist">${PAY.methods.map(x => `<button type="button" role="tab" data-m="${x.id}" aria-selected="${x === m}"><i class="${x.ic}"></i>${x.n}</button>`).join("")}</div>
      ${m.wise ? `<div class="pay-qr pay-wise"><span class="pay-wl"><i class="fa-solid fa-globe"></i></span><b>${esc(m.name)} · Wise</b><small>${m.tip}. No fee from us.</small>
        <a class="btn" href="${m.link}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Pay ${pr.txt} with Wise</a><small>Already on Wise? Send to <b>${m.tag}</b></small></div>
      <ol class="pay-steps"><li>Tap <b>Pay with Wise</b>. It opens Wise in a new tab.</li><li>Enter <b>${pr.txt} USD</b> (Wise shows it in your currency) and pay by card or bank.</li><li>Copy the transfer ID from your Wise receipt.</li><li>Come back here and tap <b>I've paid</b>.</li></ol>` : ""}
      ${m.wise ? "" : `      <div class="pay-qr">${S.amtQr ? `<canvas id="payCv" role="img" aria-label="${m.n} QR code with ${pr.txt} filled in"></canvas><span class="pay-tag"><i class="fa-solid fa-check"></i> ${pr.txt} already filled in</span>` : `<img src="${m.qr}" alt="${m.n} QR code for paying nx7" id="payImg">`}
        <b>${esc(m.name)} · ${m.n}</b><small>${m.tip}</small>
        <div class="pay-links"><button type="button" class="lnk2" id="paySave"><i class="fa-solid fa-download"></i> Save QR image</button>${pr.cur === "PHP" ? `<button type="button" class="lnk2" id="payPlain">${S.amtQr ? "Use the plain QR" : "Use the QR with the amount"}</button>` : ""}</div></div>
      <ol class="pay-steps"><li>Open GCash, Maya or your bank app and tap <b>Scan QR</b> or <b>Pay QR</b>.</li><li>Scan this code. On your phone? Tap <b>Save QR image</b>, then choose <b>Upload QR</b> in your app.</li><li>${S.amtQr ? `Check that it says <b>${pr.txt}</b>, then pay.` : `Enter exactly <b>${pr.txt}</b> and pay.`}</li><li>Come back here and tap <b>I've paid</b>.</li></ol>`}
      <button type="button" class="btn pay-go" id="payNext">I've paid</button>`;
    if (S.amtQr && !m.wise) drawQr($("#payCv"), emvWithAmount(m.emv, pr.amt)).catch(() => { S.amtQr = false; payRender(); });
  } else if (S.step === 2) {
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    body.innerHTML = head + `<form class="frm pay-f" id="payForm" novalidate>
      <p class="m2" style="margin:0">Tell us about your ${pr.txt} ${m.n} payment so we can find it.</p>
      <label>${m.wise ? "Wise transfer ID" : "Reference number"} <small>(from your receipt)</small><input id="payRef" required maxlength="60" autocomplete="off" placeholder="e.g. 9012 345 678901"></label>
      <div class="frow"><label>Date paid<input id="payDate" type="date" value="${today}" max="${today}" required></label><label>Paid from <small>(name on the account)</small><input id="payWho" maxlength="80" placeholder="${esc(user.name || "")}"></label></div>
      <label>Screenshot of the receipt <small>(recommended)</small><input id="payFile" type="file" accept="image/*"></label>
      <p class="pay-err" id="payErr" role="alert" hidden></p>
      <div class="pay-row"><button type="button" class="lnk2" id="payBack"><i class="fa-solid fa-arrow-left"></i> Back to QR</button><button type="submit" class="btn" id="paySend">Submit payment</button></div></form>`;
    $("#payRef").focus();
  } else {
    body.innerHTML = head + `<div class="pay-done"><span><i class="fa-solid fa-check"></i></span><p>Thanks! We got your payment details for <b>${pr.txt}</b>. We'll check it and switch on your <b>${S.p.n}</b> plan, usually within a few hours and always within 24 hours. You'll see it here once it's active.</p><button type="button" class="btn" id="payOk">Done</button></div>`;
    $("#payOk").focus();
  }
}
$("#pay").addEventListener("click", e => {
  const S = payState; if (!S) return;
  const mb = e.target.closest("[data-m]"); if (mb) { S.m = PAY.methods.find(x => x.id === mb.dataset.m); payRender(); return; }
  if (e.target.closest("#payX") || e.target.closest("#payOk")) return closePay();
  if (e.target.closest("#payNext")) { S.step = 2; payRender(); return; }
  if (e.target.closest("#payBack")) { S.step = 1; payRender(); return; }
  if (e.target.closest("#payPlain")) { S.amtQr = !S.amtQr; payRender(); return; }
  if (e.target.closest("#paySave")) {
    const a = document.createElement("a"); a.download = `nx7-${S.p.id}-${S.m.id}-qr.png`;
    a.href = S.amtQr && $("#payCv") ? $("#payCv").toDataURL("image/png") : S.m.qr; document.body.appendChild(a); a.click(); a.remove(); toast("QR saved. Open your app and choose Upload QR."); return;
  }
  if (e.target.closest("#payCard")) return cardCheckout(e.target.closest("#payCard"));
  if (e.target.closest("#payCopy")) { const pr = priceFor(S); navigator.clipboard && navigator.clipboard.writeText(String(pr.amt)).then(() => toast("Amount copied: " + pr.amt), () => {}); }
});
$("#payBk").addEventListener("click", closePay);
async function cardCheckout(btn) {
  const S = payState; if (!live) { toast("Demo: card checkout opens here once PayMongo is connected."); return; }
  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Opening secure checkout…';
  try {
    const { data, error } = await sb.functions.invoke("nx7-checkout", { body: { plan: S.p.id, billing: S.yr ? "yearly" : "monthly" } });
    if (error || !data || !data.url) throw error || new Error("no url");
    location.href = data.url;
  } catch (e) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-bolt"></i> ' + PAY.cardLabel; toast("Instant checkout isn't available right now. Please use the QR below."); }
}
/* back from PayMongo: wait for the plan to switch on */
async function afterCheckout() {
  const q = new URLSearchParams(location.search); if (!q.has("paid") && !q.has("cancelled")) return;
  history.replaceState(null, "", location.pathname + "#billing");
  if (q.has("cancelled")) { toast("Checkout cancelled. Nothing was charged."); return; }
  toast("Payment received. Turning on your plan…");
  const before = acct.paid_until;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 3000));
    try { const a = await db.account(); if (a && a.paid_until !== before) { acct = a; renderBilling(); renderOverview && renderOverview(); toast(`${planName()} is on. Thank you!`); return; } } catch (e) {}
  }
  toast("We got your payment. Your plan will show here within a few minutes.");
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && payState) closePay(); });
$("#pay").addEventListener("submit", async e => {
  e.preventDefault(); const S = payState; if (!S) return;
  const ref = $("#payRef").value.trim(), date = $("#payDate").value, file = $("#payFile").files[0], err = $("#payErr");
  const fail = m => { err.textContent = m; err.hidden = false; $("#paySend").disabled = false; $("#paySend").textContent = "Submit payment"; };
  if (ref.length < 4) { $("#payRef").focus(); return fail("Add the reference number from your receipt."); }
  if (file && file.size > 5 * 1048576) return fail("That screenshot is over 5 MB. Try a smaller one.");
  err.hidden = true; $("#paySend").disabled = true; $("#paySend").textContent = "Sending…";
  const pr = priceFor(S);
  const payload = { plan: S.p.id, billing: S.yr ? "yearly" : "monthly", method: S.m.id, amount: pr.amt, currency: pr.cur, usd: pr.usd, fx: pr.cur === "PHP" && pr.approx ? +rate("PHP").toFixed(4) : null, ref, paid_on: date, payer: $("#payWho").value.trim() || null, proof: null };
  if (file && live) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
    const path = `${user.id}/${Date.now()}.${ext}`;
    const up = await sb.storage.from("nx7-proofs").upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
    if (up.error) return fail("Couldn't upload the screenshot. Try again, or submit without it.");
    payload.proof = path;
  }
  if (!(await db.addReq("payment", payload))) return fail("Couldn't send. Check your connection and try again.");
  if (window.NX7_LEAD_URL && live) fetch(window.NX7_LEAD_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(Object.assign({ source: "nx7-payment", name: user.name, email: user.email || "", phone: user.phone || "", page: location.href, screenshot: !!payload.proof }, payload)) }).catch(() => {});
  S.step = 3; payRender(); renderBilling();
});

/* ---------- settings ---------- */
$("#exportBtn").addEventListener("click", () => {
  const data = JSON.stringify({ account: acct, bot, requests: reqs }, null, 2);
  if (navigator.clipboard) navigator.clipboard.writeText(data).then(() => toast("Your data is copied as JSON."), () => toast("Copy isn't allowed here."));
});
$("#delBtn").addEventListener("click", async () => { if (await db.addReq("delete", { email: user.email })) toast(live ? "Deletion requested. We'll confirm by email within 2 working days." : "Demo: deletion request saved in this browser."); });
[$("#signOut"), $("#signOut2")].forEach(b => b.addEventListener("click", () => A.signOut()));

/* ---------- boot ---------- */
(async function boot() {
  $("#appLogo").innerHTML = (window.NX7_LOGO || "") + "nx7";
  user = await A.getUser();
  if (!user) { const q = new URLSearchParams(location.search).get("connect"); if (q) try { localStorage.setItem("nx7_next_connect", JSON.stringify({ q, t: Date.now() })); } catch (e) {} location.replace("login.html"); return; }
  // came from the admin page before signing in? go back there
  try { const nx = sessionStorage.getItem("nx7_next"); if (nx) { sessionStorage.removeItem("nx7_next"); if (/^[a-z-]+\.html$/.test(nx)) { location.replace(nx); return; } } } catch (e) {}
  $("#demoBar").hidden = live;
  $("#meName").textContent = user.name; $("#meMail").textContent = user.email || user.phone || "";
  { const h = new Date().getHours(), first = String(user.name || "").split(" ")[0]; $("#hello").textContent = (h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening") + (first && first !== "…" ? ", " + first : ""); }
  $("#sName").value = user.name; $("#sMail").value = user.email || user.phone || "";
  const ava = $("#meAva");
  if (user.avatar) { const img = document.createElement("img"); img.src = user.avatar; img.alt = ""; img.referrerPolicy = "no-referrer"; ava.replaceWith(img); }
  else ava.textContent = (user.name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  try { [acct, bot, reqs] = await Promise.all([db.account(), db.bot(), db.reqs()]); }
  catch (e) { toast("Couldn't load your data. Check the Supabase setup."); acct = { plan: "trial", trial_ends_at: new Date(Date.now() + 14 * DAY).toISOString(), channels: {} }; bot = { faqs: [], meta: {} }; reqs = []; }
  bot.meta = bot.meta || {};
  fillForm(); tcReset(); renderPill();
  trackVisit(); adminLink(); afterCheckout();
  loadFx().then(() => { if (location.hash === "#billing") renderBilling(); });
  // Signed in from nx7 Hire (practice.html)? Go back there.
  try { const nx = JSON.parse(localStorage.getItem("nx7_next") || "null"); localStorage.removeItem("nx7_next"); if (nx && /^[a-z-]+\.html$/.test(nx.to) && Date.now() - nx.t < 3600e3) { location.replace(nx.to); return; } } catch (e) {}
  show(location.hash.slice(1) || "overview");
  // A link from Joshua like app.html?connect=messenger#channels opens that channel's steps straight away.
  let cx = new URLSearchParams(location.search).get("connect");
  try { const k = JSON.parse(localStorage.getItem("nx7_next_connect") || "null"); localStorage.removeItem("nx7_next_connect"); if (!cx && k && Date.now() - k.t < 3600e3) cx = k.q; } catch (e) {}
  if (cx && CONNECT[cx]) { if (location.hash !== "#channels") location.hash = "channels"; setTimeout(() => openConnect(cx), 350); history.replaceState(null, "", location.pathname + "#channels"); }
})();
}
