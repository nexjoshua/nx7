/* nx7 admin dashboard. Reads every client through the admin rules in supabase/admin.sql.
   Only emails listed in the nx7_admins table get data; everyone else sees "Admins only". */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 864e5;
const A = window.NX7Auth, sb = A.client, live = A.live;
const PRICE = { starter: 19, growth: 39, pro: 79 };
const LIMIT = { trial: 300, starter: 1000, growth: 3000, pro: 10000, paused: 0 };
const PLAN_N = { trial: "Free trial", starter: "Starter", growth: "Growth", pro: "Pro", paused: "Paused" };
const CH = [["messenger", "fa-brands fa-facebook-messenger", "Messenger", "c-ms"], ["instagram", "fa-brands fa-instagram", "Instagram", "c-ig"], ["whatsapp", "fa-brands fa-whatsapp", "WhatsApp", "c-wa"], ["website", "fa-solid fa-globe", "Website", "c-wb"]];
const REQ_N = { channel: "Channel request", plan: "Plan request", golive: "Go-live request", delete: "Delete account", payment: "Payment to check" };
const VIEWS = { overview: "Overview", clients: "Clients", requests: "Requests", logins: "Logins" };
const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 3200); };
const monthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1)).toISOString().slice(0, 10); };
const initials = n => String(n || "?").split(/[\s@.]+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase();
const ago = iso => {
  if (!iso) return "Never";
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return "Just now"; if (s < 3600) return Math.floor(s / 60) + " min ago"; if (s < 86400) return Math.floor(s / 3600) + " h ago";
  if (s < 86400 * 7) return Math.floor(s / 86400) + " d ago";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};
const dateS = iso => iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const daysLeft = a => Math.ceil((Date.parse(a.trial_ends_at) - Date.now()) / DAY);
function status(a) {
  if (a.plan === "paused") return ["Paused", "off"];
  if (a.plan === "trial") { const d = daysLeft(a); return d <= 0 ? ["Trial ended", "warn"] : [`Trial · ${d} day${d === 1 ? "" : "s"} left`, d <= 3 ? "warn" : "trial"]; }
  if (a.paid_until && Date.parse(a.paid_until) < Date.now()) return [PLAN_N[a.plan] + " · payment due", "warn"];
  return [PLAN_N[a.plan] + " · $" + PRICE[a.plan] + "/mo", "paid"];
}

/* ---------- data ---------- */
let me, accts = [], bots = {}, reqs = [], usage = {}, logins = [], cur = null, rFilter = "open";
const LS = "nx7_demo_admin";
function demoData() {
  const names = [["Maria Santos", "Bloom Dental Studio", "Dental clinic"], ["James Carter", "CoolPro Aircon", "Aircon and HVAC"], ["Aisha Rahman", "Glow Hair Salon", "Salon and spa"], ["Daniel Reyes", "Casa Lola Grill", "Restaurant"], ["Emma Wilson", "Northside Realty", "Real estate"], ["Liam Cruz", "PeakFit Gym", "Gym and fitness"], ["Sofia Tan", "Little Steps Tutoring", "School and tutoring"], ["Noah Garcia", "RoofRight Co.", "Roofing"], ["Mia Lopez", "Threadline Shop", "Online shop"], ["Ethan Lim", "AutoCare Hub", "Car services"]];
  const plans = ["growth", "trial", "starter", "trial", "pro", "trial", "paused", "trial", "starter", "trial"];
  const now = Date.now(), A0 = [], B = {}, U = {}, L = [], R = [];
  names.forEach((n, i) => {
    const id = "demo-" + i, created = new Date(now - (i * 3 + 1) * DAY - i * 3600e3).toISOString();
    const trialEnd = new Date(Date.parse(created) + 14 * DAY - (i === 9 ? 20 * DAY : 0)).toISOString();
    const ch = {}; if (plans[i] !== "trial") { ch.messenger = "on"; if (i % 2 === 0) ch.instagram = "on"; if (plans[i] === "pro") ch.whatsapp = "on"; ch.website = "on"; }
    const email = n[0].toLowerCase().split(" ")[0] + "@" + n[1].toLowerCase().replace(/[^a-z]/g, "").slice(0, 12) + ".example";
    A0.push({ user_id: id, email, name: n[0], plan: plans[i], trial_ends_at: trialEnd, channels: ch, created_at: created, last_seen: new Date(now - (i * 5 + 1) * 3600e3).toISOString(), login_count: 12 - i, provider: i % 3 === 0 ? "facebook" : "google", bot_on: plans[i] !== "paused", notes: i === 0 ? "Wants Viber later. Invoice paid via Wise." : "" });
    B[id] = { data: { name: n[1], industry: n[2], hours: "Mon to Sat, 9 AM to 6 PM", location: "Metro area", services: "Main service: from $25\nPremium service: from $60", faqs: [{ q: "Do you take card?", a: "Yes." }, { q: "Where are you?", a: "Downtown." }], tone: "friendly" }, updated_at: created };
    U[id] = plans[i] === "trial" ? 40 + i * 13 : plans[i] === "paused" ? 0 : 300 + i * 90;
    for (let k = 0; k < Math.max(1, 6 - (i >> 1)); k++) L.push({ id: L.length + 1, user_id: id, at: new Date(now - (k * 2.5 + i * 0.7) * DAY - i * 1800e3).toISOString(), provider: A0[i].provider, device: ["Mac · Chrome", "iPhone · Safari", "Android · Chrome", "Windows · Edge"][(i + k) % 4] });
  });
  R.push({ id: 1, user_id: "demo-1", kind: "channel", payload: { channel: "messenger", value: "https://facebook.com/coolproaircon" }, status: "open", created_at: new Date(now - 5 * 3600e3).toISOString() });
  R.push({ id: 2, user_id: "demo-3", kind: "plan", payload: { plan: "growth", billing: "monthly" }, status: "open", created_at: new Date(now - 26 * 3600e3).toISOString() });
  R.push({ id: 3, user_id: "demo-5", kind: "golive", payload: {}, status: "open", created_at: new Date(now - 2 * DAY).toISOString() });
  R.push({ id: 5, user_id: "demo-1", kind: "payment", payload: { plan: "growth", billing: "monthly", method: "gcash", amount: 1999, currency: "PHP", ref: "9012345678901", paid_on: new Date(now).toISOString().slice(0, 10), payer: "Marco R." }, status: "open", created_at: new Date(now - 40 * 60e3).toISOString() });
  R.push({ id: 4, user_id: "demo-0", kind: "channel", payload: { channel: "instagram", value: "@bloomdental" }, status: "done", created_at: new Date(now - 6 * DAY).toISOString() });
  L.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return { accts: A0, bots: B, usage: U, logins: L, reqs: R };
}
function demoLoad() { let d = null; try { d = JSON.parse(localStorage.getItem(LS)); } catch (e) {} if (!d) { d = demoData(); demoSave(d); } return d; }
function demoSave(d) { try { localStorage.setItem(LS, JSON.stringify(d || { accts, bots, usage, logins, reqs })); } catch (e) {} }

async function load() {
  if (!live) { ({ accts, bots, usage, logins, reqs } = demoLoad()); return; }
  const [a, b, r, u, l] = await Promise.all([
    sb.from("nx7_accounts").select("*").order("created_at", { ascending: false }),
    sb.from("nx7_bots").select("user_id,data,updated_at"),
    sb.from("nx7_requests").select("*").order("created_at", { ascending: false }).limit(500),
    sb.from("nx7_usage").select("user_id,replies").eq("month", monthStart()),
    sb.from("nx7_logins").select("*").order("at", { ascending: false }).limit(400)
  ]);
  const err = [a, b, r, u, l].find(x => x.error);
  if (err) throw err.error;
  accts = a.data || []; reqs = r.data || []; logins = l.data || [];
  bots = {}; (b.data || []).forEach(x => bots[x.user_id] = x);
  usage = {}; (u.data || []).forEach(x => usage[x.user_id] = x.replies);
}
async function patchAcct(id, patch) {
  const a = accts.find(x => x.user_id === id); if (!a) return false;
  if (!live) { Object.assign(a, patch); demoSave(); return true; }
  const { data, error } = await sb.from("nx7_accounts").update(patch).eq("user_id", id).select().single();
  if (error || !data) { toast("Couldn't save: " + ((error && error.message) || "no access")); return false; }
  Object.assign(a, data); return true;
}
async function setReq(id, st) {
  const r = reqs.find(x => x.id === id); if (!r) return false;
  if (!live) { r.status = st; demoSave(); return true; }
  const { error } = await sb.from("nx7_requests").update({ status: st }).eq("id", id);
  if (error) { toast("Couldn't update the request."); return false; }
  r.status = st; return true;
}
const byId = id => accts.find(a => a.user_id === id) || { name: "Deleted user", email: "" };
const bizName = id => (bots[id] && bots[id].data && bots[id].data.name) || "";

/* ---------- views ---------- */
function show(view) {
  if (!VIEWS[view]) view = "overview";
  $$(".view").forEach(v => v.hidden = v.id !== "v-" + view);
  $$(".side a.it, .btab a").forEach(a => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + view));
  $("#vTitle").textContent = VIEWS[view];
  $("#app").classList.remove("nav");
  ({ overview: renderOverview, clients: renderClients, requests: renderReqs, logins: renderLogins })[view]();
  scrollTo(0, 0);
}
function counts() {
  $("#cntClients").textContent = accts.length || "";
  const o = reqs.filter(r => r.status === "open").length; $("#cntReqs").textContent = o || "";
}
function renderOverview() {
  const now = Date.now(), trials = accts.filter(a => a.plan === "trial" && daysLeft(a) > 0), paid = accts.filter(a => PRICE[a.plan]);
  const mrr = paid.reduce((s, a) => s + PRICE[a.plan], 0), newWeek = accts.filter(a => now - Date.parse(a.created_at) < 7 * DAY).length;
  const replies = Object.values(usage).reduce((s, v) => s + (v || 0), 0), activeToday = accts.filter(a => a.last_seen && now - Date.parse(a.last_seen) < DAY).length;
  const K = [["users", "Clients", accts.length, `${newWeek} new this week`], ["hourglass-half", "On free trial", trials.length, `${accts.filter(a => a.plan === "trial" && daysLeft(a) <= 0).length} trials ended`], ["sack-dollar", "Est. monthly revenue", "$" + mrr.toLocaleString(), `${paid.length} paying client${paid.length === 1 ? "" : "s"}`], ["comments", "AI replies this month", replies.toLocaleString(), `${activeToday} client${activeToday === 1 ? "" : "s"} active today`]];
  $("#kpis").innerHTML = K.map((k, i) => `<div class="cardx stat" style="--k:${i}"><span class="si"><i class="fa-solid fa-${k[0]}"></i></span><b>${esc(k[2])}</b><span>${k[1]}</span><small class="kd">${esc(k[3])}</small></div>`).join("");
  // chart: 30 days of sign-ups (bars) and logins (dots)
  const days = [...Array(30)].map((_, i) => { const d = new Date(now - (29 - i) * DAY); d.setHours(0, 0, 0, 0); return d; });
  const key = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const su = {}, li = {}; accts.forEach(a => { const k = key(a.created_at); su[k] = (su[k] || 0) + 1; }); logins.forEach(l => { const k = key(l.at); li[k] = (li[k] || 0) + 1; });
  const mx = Math.max(1, ...days.map(d => Math.max(su[d.getTime()] || 0, li[d.getTime()] || 0)));
  $("#chart").innerHTML = days.map(d => { const s = su[d.getTime()] || 0, l = li[d.getTime()] || 0, lab = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `<div class="bc" title="${lab}: ${s} sign-up${s === 1 ? "" : "s"}, ${l} login${l === 1 ? "" : "s"}"><i class="bl" style="height:${l / mx * 100}%"></i><i class="bs" style="height:${s / mx * 100}%"></i></div>`; }).join("") +
    `<div class="bxa"><span>${days[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span><span>Today</span></div>`;
  // attention
  const att = [];
  reqs.filter(r => r.status === "open").slice(0, 5).forEach(r => att.push(`<li><span class="aic rq"><i class="fa-solid fa-inbox"></i></span><div><b>${esc(REQ_N[r.kind] || r.kind)}</b><small>${esc(byId(r.user_id).name || byId(r.user_id).email)} · ${ago(r.created_at)}</small></div><a href="#requests" class="lnk">Open</a></li>`));
  accts.filter(a => a.plan === "trial" && daysLeft(a) > 0 && daysLeft(a) <= 3).forEach(a => att.push(`<li><span class="aic tr"><i class="fa-solid fa-hourglass-end"></i></span><div><b>Trial ends in ${daysLeft(a)} day${daysLeft(a) === 1 ? "" : "s"}</b><small>${esc(a.name || a.email)}</small></div><button type="button" class="lnk" data-open="${esc(a.user_id)}">View</button></li>`));
  accts.filter(a => a.plan === "trial" && daysLeft(a) <= 0 && daysLeft(a) > -14).slice(0, 3).forEach(a => att.push(`<li><span class="aic en"><i class="fa-solid fa-circle-exclamation"></i></span><div><b>Trial ended, no plan yet</b><small>${esc(a.name || a.email)}</small></div><button type="button" class="lnk" data-open="${esc(a.user_id)}">View</button></li>`));
  $("#attention").innerHTML = att.length ? att.join("") : `<li class="none"><i class="fa-solid fa-circle-check"></i>All caught up.</li>`;
  $("#newest").innerHTML = clientRows(accts.slice(0, 5), true);
  counts();
}
function chDots(a) { return `<span class="chd">${CH.map(c => `<i class="${c[1]} ${(a.channels || {})[c[0]] === "on" ? "on " + c[3] : ""}" title="${c[2]}${(a.channels || {})[c[0]] === "on" ? " connected" : ""}"></i>`).join("")}</span>`; }
function avatar(a) { return a.avatar ? `<img class="av" src="${esc(a.avatar)}" alt="" referrerpolicy="no-referrer">` : `<span class="av">${esc(initials(a.name || a.email))}</span>`; }
function clientRows(list, compact) {
  if (!list.length) return `<p class="aempty">No clients yet. They'll appear here as soon as someone signs up.</p>`;
  return `<div class="mini-l">${list.map(a => { const st = status(a); return `<button type="button" class="mrow" data-open="${esc(a.user_id)}">${avatar(a)}<span class="mn"><b>${esc(a.name || a.email)}</b><small>${esc(bizName(a.user_id) || a.email)}</small></span><span class="badge b-${st[1]}">${esc(st[0])}</span><small class="mt">${compact ? "Joined " + ago(a.created_at) : ago(a.last_seen)}</small></button>`; }).join("")}</div>`;
}
function filtered() {
  const q = $("#q").value.trim().toLowerCase(), f = $("#fPlan").value, s = $("#fSort").value;
  let L = accts.filter(a => !q || [a.name, a.email, bizName(a.user_id)].join(" ").toLowerCase().includes(q));
  if (f === "trial") L = L.filter(a => a.plan === "trial" && daysLeft(a) > 0);
  else if (f === "ended") L = L.filter(a => a.plan === "trial" && daysLeft(a) <= 0);
  else if (f === "paid") L = L.filter(a => PRICE[a.plan]);
  else if (f) L = L.filter(a => a.plan === f);
  const t = x => x ? Date.parse(x) : 0;
  L.sort(s === "seen" ? (a, b) => t(b.last_seen) - t(a.last_seen) : s === "replies" ? (a, b) => (usage[b.user_id] || 0) - (usage[a.user_id] || 0) : s === "ending" ? (a, b) => (a.plan === "trial" ? t(a.trial_ends_at) : 9e15) - (b.plan === "trial" ? t(b.trial_ends_at) : 9e15) : (a, b) => t(b.created_at) - t(a.created_at));
  return L;
}
function renderClients() {
  const L = filtered();
  $("#cTable tbody").innerHTML = L.map(a => { const st = status(a), u = usage[a.user_id] || 0, lim = LIMIT[a.plan] || 0;
    return `<tr data-open="${esc(a.user_id)}" tabindex="0"><td data-l="Client"><span class="cl">${avatar(a)}<span><b>${esc(a.name || "No name")}</b><small>${esc(a.email || a.phone || "")}${bizName(a.user_id) ? " · " + esc(bizName(a.user_id)) : ""}</small></span></span></td>
    <td data-l="Plan"><span class="badge b-${st[1]}">${esc(st[0])}</span></td><td data-l="Channels">${chDots(a)}</td>
    <td data-l="AI"><span class="dot ${a.bot_on === false ? "d-off" : "d-on"}"></span>${a.bot_on === false ? "Off" : "On"}</td>
    <td data-l="Replies"><span class="use"><i style="width:${lim ? Math.min(100, u / lim * 100) : 0}%"></i></span>${u.toLocaleString()}${lim ? " / " + lim.toLocaleString() : ""}</td>
    <td data-l="Last seen">${ago(a.last_seen)}</td><td data-l="Joined">${dateS(a.created_at)}</td></tr>`; }).join("");
  $("#cEmpty").hidden = !!L.length; counts();
}
function renderReqs() {
  $$("#rSeg button").forEach(b => b.setAttribute("aria-selected", b.dataset.s === rFilter));
  const L = reqs.filter(r => rFilter === "all" || r.status === rFilter);
  $("#rList").innerHTML = L.length ? L.map(reqItem).join("") : `<p class="aempty">${rFilter === "open" ? "No open requests. Nice." : "Nothing here yet."}</p>`;
  counts();
}
function reqDetail(r) {
  const p = r.payload || {};
  if (r.kind === "channel") { const v = String(p.value || ""), url = /^https?:\/\//.test(v) ? v : p.channel === "instagram" && v ? "https://instagram.com/" + v.replace(/^@/, "") : ""; return `${esc((CH.find(c => c[0] === p.channel) || [0, 0, p.channel])[2])}: ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}`; }
  if (r.kind === "plan") return `${esc(PLAN_N[p.plan] || p.plan)}, billed ${esc(p.billing || "monthly")}`;
  if (r.kind === "payment") {
    const amt = p.currency === "PHP" ? "₱" + Number(p.amount || 0).toLocaleString("en-PH") : "$" + (p.amount || 0);
    return `<b class="pamt">${esc(amt)}</b>${p.usd && p.currency === "PHP" ? ` <small>($${esc(p.usd)} USD${p.fx ? " at ₱" + esc(p.fx) : ""})</small>` : ""} via ${esc(({ bank: "BPI QR", gcash: "GCash", wise: "Wise", card: "card", paymaya: "Maya", qrph: "QR Ph" })[p.method] || p.method || "QR")}${p.auto ? " (PayMongo, automatic)" : ""} for ${esc(PLAN_N[p.plan] || p.plan)} (${esc(p.billing || "monthly")})<br>Ref <b>${esc(p.ref || "—")}</b> · paid ${esc(p.paid_on || "—")}${p.payer ? " · from " + esc(p.payer) : ""}${r.status === "rejected" ? " · <b>rejected</b>" : ""}`;
  }
  if (r.kind === "golive") return "Ready for you to check their bot and switch it on";
  if (r.kind === "delete") return "Delete their account and data, then confirm by email";
  return esc(JSON.stringify(p));
}
/* ---------- channel onboarding: Joshua's checklist for each connect request ---------- */
const OB = {
  messenger: [
    ["Their Page is shared with you", 'Open <a href="https://business.facebook.com/settings/pages" target="_blank" rel="noopener">Business Settings → Accounts → Pages</a>. Their Page should be listed as shared by a partner. If not, ask them to redo step 2.'],
    ["Add the Page to your Meta app", 'In <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com</a> → your app → <b>Messenger → Messenger API Settings</b> → <b>Add or remove Pages</b> → tick their Page.'],
    ["Generate the token and subscribe", "Same screen: click <b>Generate</b> next to their Page and copy the token. Then <b>Add subscriptions</b> → tick <b>messages</b> and <b>messaging_postbacks</b>."],
    ["Save the token in Apps Script", "Ainexbot Lite Apps Script → <b>Project Settings → Script properties</b> → add <code>PAGE_TOKEN_&lt;their Page ID&gt;</code> with the token. The Page ID is the number in their link, or Page → About → Page transparency."],
    ["Switch it on in Ainexbot Admin", "Ainexbot Admin → <b>AI Chatbot</b> → their row: paste the Page ID, tick <b>Live</b>, click <b>Save</b>."],
    ["Test from another account", "Ask a friend (not you, not the client) to message their Page. If the bot answers, it works for everyone. If not, Meta needs App Review first."]],
  instagram: [
    ["Their Instagram is shared with you", 'In <a href="https://business.facebook.com/settings/instagram-account-v2s" target="_blank" rel="noopener">Business Settings → Accounts → Instagram accounts</a>, their account should be listed. It must be linked to their Facebook Page.'],
    ["Connect it in your Meta app", "Your app → <b>Messenger → Instagram settings</b> → add their Instagram account (via their Page) and subscribe to <b>messages</b>."],
    ["Find the Instagram ID", "Business Settings → Instagram accounts → their account: copy the ID number. The Page token from Messenger covers Instagram too."],
    ["Switch it on in Ainexbot Admin", "Ainexbot Admin → <b>AI Chatbot</b> → their row: paste the Instagram ID, tick <b>Live</b>, click <b>Save</b>."],
    ["Test with a DM", "Ask a friend to DM their Instagram. Remind the client that <b>Allow access to messages</b> must stay on."]],
  whatsapp: [
    ["Reply to the client", "Let them know WhatsApp is in early access and that you'll set it up together."],
    ["Add the number in WhatsApp Manager", 'Once your Meta business is verified: <a href="https://business.facebook.com/wa/manage/phone-numbers/" target="_blank" rel="noopener">WhatsApp Manager → Phone numbers → Add</a>, using their display name.'],
    ["Verify the code with them", "They read you the SMS or call code. Then subscribe your app's webhook to messages for that number."],
    ["Test it", "Send a WhatsApp message to their number from another phone."]],
  website: [
    ["Open their website", "Check that the chat bubble appears with their bot's name (not nx7)."],
    ["Ask a test question", "Ask about their prices. The answer should match what they trained."],
    ["Check it in Overview", "Their AI replies count goes up after your test."]]
};
function obHtml(r) {
  const p = r.payload || {}, steps = OB[p.channel]; if (!steps) return "";
  const ck = Array.isArray(p.ck) ? p.ck : [], n = steps.filter((_, i) => ck.includes(i)).length;
  return `<details class="ob" ${r.status === "open" ? "open" : ""}><summary><span class="ob-bar"><i style="width:${Math.round(n / steps.length * 100)}%"></i></span>Your setup checklist · ${n}/${steps.length}</summary>
    <p class="ob-client">${p.steps_done ? '<i class="fa-solid fa-circle-check"></i> Client says they finished their steps.' : '<i class="fa-regular fa-clock"></i> Client sent this before the guided steps, so check they added your Partner access.'}</p>
    <div class="ob-send"><span>Send the client their steps:</span><button type="button" class="btn ghost sm" data-cxmsg="${r.id}"><i class="fa-regular fa-copy"></i>Copy message + link</button><button type="button" class="btn ghost sm" data-cxlink="${esc(p.channel)}"><i class="fa-solid fa-link"></i>Copy link only</button></div>
    <ol>${steps.map((st, i) => `<li><label><input type="checkbox" data-ob="${r.id}" data-i="${i}" ${ck.includes(i) ? "checked" : ""}><span><b>${st[0]}</b><small>${st[1]}</small></span></label></li>`).join("")}</ol>
    ${r.status === "open" ? `<button type="button" class="btn sm" data-golive="${r.id}" ${n < steps.length ? "disabled" : ""}><i class="fa-solid fa-plug-circle-check"></i>Switch ${esc((CH.find(c => c[0] === p.channel) || [0, 0, p.channel])[2])} on and mark done</button>` : ""}</details>`;
}
async function patchReq(id, payload) {
  const r = reqs.find(x => x.id === id); if (!r) return false;
  if (!live) { r.payload = payload; demoSave(); return true; }
  const { error } = await sb.from("nx7_requests").update({ payload }).eq("id", id);
  if (error) { toast("Couldn't save the checklist."); return false; }
  r.payload = payload; return true;
}
document.addEventListener("change", async e => {
  const t = e.target; if (!t.dataset || !t.dataset.ob) return;
  const r = reqs.find(x => x.id === +t.dataset.ob); if (!r) return;
  const i = +t.dataset.i, p = Object.assign({}, r.payload), ck = new Set(Array.isArray(p.ck) ? p.ck : []);
  t.checked ? ck.add(i) : ck.delete(i); p.ck = [...ck].sort((a, b) => a - b);
  if (await patchReq(r.id, p)) { const d = t.closest("details"); const keep = d && d.open; refreshViews(); if (keep) { const nd = document.querySelector(`[data-ob="${r.id}"]`); nd && nd.closest("details") && (nd.closest("details").open = true); } } else t.checked = !t.checked;
});
const CX_LINK = ch => `https://nxsvn.com/app.html?connect=${ch}#channels`;
const CX_MSG = {
  messenger: n => `Hi ${n}! To connect your bot to Facebook Messenger, open this link and follow the 3 short steps (about 3 minutes):\n${CX_LINK("messenger")}\n\nYou'll add nx7 as a Partner on your Page. When you're done, tap "I'm done, notify Joshua" and I'll switch it on. 🙌`,
  instagram: n => `Hi ${n}! To connect your bot to Instagram DMs, open this link and follow the 4 short steps (about 4 minutes):\n${CX_LINK("instagram")}\n\nThe key one: in Instagram, turn on "Allow access to messages". When you're done, tap "I'm done, notify Joshua" and I'll switch it on. 🙌`,
  whatsapp: n => `Hi ${n}! WhatsApp is in early access. Here's what you'll need (a number that isn't active in the WhatsApp app):\n${CX_LINK("whatsapp")}\n\nI'll message you to set it up together.`,
  website: n => `Hi ${n}! Here's how to add your chat to your website (about 2 minutes):\n${CX_LINK("website")}\n\nTap "I'm done, notify Joshua" when it's on your site and I'll check it.`
};
function copyText(t, ok) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(ok), () => prompt("Copy this:", t)); }
document.addEventListener("click", e => {
  const m = e.target.closest("[data-cxmsg]");
  if (m) { const r = reqs.find(x => x.id === +m.dataset.cxmsg); if (!r) return; const a = byId(r.user_id), first = String(a.name || "").trim().split(/\s+/)[0] || "there"; copyText((CX_MSG[r.payload.channel] || CX_MSG.website)(first), "Message copied. Paste it in Messenger, WhatsApp or email."); return; }
  const l = e.target.closest("[data-cxlink]"); if (l) copyText(CX_LINK(l.dataset.cxlink), "Link copied.");
});

async function goLive(id) {
  const r = reqs.find(x => x.id === id); if (!r) return;
  const a = accts.find(x => x.user_id === r.user_id), ch = Object.assign({}, (a && a.channels) || {}); ch[r.payload.channel] = "on";
  if (a && !(await patchAcct(a.user_id, { channels: ch }))) return;
  if (await setReq(id, "done")) { toast("Connected. The client now sees it as Live."); refreshViews(); }
}

function reqItem(r) {
  const a = byId(r.user_id), ic = { channel: "plug", plan: "credit-card", golive: "rocket", delete: "trash-can", payment: "peso-sign" }[r.kind] || "inbox";
  return `<div class="rq ${r.status === "open" ? "" : "rqd"}"><span class="aic"><i class="fa-solid fa-${ic}"></i></span><div class="rb"><b>${esc(REQ_N[r.kind] || r.kind)}</b><span>${reqDetail(r)}</span><small><button type="button" class="lnk" data-open="${esc(r.user_id)}">${esc(a.name || a.email)}</button> · ${ago(r.created_at)}</small>${r.kind === "channel" ? obHtml(r) : ""}</div>
    ${r.kind === "payment" && r.status === "open" ? `<div class="pacts">${r.payload && r.payload.proof ? `<button type="button" class="btn ghost sm" data-proof="${r.id}"><i class="fa-regular fa-image"></i>Screenshot</button>` : ""}<button type="button" class="btn ghost sm" data-reject="${r.id}">Reject</button><button type="button" class="btn sm" data-approve="${r.id}"><i class="fa-solid fa-check"></i>Approve</button></div>`
      : r.status === "open" ? `<button type="button" class="btn sm" data-done="${r.id}"><i class="fa-solid fa-check"></i>Mark done</button>` : `<button type="button" class="btn ghost sm" data-reopen="${r.id}">Reopen</button>`}</div>`;
}
function renderLogins() {
  $("#lTable tbody").innerHTML = logins.map(l => { const a = byId(l.user_id);
    return `<tr data-open="${esc(l.user_id)}" tabindex="0"><td data-l="When">${ago(l.at)}<small class="sub">${new Date(l.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></td>
    <td data-l="Client"><span class="cl">${avatar(a)}<span><b>${esc(a.name || a.email)}</b><small>${esc(a.email || "")}</small></span></span></td>
    <td data-l="With"><i class="${({ facebook: "fa-brands fa-facebook", google: "fa-brands fa-google", email: "fa-regular fa-envelope", phone: "fa-solid fa-mobile-screen" })[l.provider] || "fa-solid fa-key"}"></i> ${esc(({ facebook: "Facebook", google: "Google", email: "Email", phone: "Phone" })[l.provider] || l.provider || "—")}</td><td data-l="Device">${esc(l.device || "—")}</td></tr>`; }).join("");
  $("#lEmpty").hidden = !!logins.length;
}

/* ---------- client drawer ---------- */
function openClient(id) {
  const a = accts.find(x => x.user_id === id); if (!a) return;
  cur = a;
  const av = $("#dAva"); av.outerHTML = avatar(a).replace('class="av"', 'class="av" id="dAva"');
  $("#dName").textContent = a.name || "No name"; $("#dMail").textContent = [a.email, a.phone].filter(Boolean).join(" · ");
  const u = usage[a.user_id] || 0, lim = LIMIT[a.plan] || 0;
  $("#dFacts").innerHTML = [["Joined", dateS(a.created_at)], ["Last seen", ago(a.last_seen)], ["Logins", a.login_count || 0], ["Signs in with", ({ facebook: "Facebook", google: "Google", email: "Email", phone: "Phone" })[a.provider] || "—"], ["AI replies this month", u.toLocaleString() + (lim ? " of " + lim.toLocaleString() : "")], ["Status", status(a)[0]], ["Paid until", a.paid_until ? dateS(a.paid_until) : "—"]].map(f => `<div><small>${f[0]}</small><b>${esc(f[1])}</b></div>`).join("");
  $("#dPlan").value = a.plan;
  $("#dTrial").textContent = a.plan === "trial" ? (daysLeft(a) > 0 ? `Trial ends ${dateS(a.trial_ends_at)}` : `Trial ended ${dateS(a.trial_ends_at)}`) : `Trial date: ${dateS(a.trial_ends_at)}`;
  $("#dBot").checked = a.bot_on !== false; $("#dBotTxt").textContent = a.bot_on !== false ? "On" : "Off";
  $("#dCh").innerHTML = CH.map(c => `<label class="tsw chsw"><input type="checkbox" data-ch="${c[0]}" ${(a.channels || {})[c[0]] === "on" ? "checked" : ""}><span></span><i class="${c[1]}"></i>${c[2]}</label>`).join("");
  $("#dNotes").value = a.notes || "";
  const b = (bots[a.user_id] || {}).data;
  $("#dBotInfo").innerHTML = b && (b.name || b.services) ? `<dl class="kv"><dt>Business</dt><dd>${esc(b.name || "—")}</dd><dt>Industry</dt><dd>${esc(b.industry || "—")}</dd><dt>Hours</dt><dd>${esc(b.hours || "—")}</dd><dt>Area</dt><dd>${esc(b.location || "—")}</dd><dt>Tone</dt><dd>${esc(b.tone || "—")}</dd><dt>Alerts go to</dt><dd>${esc(b.alert || "—")}</dd></dl>${b.services ? `<pre class="svc">${esc(b.services)}</pre>` : ""}<p class="m2 sm2">${(b.faqs || []).filter(f => f.q).length} FAQ answers saved${b.web ? ` · <a href="${esc(b.web)}" target="_blank" rel="noopener">Website</a>` : ""}</p>` : `<p class="m2 sm2">They haven't trained their bot yet.</p>`;
  const R = reqs.filter(r => r.user_id === a.user_id);
  $("#dReqs").innerHTML = R.length ? R.map(reqItem).join("") : `<p class="m2 sm2">No requests.</p>`;
  $("#dEmail").href = "mailto:" + encodeURIComponent(a.email || "") + "?subject=" + encodeURIComponent("Your nx7 account");
  $("#drawer").hidden = false; $("#dwBack").hidden = false;
  requestAnimationFrame(() => { $("#drawer").classList.add("on"); $("#dwBack").classList.add("on"); });
  $("#dClose").focus();
}
function closeClient() {
  $("#drawer").classList.remove("on"); $("#dwBack").classList.remove("on");
  setTimeout(() => { $("#drawer").hidden = true; $("#dwBack").hidden = true; }, 300); cur = null;
}
const refreshViews = () => { const v = location.hash.slice(1) || "overview"; show(VIEWS[v] ? v : "overview"); if (cur) openClient(cur.user_id); };

$("#dPlanSave").addEventListener("click", async () => {
  const p = $("#dPlan").value, patch = { plan: p };
  if (await patchAcct(cur.user_id, patch)) { toast(`Plan set to ${PLAN_N[p]}.`); refreshViews(); }
});
$("#dExtend").addEventListener("click", async () => {
  const base = Math.max(Date.now(), Date.parse(cur.trial_ends_at));
  if (await patchAcct(cur.user_id, { trial_ends_at: new Date(base + 7 * DAY).toISOString(), plan: cur.plan === "paused" ? "trial" : cur.plan })) { toast("Trial extended by 7 days."); refreshViews(); }
});
$("#dBot").addEventListener("change", async e => {
  const on = e.target.checked;
  if (await patchAcct(cur.user_id, { bot_on: on })) { toast(on ? "AI replies switched on." : "AI replies switched off."); refreshViews(); } else e.target.checked = !on;
});
$("#dCh").addEventListener("change", async e => {
  const k = e.target.dataset.ch; if (!k) return;
  const ch = Object.assign({}, cur.channels || {}); if (e.target.checked) ch[k] = "on"; else delete ch[k];
  if (await patchAcct(cur.user_id, { channels: ch })) { toast("Channels updated."); refreshViews(); } else e.target.checked = !e.target.checked;
});
$("#dNotesSave").addEventListener("click", async () => { if (await patchAcct(cur.user_id, { notes: $("#dNotes").value.slice(0, 4000) })) toast("Notes saved."); });
$("#dCopyId").addEventListener("click", () => { const id = cur.user_id; (navigator.clipboard ? navigator.clipboard.writeText(id) : Promise.reject()).then(() => toast("Client ID copied. Use it as clientId in their widget code."), () => prompt("Client ID", id)); });
$("#dClose").addEventListener("click", closeClient);
$("#dwBack").addEventListener("click", closeClient);
document.addEventListener("keydown", e => { if (e.key === "Escape" && cur) closeClient(); });

document.addEventListener("click", async e => {
  const o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); openClient(o.dataset.open); return; }
  const d = e.target.closest("[data-done]"); if (d) { if (await setReq(+d.dataset.done, "done")) { toast("Marked as done."); refreshViews(); } return; }
  const r = e.target.closest("[data-reopen]"); if (r) { if (await setReq(+r.dataset.reopen, "open")) { toast("Reopened."); refreshViews(); } return; }
  const gl = e.target.closest("[data-golive]"); if (gl) return goLive(+gl.dataset.golive);
  const ap = e.target.closest("[data-approve]"); if (ap) return approvePay(+ap.dataset.approve, ap);
  const rj = e.target.closest("[data-reject]"); if (rj) { if (confirm("Reject this payment? The client will see that we couldn't match it.") && await setReq(+rj.dataset.reject, "rejected")) { toast("Payment rejected."); refreshViews(); } return; }
  const pf = e.target.closest("[data-proof]"); if (pf) return showProof(+pf.dataset.proof);
});
/* payments: check your GCash or bank app for the reference number, then approve */
async function approvePay(id, btn) {
  const r = reqs.find(x => x.id === id); if (!r) return;
  const p = r.payload || {}, a = byId(r.user_id);
  if (!confirm(`Approve ${PLAN_N[p.plan] || p.plan} (${p.billing || "monthly"}) for ${a.name || a.email}?\n\nCheck that reference ${p.ref} arrived in your GCash or bank first.`)) return;
  btn.disabled = true;
  const base = Math.max(Date.now(), Date.parse(a.paid_until || 0) || 0), days = p.billing === "yearly" ? 365 : 30;
  const ok = await patchAcct(r.user_id, { plan: p.plan, billing: p.billing || "monthly", paid_until: new Date(base + days * DAY).toISOString() });
  if (ok && await setReq(id, "done")) { toast(`${PLAN_N[p.plan]} is on for ${a.name || a.email} until ${dateS(new Date(base + days * DAY).toISOString())}.`); refreshViews(); }
  else btn.disabled = false;
}
async function showProof(id) {
  const r = reqs.find(x => x.id === id); if (!r || !r.payload.proof) return;
  if (!live) return toast("Demo: screenshots open here once Supabase is connected.");
  const w = window.open("", "_blank");
  const { data, error } = await sb.storage.from("nx7-proofs").createSignedUrl(r.payload.proof, 600);
  if (error || !data) { if (w) w.close(); return toast("Couldn't open the screenshot."); }
  if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
}
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("tr[data-open]")) openClient(e.target.dataset.open); });
$("#rSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { rFilter = b.dataset.s; renderReqs(); } });
["#q", "#fPlan", "#fSort"].forEach(s => $(s).addEventListener("input", renderClients));
$("#csvBtn").addEventListener("click", () => {
  const cols = ["name", "email", "phone", "business", "plan", "trial_ends_at", "channels", "ai_on", "replies_this_month", "logins", "last_seen", "joined"];
  const q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const lines = [cols.join(",")].concat(filtered().map(a => [a.name, a.email, a.phone, bizName(a.user_id), a.plan, a.trial_ends_at, Object.keys(a.channels || {}).filter(k => a.channels[k] === "on").join(" "), a.bot_on !== false, usage[a.user_id] || 0, a.login_count || 0, a.last_seen, a.created_at].map(q).join(",")));
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  const l = document.createElement("a"); l.href = url; l.download = "nx7-clients.csv"; l.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#refresh").addEventListener("click", async () => { const b = $("#refresh"); b.disabled = true; try { await load(); refreshViews(); toast("Up to date."); } catch (e) { toast("Couldn't refresh. Check your connection."); } b.disabled = false; });
addEventListener("hashchange", () => { if (!$("#v-noaccess").hidden) return; show(location.hash.slice(1)); });
$("#menuBtn").addEventListener("click", () => $("#app").classList.toggle("nav"));
$("#signOut").addEventListener("click", () => A.signOut());
$("#naOut").addEventListener("click", () => { try { sessionStorage.setItem("nx7_next", "admin.html"); } catch (e) {} A.signOut(); });

(async () => {
  $("#appLogo").innerHTML = (window.NX7_LOGO || "") + "nx7";
  me = await A.getUser();
  if (!me) { try { sessionStorage.setItem("nx7_next", "admin.html"); } catch (e) {} location.replace("login.html"); return; }
  $("#demoBar").hidden = live;
  $("#meName").textContent = me.name; $("#meMail").textContent = me.email;
  const ava = $("#meAva");
  if (me.avatar) { const img = document.createElement("img"); img.src = me.avatar; img.alt = ""; img.referrerPolicy = "no-referrer"; ava.replaceWith(img); } else ava.textContent = initials(me.name);
  let ok = !live;
  if (live) { const { data, error } = await sb.rpc("nx7_is_admin"); ok = !error && data === true; if (error) toast("Run supabase/admin.sql first."); }
  if (!ok) { $$(".view").forEach(v => v.hidden = v.id !== "v-noaccess"); $("#naMail").textContent = me.email || "this account"; $("#vTitle").textContent = "Admin"; $$(".side a.it[href^='#'], .btab").forEach(x => x.hidden = true); $("#refresh").hidden = true; return; }
  try { await load(); } catch (e) { toast("Couldn't load clients: " + (e.message || "check admin.sql")); }
  show(location.hash.slice(1) || "overview");
})();
}
