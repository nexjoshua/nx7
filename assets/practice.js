/* nx7 Hire — Practice Room (practice.html)
 * An AI customer or interviewer talks with the user by chat, voice or video, then scores them.
 * Voice uses the browser's own speech (free). Video shows an animated interviewer and the user's
 * camera, with an eye-contact check that runs on the device (nothing is uploaded or recorded).
 * The AI runs in the Supabase Edge Function "nx7-practice".
 */
(function () {
  "use strict";
  var ENDPOINT = "https://nowrqacpfeggidryuygl.supabase.co/functions/v1/nx7-practice";
  var A = window.NX7Auth, LIVE = !!(A && A.live);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------------- rooms (the server has the full prompts) ---------------- */
  var LOOK = {
    mike: { skin: "#e2ae8c", shade: "#b97c5a", hair: "#3a2618", hairHi: "#5a3d28", style: "short", top: "#3d4b63", collar: "hood", iris: "#5b3a22", lip: "#b8665a", g: "m", stubble: true, voice: "en-US-Chirp3-HD-Fenrir" },
    jake: { skin: "#f3cdb0", shade: "#d39b7b", hair: "#9a6434", hairHi: "#c98d52", style: "side", top: "#1f2a44", collar: "polo", iris: "#4a7bb0", lip: "#c47a6c", g: "m", freckles: true, voice: "en-US-Chirp3-HD-Charon" },
    maya: { skin: "#c98f68", shade: "#9a6342", hair: "#17100d", hairHi: "#3a2a22", style: "long", top: "#24242e", collar: "blazer", iris: "#2e1c12", lip: "#9e4f4a", g: "f", earrings: true, voice: "en-US-Chirp3-HD-Aoede" },
    helen: { skin: "#f0c9ad", shade: "#cf9c80", hair: "#bdb6ad", hairHi: "#dcd6ce", style: "bun", top: "#5c6e7a", collar: "cardigan", iris: "#5f7a68", lip: "#b96f6a", g: "f", glasses: true, voice: "en-GB-Chirp3-HD-Kore" }
  };
  var ROOMS = {
    bpo: { name: "BPO Call Room", icon: "fa-headset", who: "mike", persona: "Mike Turner", role: "An American customer calls your hotline. You're the agent.", tag: "Call-center practice",
      scns: [["billing", "Double charge on the bill", "Irritated customer, charged twice"], ["cancel", "Wants to cancel", "Save the customer without being pushy"], ["tech", "Internet keeps dropping", "Troubleshoot in simple words"], ["angry", "Very angry customer", "Stay calm, take ownership"]] },
    va: { name: "VA & Freelancer Room", icon: "fa-laptop", who: "jake", persona: "Jake Collins", role: "A US business owner interviews you for a remote job (Upwork / OnlineJobs.ph).", tag: "Client interview",
      scns: [["general", "General Virtual Assistant", "Email, calendar, data, customer replies"], ["ghl", "GoHighLevel specialist", "Funnels, workflows, automations"], ["social", "Social media manager", "Content, Canva, results"], ["support", "Customer support", "Chat and email for an online store"]] },
    grad: { name: "Fresh Grad Room", icon: "fa-graduation-cap", who: "maya", persona: "Maya Reyes", role: "An HR recruiter in Makati interviews you for your first job.", tag: "Job interview",
      scns: [["first", "First job interview", "Tell me about yourself, strengths, goals"], ["bpohr", "BPO initial HR screening", "Night shift, stress, English check"], ["sales", "Sales associate", "Persuasion and a quick role-play"]] },
    abroad: { name: "Nursing & OFW Room", icon: "fa-earth-asia", who: "helen", persona: "Helen Carter", role: "An employer from abroad interviews you on a video call.", tag: "Work abroad",
      scns: [["nurse", "Nurse (UK hospital)", "Clinical judgement and safety"], ["caregiver", "Caregiver (Canada)", "Elderly care, patience, emergencies"], ["hotel", "Hotel staff (Dubai)", "Guest service and complaints"]] }
  };

  /* ---------------- the animated person (original SVG, drawn here) ---------------- */
  /* real-person photos; Mike and Maya also have talking / listening video loops */
  var VID = { mike: true, maya: true, jake: true, helen: true };
  /* first question recorded with the person's real voice (plays in video calls); later questions use the AI + Google voice */
  var INTRO = {
    va: { who: "jake", scns: ["general", "social", "support"], text: "Hi, I'm Jake. Thanks for joining. I'm hiring a virtual assistant for my online store. Tell me a bit about yourself." },
    abroad: { who: "helen", scns: ["nurse"], text: "Hello, I'm Helen, a nurse recruiter from the UK. Thank you for joining. Could you tell me a little about yourself?" }
  };
  function introFor() { var it = INTRO[S.room]; return it && S.mode === "video" && it.scns.indexOf(S.scn) >= 0 ? it : null; }
  var introAudio = {};
  function loadIntro(it) {   // start downloading the intro's sound as soon as Start is tapped
    if (!AC) return Promise.reject(new Error("no audio"));
    if (!introAudio[it.who]) introAudio[it.who] = fetch("assets/hire/" + it.who + "-intro.m4a").then(function (r) { if (!r.ok) throw new Error("intro"); return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, bad) { AC.decodeAudioData(ab, ok, bad); }); })
      .catch(function (e) { introAudio[it.who] = null; throw e; });
    return introAudio[it.who];
  }
  function playIntro(it, bufP) {
    var pv = $("#pv"), v = document.createElement("video");
    v.className = "pv-intro"; v.src = "assets/hire/" + it.who + "-intro.mp4"; v.poster = "assets/hire/" + it.who + "-poster.jpg";
    v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; pv.appendChild(v);
    var ready = new Promise(function (ok) { if (v.readyState >= 3) ok(); else { v.addEventListener("canplay", ok, { once: true }); setTimeout(ok, 4000); } });
    $("#personaState").textContent = "Speaking"; addLine("ai", it.text); caption(it.text);
    return Promise.all([bufP, ready]).then(function (x) {
      return new Promise(function (done) {
        if (S.done) return done();
        var src = AC.createBufferSource(); src.buffer = x[0]; src.connect(AC.destination); ttsSrc = src;
        v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {});
        pv.classList.add("intro"); Anim.talk = true; Anim.meter = null;
        src.onended = function () { ttsSrc = null; Anim.talk = false; done(); };
        src.start();
      });
    }).then(function () {
      pv.classList.remove("intro"); setTimeout(function () { v.remove(); }, 400);
      $("#personaState").textContent = S.done ? "Call ended" : "Your turn";
      if (S.done) return endCall(true);
      listen();
    }, function () {                 // sound didn't load: fall back to the normal AI voice
      v.remove(); pv.classList.remove("intro"); caption(""); $("#log").innerHTML = "";
      return aiSays(it.text);
    });
  }
  function faceSVG(key) { return '<img class="pf" src="assets/hire/' + key + '.webp" alt="" loading="lazy" decoding="async">'; }
  function videoFace(key) {
    var v = function (kind) { return '<video class="pv-' + kind + '" src="assets/hire/' + key + "-" + kind + '.mp4" poster="assets/hire/' + key + '-poster.jpg" muted loop playsinline autoplay preload="auto"></video>'; };
    return v("listen") + v("talk");
  }
  /* mouth, blink and nod animation */
  var Anim = { level: 0, target: 0, talk: false, listen: false, raf: 0, el: null, meter: null, pv: null, words: false, lastWord: 0 };
  function animStart(el) {
    Anim.el = el; cancelAnimationFrame(Anim.raf);
    var lastOn = 0, shown = null;
    (function loop(now) {
      if (Anim.talk && Anim.meter) Anim.target = Anim.meter();
      else if (Anim.talk) Anim.target = Math.max(Anim.target * 0.9, 0.25 + 0.55 * Math.abs(Math.sin(now / 95)) * Math.random());
      else Anim.target = 0;
      Anim.level += (Anim.target - Anim.level) * 0.35;
      // mouth follows the voice: talk clip only while sound is actually coming out, listen clip in the pauses
      var loud;
      if (Anim.meter) loud = Anim.talk && Anim.level > 0.1;                      // human voice: real loudness
      else if (Anim.words) loud = Anim.talk && now - Anim.lastWord < 380;        // browser voice: word timing
      else loud = Anim.talk;                                                      // browser gives no timing
      if (loud) lastOn = now;
      var talking = loud || (Anim.talk && now - lastOn < 160);
      if (Anim.pv && shown !== talking) {
        shown = talking; Anim.pv.classList.toggle("talking", talking);
        var vid = Anim.pv.querySelector(talking ? ".pv-talk" : ".pv-listen");
        if (vid && vid.paused) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
      }
      if (Anim.pv && talking) { var tv = Anim.pv.querySelector(".pv-talk"); if (tv) tv.playbackRate = Math.min(1.25, 0.85 + Anim.level * 0.5); }
      // photo (voice mode, or rooms without video): gentle breathing, a little lift while speaking
      var img = el.querySelector(".pf");
      if (img) img.style.transform = "scale(" + (1.02 + Math.sin(now / 1400) * 0.006 + Anim.level * 0.012).toFixed(4) + ") translateY(" + (Anim.listen ? Math.sin(now / 520) * 1.2 : 0).toFixed(2) + "px)";
      el.classList.toggle("speaking", talking);
      Anim.raf = requestAnimationFrame(loop);
    })(performance.now());
  }

  /* ---------------- state ---------------- */
  var S = { user: null, token: "", status: null, room: null, scn: null, mode: "video", sid: "", opening: "", history: [], done: false, busy: false,
    t0: 0, timer: 0, report: { en: null, tl: null }, lang: "en", metrics: { words: 0, ms: 0, fillers: 0, eyeOk: 0, eyeAll: 0 }, captions: true };
  var guest = store.get("nx7_hire_guest", "");
  if (!guest) { guest = "g" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); store.set("nx7_hire_guest", guest); }

  function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3800); }
  function modal(title, text, actions) {
    $("#mT").textContent = title; $("#mP").textContent = text;
    $("#mA").innerHTML = ""; (actions || [["OK", function () {}]]).forEach(function (a, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "btn" + (i ? " o" : ""); b.innerHTML = a[0];
      b.onclick = function () { $("#modal").hidden = true; a[1](); }; $("#mA").appendChild(b);
    });
    $("#modal").hidden = false; $("#mA button").focus();
  }
  function show(id) {
    ["sBeta", "sHome", "sSetup", "sCall", "sReport", "sTool"].forEach(function (s) { $("#" + s).hidden = s !== id; });
    document.body.classList.toggle("incall", id === "sCall");
    scrollTo(0, 0);
  }

  /* ---------------- API ---------------- */
  function api(body) {
    if (!LIVE) return demoApi(body);
    body.guest = guest;
    var headers = { "Content-Type": "application/json" };
    if (S.token) headers.Authorization = "Bearer " + S.token;
    return fetch(ENDPOINT, { method: "POST", headers: headers, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.message || j.error || "Something went wrong."); e.code = r.status; e.reason = j.reason; throw e; } return j; });
    });
  }
  /* preview mode (no Supabase): scripted replies so the page can be tried */
  var DEMO_Q = ["Thanks. Could you tell me a bit about your experience so far?", "Good. How would you handle a really busy day with lots of requests at once?", "Tell me about a time something went wrong. What did you do?", "Last one: why should we choose you?"];
  function demoApi(b) {
    return new Promise(function (res) { setTimeout(function () {
      if (b.action === "status") { var rc = store.get("nx7_hire_recent", []); return res({ signedIn: !!S.user, beta: true, tester: true, pro: true, left: 99, level: null, history: rc.slice().reverse().map(function (r) { return { s: r.overall, room: r.room, at: r.at }; }) }); }
      if (b.action === "waitlist") return res({ ok: true });
      if (b.action === "resume") return res({ result: { score: 64, verdict: "Good base, but it reads like a list of duties, not results.", good: ["Clear contact details", "Relevant customer service experience"], fixes: [{ issue: "No numbers or results", fix: "Add how many tickets, calls or emails you handled a day, and any CSAT or AHT you hit." }, { issue: "Objective is generic", fix: "Replace it with a 2–3 line summary aimed at the job." }, { issue: "Tools are hidden", fix: "Add a Tools line: Zendesk, Google Workspace, Canva, Slack." }], missing: ["Typing speed / WPM", "Shift availability (night shift)", "Tools section"], keywords: ["customer support", "Zendesk", "email and chat support", "CSAT", "time management", "Google Workspace"], summary: "Customer-focused virtual assistant with 2 years of email and chat support for US clients. Handles [number]+ tickets a day with a friendly, clear tone and strong attention to detail.", rewrite: "Juan Dela Cruz\nVirtual Assistant | Customer Support\njuan@email.com | +63 912 345 6789 | Antipolo, Philippines\n\nSUMMARY\nCustomer-focused virtual assistant with 2 years of email and chat support for US clients. Handles [number]+ tickets a day with a friendly, clear tone.\n\nEXPERIENCE\nCustomer Support Associate | ABC Store (US, remote) | 2024 – 2026\n- Answered [number]+ customer emails and chats a day in Gorgias\n- Processed refunds and order changes in Shopify within 24 hours\n- Kept a 95% positive rating by writing clear, friendly replies\nAdmin Assistant | XYZ Realty, Pasig | 2023 – 2024\n- Managed calendars and booked [number] client viewings a week\n\nTOOLS\nGorgias, Shopify, Google Workspace, Canva, Slack, Trello\n\nEDUCATION\nBS Business Administration | University of Rizal System | 2023" } });
      if (b.action === "proposal") return res({ result: { proposal: "Hi Sarah,\n\nYou mentioned your inbox is buried under 80+ customer emails a day. I've handled exactly that for a US Shopify store for two years, replying within the hour and keeping a friendly, on-brand tone.\n\nI'd start by setting up saved replies for your top 10 questions, so customers get faster answers from day one.\n\nQuick question: do you use Gorgias or Gmail for support right now?\n\nThanks,\nJuan", short: "Hi Sarah! I've handled 80+ support emails a day for a US Shopify store for two years. I can start with saved replies for your top questions so customers get faster answers. Happy to do a short test task.", questions: ["Which support tool do you use now?", "What's your target reply time?"], tips: ["Send it within the first hour of the post.", "Offer a small paid test task.", "Keep your profile photo and title matching the job."], rate: "Price close to the client's budget for your first job there, then raise it after good reviews." } });
      if (b.action === "start") { var R = ROOMS[b.room]; return res({ id: "00000000-0000-0000-0000-000000000000", persona: R.persona, opening: R.who === "mike" ? "Yeah, hi. I just checked my bank and you guys charged me twice this month. Eighty-nine ninety-nine, two times. I need that fixed today." : "Hi, I'm " + R.persona + ". Thanks for joining. Let's start simple: tell me about yourself." }); }
      if (b.action === "turn") { var n = b.history.filter(function (m) { return m.role === "user"; }).length; return res({ reply: n > DEMO_Q.length ? "Thank you, that's all for today." : DEMO_Q[n - 1], done: n > DEMO_Q.length }); }
      if (b.action === "report") return res({ report: { overall: 72, verdict: b.lang === "tl" ? "Maganda ang simula mo! Konting practice pa sa detalye." : "A solid start. Add more specific examples to stand out.",
        skills: [{ name: "Communication", score: 7, note: "Clear and polite." }, { name: "Relevant experience", score: 6, note: "Mention real tasks and results." }, { name: "Confidence", score: 8, note: "Calm tone throughout." }],
        strengths: ["Polite and friendly greeting", "Stayed calm"], fixes: ["Give one concrete example per answer", "End answers with a clear point"],
        better: [{ moment: "Tell me about yourself", said: "Short summary of school and hobbies", try: "I'm a detail-oriented VA with 2 years of admin and customer support experience. Last year I handled 40+ emails a day for a US store and cut reply time in half." }],
        phrases: ["Let me check that for you right away.", "I completely understand how frustrating that is.", "Here's what I'll do next."], next: "Practice the STAR method: Situation, Task, Action, Result." } });
    }, 650); });
  }

  /* ---------------- sign-in area + level ---------------- */
  function initUser() {
    var p = A ? A.getUser() : Promise.resolve(null);
    return p.then(function (u) {
      S.user = u;
      if (u && LIVE) return A.client.auth.getSession().then(function (r) { S.token = (r.data && r.data.session && r.data.session.access_token) || ""; });
    }).then(renderWho).then(loadStatus);
  }
  function renderWho() {
    var w = $("#who");
    if (S.user) {
      var ini = String(S.user.name || S.user.email || "U").trim().split(/\s+/).map(function (x) { return x.charAt(0); }).slice(0, 2).join("").toUpperCase();
      w.innerHTML = '<button type="button" class="pr-me-btn" id="meBtn" aria-label="Account">' + (S.user.avatar ? '<img src="' + esc(S.user.avatar) + '" alt="">' : "<span>" + esc(ini) + "</span>") + '</button><div class="pr-menu" id="meMenu" hidden><b>' + esc(S.user.name || "") + '</b><small>' + esc(S.user.email || "") + '</small><a href="app.html">nx7 dashboard</a><button type="button" id="outBtn">Sign out</button></div>';
      $("#meBtn").onclick = function () { $("#meMenu").hidden = !$("#meMenu").hidden; };
      $("#outBtn").onclick = function () { A.signOut(); };
    } else w.innerHTML = '<button type="button" class="btn sm" id="inBtn">Sign in</button>';
    var ib = $("#inBtn"); if (ib) ib.onclick = signIn;
  }
  function signIn() {
    store.set("nx7_next", { to: "practice.html", t: Date.now() });
    if (A) A.signInGoogle();
  }
  var booted = false;
  function loadStatus() {
    return api({ action: "status" }).then(function (st) { S.status = st; renderLevel(); gate(); }).catch(function () { S.status = null; renderLevel(); gate(); });
  }
  function isLocked() { var st = S.status; return !!(LIVE && st && st.beta && !st.tester); }
  /* private beta: only testers get in; everyone else sees Coming soon and can join the waitlist */
  function gate() {
    var st = S.status || {};
    $("#betaTag").hidden = !st.beta;
    if (isLocked()) { $("#lvlPill").hidden = true; renderBeta(); show("sBeta"); booted = true; return; }
    if (!booted) {
      booted = true; show("sHome"); renderLevel();   // draw the chart again now that it has its real width
      var q = new URLSearchParams(location.search), room = q.get("room"), tool = q.get("tool");
      if (room && ROOMS[room] && !ROOMS[room].soon) openRoom(room); else if (room && ROOMS[room]) toast(ROOMS[room].name + " is coming soon.");
      if (tool === "resume" || tool === "proposal") openTool(tool);
    }
  }
  function renderBeta() {
    var c = $("#betaCta"), joined = store.get("nx7_hire_wait", false);
    if (S.user && store.get("nx7_hire_join", false)) { store.set("nx7_hire_join", false); joinWait(); return; }
    if (joined) { c.innerHTML = '<span class="pr-tag go"><i class="fa-solid fa-check"></i> You\'re on the waitlist</span><p class="pr-fine">We\'ll email ' + esc((S.user && S.user.email) || "you") + " when nx7 Hire opens.</p>"; return; }
    c.innerHTML = S.user
      ? '<button type="button" class="btn" id="waitBtn"><i class="fa-solid fa-bell"></i> Join the waitlist</button><p class="pr-fine">Signed in as ' + esc(S.user.email || "") + ". Beta access is invite-only for now.</p>"
      : '<button type="button" class="btn" id="waitBtn"><i class="fa-brands fa-google"></i> Join the waitlist with Google</button><p class="pr-fine">Free. We\'ll tell you the moment it opens.</p>';
    $("#waitBtn").onclick = function () { if (S.user) joinWait(); else { store.set("nx7_hire_join", true); signIn(); } };
  }
  function joinWait() {
    api({ action: "waitlist" }).then(function () { store.set("nx7_hire_wait", true); renderBeta(); toast("You're on the list!"); })
      .catch(function (e) { toast(e.message || "Couldn't join. Please try again."); });
  }
  function renderLevel() {
    var recent = store.get("nx7_hire_recent", []), st = S.status || {};
    var lvl = st.level != null ? st.level : recent.length ? Math.round(recent.slice(0, 5).reduce(function (a, r) { return a + r.overall; }, 0) / Math.min(5, recent.length)) : null;
    $("#lvlRing").style.setProperty("--v", lvl || 0);
    $("#lvlNum").textContent = lvl == null ? "–" : lvl;
    $("#lvlText").textContent = lvl == null ? "Finish a practice to get your first score." : lvl >= 85 ? "Hire-ready! Keep your edge with a practice now and then." : lvl >= 70 ? "Almost there. Polish your weak spots below." : "Good start. Daily practice moves this up fast.";
    $("#lvlPill").hidden = lvl == null; $("#lvlTop").textContent = lvl == null ? "–" : lvl;
    var left = st.left;
    $("#leftBox").innerHTML = st.pro ? '<span class="pr-tag go"><i class="fa-solid fa-infinity"></i> Unlimited (Pro)</span>'
      : S.user ? '<span class="pr-tag">' + (left > 0 ? left + " free practice left today" : "Today's free practice used") + "</span>"
      : '<span class="pr-tag">' + (left === 0 ? "Free try used" : "1 free try, no sign-in") + '</span><button type="button" class="pr-linkbtn" id="inBtn2">Sign in for a free practice every day</button>';
    var ib = $("#inBtn2"); if (ib) ib.onclick = signIn;
    renderProgress(st.history && st.history.length ? st.history : recent.slice().reverse().map(function (r) { return { s: r.overall, room: r.room, at: r.at }; }));
    var R = $("#recent");
    $("#recentWrap").hidden = !recent.length;
    R.innerHTML = recent.slice(0, 6).map(function (r) {
      var room = ROOMS[r.room] || {}; return '<div class="pr-rc"><div class="pr-face xs">' + faceSVG(room.who || "maya") + '</div><div><b>' + esc(r.title) + "</b><small>" + esc(room.name || "") + " · " + new Date(r.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) + '</small></div><span class="pr-score ' + (r.overall >= 80 ? "hi" : r.overall >= 60 ? "md" : "lo") + '">' + r.overall + "</span></div>";
    }).join("");
  }

  /* Hire-Ready progress chart: score of each practice over time */
  function renderProgress(h) {
    h = (h || []).filter(function (x) { return typeof x.s === "number"; }).slice(-20);
    $("#progWrap").hidden = h.length < 2;
    if (h.length < 2) return;
    var W = Math.max(280, Math.round($("#progChart").clientWidth || 640)), H = W < 500 ? 150 : 180, L = 30, R = 16, T = 22, B = 12, n = h.length;
    var x = function (i) { return L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1)); }, y = function (v) { return T + (H - T - B) * (1 - v / 100); };
    var pts = h.map(function (p, i) { return x(i).toFixed(1) + "," + y(p.s).toFixed(1); });
    var area = "M" + x(0).toFixed(1) + "," + y(0) + " L" + pts.join(" L") + " L" + x(n - 1).toFixed(1) + "," + y(0) + "Z";
    var grid = [0, 50, 70, 85, 100].map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g' + (v === 85 ? " goal" : "") + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" class="ax">' + v + "</text>"; }).join("");
    var dots = h.map(function (p, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.s).toFixed(1) + '" r="' + (i === n - 1 ? 5 : 3.5) + '" class="' + (i === n - 1 ? "last" : "") + '"><title>' + (ROOMS[p.room] ? ROOMS[p.room].name + ": " : "") + p.s + "/100 · " + new Date(p.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) + "</title></circle>"; }).join("");
    var lastP = h[n - 1], first = h[0].s, diff = lastP.s - first;
    $("#progChart").innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" class="pr-chart" role="img" aria-label="Your practice scores over time, latest ' + lastP.s + ' out of 100">' + grid +
      '<text x="' + (L + 6) + '" y="' + (y(85) - 6) + '" class="goal-t">Hire-ready</text><path d="' + area + '" class="ar"/><polyline points="' + pts.join(" ") + '" class="ln"/>' + dots +
      '<text x="' + (x(n - 1) - 10) + '" y="' + (y(lastP.s) + (lastP.s > 80 ? 20 : -11)) + '" class="lv">' + lastP.s + "</text></svg>";
    $("#progNote").textContent = n + " practices · " + (diff > 0 ? "+" + diff + " since your first" : diff < 0 ? diff + " since your first" : "same as your first");
  }

  /* ---------------- extra tools: Resume Fixer + proposal writer ---------------- */
  var T = { tool: "", target: "va", lang: "en", last: null };
  function openTool(k) {
    if (isLocked()) { show("sBeta"); return; }
    T.tool = k; T.last = null;
    var box = $("#toolBox");
    if (k === "resume") {
      box.innerHTML = '<span class="pr-kick"><i class="fa-solid fa-file-pen"></i> Extra tool</span><h2>Resume Fixer</h2><p class="pr-sub">Paste your resume. You get a score, the most important fixes, keywords recruiters look for, and a full rewrite.</p>' +
        '<form id="toolForm" class="pr-tform"><label>What job is it for?</label><div class="pr-seg" id="tTarget">' +
        [["bpo", "fa-headset", "BPO / call center"], ["va", "fa-laptop", "VA / freelancer"], ["abroad", "fa-earth-asia", "Work abroad"]].map(function (o) { return '<button type="button" data-target="' + o[0] + '" class="' + (T.target === o[0] ? "on" : "") + '"><i class="fa-solid ' + o[1] + '"></i> ' + o[2] + "</button>"; }).join("") +
        '</div><label>Your resume</label>' +
        '<label class="pr-drop" id="tDrop"><input type="file" id="tFile" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"><i class="fa-solid fa-cloud-arrow-up"></i><span><b>Upload your resume</b><small>PDF, Word (.docx) or text file, up to 5 MB</small></span></label>' +
        '<div class="pr-file" id="tChip" hidden><i class="fa-solid fa-file-lines"></i><span id="tChipName"></span><button type="button" class="pr-linkbtn" id="tChipX">Remove</button></div>' +
        '<label for="tText" class="pr-or">or paste the text <small>(or add notes for the AI)</small></label><textarea id="tText" rows="10" placeholder="Name, contact, summary, experience, skills, education…"></textarea>' +
        '<details><summary>Add the job post (optional, makes it sharper)</summary><textarea id="tJob" rows="5" placeholder="Paste the job post here"></textarea></details>' + langSeg() +
        '<button class="btn" type="submit" id="toolGo"><i class="fa-solid fa-wand-magic-sparkles"></i> Fix my resume</button><p class="pr-fine">We don\'t keep your resume. Never add your ID numbers or bank details.</p></form><div id="toolOut"></div>';
    } else {
      box.innerHTML = '<span class="pr-kick"><i class="fa-solid fa-paper-plane"></i> Extra tool</span><h2>Upwork / OnlineJobs proposal writer</h2><p class="pr-sub">Paste the job post and a few lines about you. You get a proposal that shows you read the post, a short version for OnlineJobs.ph, and tips to win it.</p>' +
        '<form id="toolForm" class="pr-tform"><label for="tJob">The job post</label><textarea id="tJob" rows="7" placeholder="Paste the full job post" required></textarea>' +
        '<label for="tAbout">Your experience and tools</label><textarea id="tAbout" rows="5" placeholder="e.g. 2 years email and chat support for a US Shopify store, Gorgias, Canva, Google Sheets, 60 WPM, available US hours" required></textarea>' +
        '<label for="tName">Your first name <small>(optional)</small></label><input id="tName" maxlength="60" autocomplete="given-name">' + langSeg() +
        '<button class="btn" type="submit" id="toolGo"><i class="fa-solid fa-wand-magic-sparkles"></i> Write my proposal</button></form><div id="toolOut"></div>';
    }
    $("#toolForm").addEventListener("submit", function (e) { e.preventDefault(); runTool(); });
    T.pdf = ""; T.file = "";
    if (k === "resume") {
      $("#tFile").addEventListener("change", function () { if (this.files[0]) readResume(this.files[0]); this.value = ""; });
      var drop = $("#tDrop");
      ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
      ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
      drop.addEventListener("drop", function (e) { var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) readResume(f); });
      $("#tChipX").onclick = function () { T.pdf = ""; T.file = ""; $("#tChip").hidden = true; $("#tDrop").hidden = false; };
    }
    show("sTool");
  }
  var libs = {};
  function loadLib(name, src) {
    if (!libs[name]) libs[name] = new Promise(function (ok, bad) { var sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = function () { libs[name] = null; bad(new Error("Couldn't load " + name)); }; document.head.appendChild(sc); });
    return libs[name];
  }
  function setChip(name) { T.file = name; $("#tChipName").textContent = name; $("#tChip").hidden = false; $("#tDrop").hidden = true; }
  function readResume(f) {
    var n = (f.name || "").toLowerCase();
    if (f.size > 5 * 1024 * 1024) return toast("That file is over 5 MB. Try a smaller PDF.");
    if (/\.doc$/.test(n)) return toast("Old .doc files can't be read. In Word, use File → Save As → .docx or PDF.");
    if (/\.pdf$/.test(n) || f.type === "application/pdf") {
      var r = new FileReader();
      r.onload = function () { T.pdf = String(r.result).split(",")[1] || ""; setChip(f.name + " · PDF"); toast("PDF added. The AI will read it."); };
      r.readAsDataURL(f); return;
    }
    if (/\.docx$/.test(n)) {
      toast("Reading your Word file…");
      return Promise.all([loadLib("mammoth", "assets/vendor/mammoth.min.js"), f.arrayBuffer()]).then(function (x) {
        return window.mammoth.extractRawText({ arrayBuffer: x[1] });
      }).then(function (res) { $("#tText").value = (res.value || "").replace(/\n{3,}/g, "\n\n").trim(); setChip(f.name + " · Word"); toast("Word file read. Check the text below."); })
        .catch(function () { toast("Couldn't read that Word file. Save it as PDF and upload that."); });
    }
    if (/\.(txt|md)$/.test(n) || /^text\//.test(f.type)) return f.text().then(function (t) { $("#tText").value = t.trim(); setChip(f.name); });
    toast("Please upload a PDF, a Word (.docx) or a text file.");
  }
  /* turn the AI's plain-text rewrite into parts we can lay out nicely */
  function parseResume(text) {
    var lines = String(text || "").replace(/\r/g, "").split("\n").map(function (l) { return l.trim(); });
    while (lines.length && !lines[0]) lines.shift();
    var head = [], doc = { name: "", title: "", contact: "", sections: [] }, cur = null;
    var isHead = function (l) { return l.length > 2 && l.length < 40 && /^[A-Z0-9 &\/,()+-]+$/.test(l) && /[A-Z]{3}/.test(l); };
    lines.forEach(function (l) {
      if (!l) return;
      if (!cur && !isHead(l)) { head.push(l); return; }
      if (isHead(l)) { cur = { h: l, items: [] }; doc.sections.push(cur); return; }
      var b = l.match(/^[-•*–]\s*(.*)$/);
      if (b) cur.items.push({ t: "b", s: b[1] });
      else if (/\|/.test(l)) cur.items.push({ t: "j", s: l.split("|").map(function (x) { return x.trim(); }) });
      else cur.items.push({ t: "p", s: l });
    });
    doc.name = head[0] || "Resume"; doc.title = head[1] || ""; doc.contact = head.slice(2).join("  |  ");
    return doc;
  }
  function fileBase(doc) { return (doc.name || "resume").replace(/[^A-Za-z0-9 ]+/g, "").trim().replace(/\s+/g, "-") + "-Resume"; }
  function latin(s) { return String(s || "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/[\u2022\u25CF]/g, "-").replace(/\u20B1/g, "PHP ").replace(/[^\x00-\xFF]/g, ""); }
  function saveBlob(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
  function makePdf(text) {
    return loadLib("jspdf", "assets/vendor/jspdf.min.js").then(function () {
      var doc = parseResume(text), J = new window.jspdf.jsPDF({ unit: "pt", format: "a4" });
      var W = J.internal.pageSize.getWidth(), H = J.internal.pageSize.getHeight(), M = 54, y = M, CW = W - M * 2;
      var room = function (h) { if (y + h > H - M) { J.addPage(); y = M; } };
      var write = function (s, size, style, color, x, w, gap) {
        J.setFont("helvetica", style); J.setFontSize(size); J.setTextColor.apply(J, color);
        var ls = J.splitTextToSize(latin(s), w || CW); ls.forEach(function (ln) { room(size * 1.35); J.text(ln, x || M, y + size); y += size * 1.35; }); y += gap || 0;
      };
      write(doc.name, 22, "bold", [17, 17, 24], M, CW, 2);
      if (doc.title) write(doc.title, 12, "normal", [70, 74, 90], M, CW, 2);
      if (doc.contact) write(doc.contact, 9.5, "normal", [100, 104, 120], M, CW, 6);
      J.setDrawColor(17, 17, 24); J.setLineWidth(1.2); J.line(M, y, W - M, y); y += 14;
      doc.sections.forEach(function (sec) {
        room(40); y += 6;
        J.setFont("helvetica", "bold"); J.setFontSize(10.5); J.setTextColor(17, 17, 24); J.text(latin(sec.h), M, y + 10.5, { charSpace: 0.8 }); y += 15;
        J.setDrawColor(200, 202, 210); J.setLineWidth(0.6); J.line(M, y, W - M, y); y += 8;
        sec.items.forEach(function (it) {
          if (it.t === "j") {
            room(30); y += 3;
            var dates = it.s.length > 2 ? it.s[it.s.length - 1] : "", left = it.s.length > 2 ? it.s.slice(0, -1) : it.s;
            J.setFont("helvetica", "normal"); J.setFontSize(9.5); var dw = dates ? J.getTextWidth(latin(dates)) + 10 : 0;
            if (dates) { J.setTextColor(100, 104, 120); J.text(latin(dates), W - M, y + 11, { align: "right" }); }
            write(left[0], 11, "bold", [17, 17, 24], M, CW - dw, 0);
            if (left[1]) write(left.slice(1).join(" | "), 10, "normal", [70, 74, 90], M, CW, 2);
          } else if (it.t === "b") {
            J.setFont("helvetica", "normal"); J.setFontSize(10); var ls = J.splitTextToSize(latin(it.s), CW - 14);
            ls.forEach(function (ln, i) { room(14); J.setTextColor(17, 17, 24); if (!i) J.text("-", M + 2, y + 10); J.text(ln, M + 14, y + 10); y += 13.5; });
            y += 1.5;
          } else write(it.s, 10, "normal", [40, 42, 52], M, CW, 3);
        });
      });
      J.setFontSize(7.5); J.setTextColor(160, 162, 170);
      for (var p = 1; p <= J.getNumberOfPages(); p++) { J.setPage(p); J.text("Made with nx7 Hire", W - M, H - 24, { align: "right" }); }
      saveBlob(J.output("blob"), fileBase(doc) + ".pdf");
    });
  }
  function makeDocx(text) {
    return loadLib("docx", "assets/vendor/docx.min.js").then(function () {
      var D = window.docx, doc = parseResume(text), kids = [];
      var run = function (t, o) { o = o || {}; return new D.TextRun({ text: t, bold: o.b, size: o.size || 21, color: o.color || "111118", font: "Calibri" }); };
      kids.push(new D.Paragraph({ children: [run(doc.name, { b: true, size: 40 })], spacing: { after: 40 } }));
      if (doc.title) kids.push(new D.Paragraph({ children: [run(doc.title, { size: 24, color: "464A5A" })], spacing: { after: 40 } }));
      if (doc.contact) kids.push(new D.Paragraph({ children: [run(doc.contact, { size: 19, color: "646878" })], spacing: { after: 120 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: "111118", space: 6 } } }));
      doc.sections.forEach(function (sec) {
        kids.push(new D.Paragraph({ children: [new D.TextRun({ text: sec.h, bold: true, size: 21, characterSpacing: 20, font: "Calibri" })], spacing: { before: 240, after: 80 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 4, color: "C8CAD2", space: 2 } } }));
        sec.items.forEach(function (it) {
          if (it.t === "j") {
            var dates = it.s.length > 2 ? it.s[it.s.length - 1] : "", left = it.s.length > 2 ? it.s.slice(0, -1) : it.s;
            kids.push(new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: 9000 }], spacing: { before: 100, after: 20 },
              children: [run(left[0], { b: true, size: 22 })].concat(dates ? [run("\t" + dates, { size: 19, color: "646878" })] : []) }));
            if (left[1]) kids.push(new D.Paragraph({ children: [run(left.slice(1).join(" | "), { size: 20, color: "464A5A" })], spacing: { after: 40 } }));
          } else if (it.t === "b") kids.push(new D.Paragraph({ children: [run(it.s)], bullet: { level: 0 }, spacing: { after: 30 } }));
          else kids.push(new D.Paragraph({ children: [run(it.s)], spacing: { after: 60 } }));
        });
      });
      var file = new D.Document({ creator: "nx7 Hire", title: doc.name + " Resume", sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children: kids }] });
      return D.Packer.toBlob(file).then(function (blob) { saveBlob(blob, fileBase(doc) + ".docx"); });
    });
  }
  function langSeg() { return '<label>Explain the tips in</label><div class="pr-seg" id="tLang"><button type="button" data-tlang="en" class="' + (T.lang === "en" ? "on" : "") + '">English</button><button type="button" data-tlang="tl" class="' + (T.lang === "tl" ? "on" : "") + '">Taglish</button></div>'; }
  function runTool() {
    var go = $("#toolGo"), out = $("#toolOut"), body = { action: T.tool, lang: T.lang };
    if (T.tool === "resume") {
      body.target = T.target; body.text = $("#tText").value; body.job = ($("#tJob") || {}).value || "";
      if (T.pdf) body.pdf = T.pdf;
      else if (body.text.trim().length < 120) { toast("Upload your resume or paste the whole text first."); return; }
    }
    else { body.job = $("#tJob").value; body.about = $("#tAbout").value; body.name = $("#tName").value; }
    if (!S.user && LIVE) { modal("Sign in to use the tools", "Sign in with Google to use the Resume Fixer and proposal writer.", [['<i class="fa-brands fa-google"></i> Sign in with Google', signIn], ["Not now", function () {}]]); return; }
    go.disabled = true; var old = go.innerHTML; go.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Working on it…';
    out.innerHTML = '<div class="pr-loading"><i class="fa-solid fa-spinner fa-spin"></i><b>' + (T.tool === "resume" ? "Reading your resume…" : "Writing your proposal…") + "</b><p>This takes about 10 to 20 seconds.</p></div>";
    api(body).then(function (j) { T.last = j.result; out.innerHTML = T.tool === "resume" ? resumeHTML(j.result) : proposalHTML(j.result); out.scrollIntoView({ behavior: "smooth", block: "start" }); })
      .catch(function (e) { out.innerHTML = '<div class="pr-loading"><b>That didn\'t work.</b><p>' + esc(e.message || "Please try again.") + "</p></div>"; })
      .then(function () { go.disabled = false; go.innerHTML = old; });
  }
  function list(a, icon) { return (a || []).map(function (x) { return '<li><i class="fa-solid ' + icon + '"></i><span>' + esc(x) + "</span></li>"; }).join(""); }
  function copyBox(id, title, text) { return '<div class="pr-copy"><div class="pr-copy-hd"><b>' + title + '</b><button type="button" class="pr-linkbtn" data-copy="' + id + '"><i class="fa-regular fa-copy"></i> Copy</button></div><pre id="' + id + '">' + esc(text || "") + "</pre></div>"; }
  function resumeHTML(r) {
    var sc = Math.max(0, Math.min(100, Math.round(Number(r.score) || 0)));
    return '<div class="pr-tres"><div class="pr-rep-top"><div class="pr-ring" style="--v:' + sc + '"><b>' + sc + '</b><small>/100</small></div><div><span class="pr-tag ' + (sc >= 80 ? "hi" : sc >= 60 ? "md" : "lo") + '">' + (sc >= 80 ? "Strong" : sc >= 60 ? "Almost there" : "Needs work") + "</span><p>" + esc(r.verdict || "") + "</p></div></div>" +
      '<div class="pr-cols"><div><h3>What\'s good</h3><ul class="pr-li ok">' + list(r.good, "fa-check") + '</ul></div><div><h3>Missing for this job</h3><ul class="pr-li warn">' + list(r.missing, "fa-plus") + "</ul></div></div>" +
      "<h3>Fix these first</h3><ol class=\"pr-fixes\">" + (r.fixes || []).map(function (f) { return "<li><b>" + esc(f.issue || "") + "</b><span>" + esc(f.fix || "") + "</span></li>"; }).join("") + "</ol>" +
      "<h3>Keywords to include</h3><div class=\"pr-chips\">" + (r.keywords || []).map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div>" +
      copyBox("tSum", "New summary", r.summary) + copyBox("tRw", "Your rewritten resume", r.rewrite) +
      '<div class="pr-rep-act"><button type="button" class="btn" data-mk="pdf"><i class="fa-solid fa-file-pdf"></i> Download PDF</button><button type="button" class="btn o" data-mk="docx"><i class="fa-solid fa-file-word"></i> Download Word</button><button type="button" class="btn o" data-go="home">Back to practice</button></div>' +
      '<p class="pr-fine">Fill in anything in [brackets] with your real numbers. Check every line before you send it.</p></div>';
  }
  function proposalHTML(r) {
    return '<div class="pr-tres">' + copyBox("tProp", "Your proposal", r.proposal) + copyBox("tShort", "Short version (OnlineJobs.ph or DM)", r.short) +
      '<div class="pr-cols"><div><h3>Questions to ask the client</h3><ul class="pr-li">' + list(r.questions, "fa-circle-question") + '</ul></div><div><h3>Tips to win it</h3><ul class="pr-li ok">' + list(r.tips, "fa-lightbulb") + "</ul></div></div>" +
      (r.rate ? '<p class="pr-note"><i class="fa-solid fa-peso-sign"></i> ' + esc(r.rate) + "</p>" : "") +
      '<div class="pr-rep-act"><button type="button" class="btn o" id="againTool"><i class="fa-solid fa-rotate-right"></i> Write another</button><button type="button" class="btn o" data-go="home">Back to practice</button></div></div>';
  }

  /* ---------------- home + setup ---------------- */
  function renderRooms() {
    $("#rooms").innerHTML = Object.keys(ROOMS).map(function (k) {
      var r = ROOMS[k];
      if (r.soon) return '<div class="pr-room soon" aria-disabled="true"><div class="pr-face md">' + faceSVG(r.who) + '</div><div class="pr-room-t"><span class="pr-kick"><i class="fa-solid ' + r.icon + '"></i> ' + esc(r.tag) + "</span><b>" + esc(r.name) + "</b><p>" + esc(r.role) + '</p><small>With ' + esc(r.persona.split(" ")[0]) + '</small></div><span class="pr-soon">Soon</span></div>';
      return '<button type="button" class="pr-room" data-room="' + k + '"><div class="pr-face md">' + faceSVG(r.who) + '</div><div class="pr-room-t"><span class="pr-kick"><i class="fa-solid ' + r.icon + '"></i> ' + esc(r.tag) + "</span><b>" + esc(r.name) + "</b><p>" + esc(r.role) + '</p><small>' + r.scns.length + ' situations · with ' + esc(r.persona.split(" ")[0]) + '</small></div><i class="fa-solid fa-arrow-right pr-go"></i></button>';
    }).join("");
  }
  function openRoom(k) {
    S.room = k; var r = ROOMS[k];
    $("#setupFace").innerHTML = faceSVG(r.who);
    $("#setupRoom").innerHTML = '<i class="fa-solid ' + r.icon + '"></i> ' + esc(r.name);
    $("#setupName").textContent = "Practice with " + r.persona;
    $("#setupRole").textContent = r.role;
    S.scn = r.scns[0][0];
    $("#scns").innerHTML = r.scns.map(function (s, i) { return '<button type="button" class="pr-scn' + (i ? "" : " on") + '" role="radio" aria-checked="' + (i ? "false" : "true") + '" data-scn="' + s[0] + '"><b>' + esc(s[1]) + "</b><small>" + esc(s[2]) + "</small></button>"; }).join("");
    pickMode(S.mode);
    show("sSetup");
  }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var CAN_VOICE = !!(SR && window.speechSynthesis), CAN_CAM = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  function pickMode(m) {
    if ((m === "voice" || m === "video") && !CAN_VOICE) m = "chat";
    S.mode = m;
    $$(".pr-mode").forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false"); b.disabled = !CAN_VOICE && b.dataset.mode !== "chat"; });
    $("#modeNote").innerHTML = !CAN_VOICE ? '<i class="fa-solid fa-circle-info"></i> Voice and video calls need Chrome (on Android or computer). This browser can use chat.'
      : m === "video" ? '<i class="fa-solid fa-circle-info"></i> We\'ll ask for your camera and mic. Look at the camera like a real interview. Use headphones for best results.'
      : m === "voice" ? '<i class="fa-solid fa-circle-info"></i> We\'ll ask for your mic. Speak naturally; the AI waits for you to finish.' : '<i class="fa-solid fa-circle-info"></i> Type your answers. Great for practicing written English for chat support.';
  }

  /* ---------------- voice: speak + listen ---------------- */
  var voices = [];
  function loadVoices() { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; }
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  /* best browser voice as a backup: natural / neural / premium voices first */
  function pickVoice(g, accent) {
    var en = voices.filter(function (v) { return /^en[-_]/i.test(v.lang); });
    var F = /(female|samantha|victoria|karen|moira|tessa|zira|aria|jenny|libby|sonia|susan|serena|allison|ava|emma|michelle|natasha|clara|joanna|kendra|salli|nicky|zoe)/i;
    var M = /(\bmale|daniel|alex|fred|david|guy|ryan|george|mark|tom|aaron|arthur|evan|andrew|brian|christopher|eric|roger|steffan|thomas|william|nathan|reed)/i;
    var want = g === "f" ? F : M, not = g === "f" ? M : F;
    function score(v) {
      var n = v.name, sc = 0;
      if (/natural|neural|online/i.test(n)) sc += 60;          // Edge / Windows natural voices
      if (/premium|enhanced|siri/i.test(n)) sc += 50;           // Apple downloaded voices
      if (/^google/i.test(n)) sc += 30;
      if (want.test(n) && !not.test(n.replace(/female/i, ""))) sc += 40;
      else if (not.test(n)) sc -= 80;
      if (accent && v.lang.replace("_", "-").toLowerCase().indexOf(accent) === 0) sc += 15;
      else if (/^en[-_]US/i.test(v.lang)) sc += 8;
      if (/compact|espeak|robot|novelty|bad news|bells|whisper|zarvox|trinoids|albert|bubbles|cellos|organ|boing/i.test(n)) sc -= 200;
      return sc;
    }
    return en.slice().sort(function (a, b) { return score(b) - score(a); })[0] || voices[0] || null;
  }
  /* make text sound spoken: little pauses, no symbols */
  function spoken(t) { return String(t).replace(/[*_#`]/g, "").replace(/\s+-\s+/g, ", ").replace(/:\s/g, ". ").trim(); }

  /* human voice from the server (Google Chirp 3 HD), with real lip sync */
  var AC = null, ttsOff = false, ttsSrc = null;
  function unlockAudio() {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (x) { AC = null; }
    if (window.speechSynthesis) { try { speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (x) {} }
  }
  function stopVoice() {
    if (ttsSrc) { try { ttsSrc.onended = null; ttsSrc.stop(); } catch (x) {} ttsSrc = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    Anim.meter = null; Anim.talk = false;
  }
  function b64buf(b) { var bin = atob(b), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  /* split a reply into short pieces so the first sentence can be spoken while the rest is still being made */
  function chunks(text) {
    var parts = String(text).match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [text], out = [], cur = "";
    parts.forEach(function (p) {
      p = p.trim(); if (!p) return;
      if (!out.length && !cur && p.length < 140) { out.push(p); return; }        // first piece alone = fastest start
      if ((cur + " " + p).trim().length > 220 && cur) { out.push(cur); cur = p; } else cur = (cur + " " + p).trim();
    });
    if (cur) out.push(cur);
    return out.length ? out : [text];
  }
  function fetchAudio(piece) {
    return api({ action: "tts", id: S.sid, text: piece }).then(function (j) {
      if (!j.audio) { if (j.off) ttsOff = true; throw new Error("no audio"); }
      return new Promise(function (ok, bad) { AC.decodeAudioData(b64buf(j.audio), ok, bad); });
    });
  }
  function playBuffer(buf) {
    return new Promise(function (done) {
      if (S.done) return done();
      var src = AC.createBufferSource(), an = AC.createAnalyser(); an.fftSize = 512;
      var data = new Uint8Array(an.fftSize);
      src.buffer = buf; src.connect(an); an.connect(AC.destination); ttsSrc = src;
      Anim.meter = function () {
        an.getByteTimeDomainData(data); var sum = 0;
        for (var i = 0; i < data.length; i++) { var x = (data[i] - 128) / 128; sum += x * x; }
        var rms = Math.sqrt(sum / data.length); return Math.min(1, Math.max(0, (rms - 0.015) * 7));
      };
      Anim.talk = true;
      src.onended = function () { ttsSrc = null; Anim.meter = null; Anim.talk = false; done(); };
      src.start();
    });
  }
  function playServer(text) {
    if (!LIVE || ttsOff || !AC || !S.sid) return Promise.reject(new Error("no tts"));
    var pieces = chunks(text), jobs = pieces.map(fetchAudio);          // all pieces are made at the same time
    jobs.forEach(function (j) { j.catch(function () {}); });
    return jobs[0].then(function (firstBuf) {                          // first piece failed = use the browser voice for all
      var i = 0;
      function next(buf) {
        return playBuffer(buf).then(function () {
          i++; if (i >= pieces.length || S.done) return;
          return jobs[i].then(next, function () { return playBrowser(pieces.slice(i).join(" ")); });
        });
      }
      return next(firstBuf);
    });
  }
  function playBrowser(text) {
    return new Promise(function (done) {
      if (!window.speechSynthesis) return done();
      speechSynthesis.cancel();
      var L = LOOK[ROOMS[S.room].who], v = pickVoice(L.g, /en-GB/.test(L.voice) ? "en-gb" : "en-us");
      var u = new SpeechSynthesisUtterance(text);
      if (v) u.voice = v; u.lang = (v && v.lang) || "en-US"; u.rate = 0.96; u.pitch = 1;
      var fin = false, end = function () { if (fin) return; fin = true; Anim.talk = false; done(); };
      u.onstart = function () { Anim.talk = true; }; u.onend = end; u.onerror = end;
      Anim.words = false;
      u.onboundary = function () { Anim.target = 0.9; Anim.words = true; Anim.lastWord = performance.now(); };
      speechSynthesis.speak(u); Anim.talk = true;
      setTimeout(function () { if (!speechSynthesis.speaking && !fin) end(); }, 1500);
      setTimeout(end, 6000 + text.length * 90);   // safety net if the browser never fires onend
    });
  }
  function say(text) {
    if (S.mode === "chat") return Promise.resolve();
    var t = spoken(text);
    stopVoice();
    return playServer(t).catch(function () { return S.done ? null : playBrowser(t); });
  }
  var rec = null, heard = "", interim = "", silence = 0, listening = false, micOn = true, turnStart = 0, lastHeard = 0;
  var FILL = /\b(u+m+|u+h+m*|e+r+m+|hmm+|you know|parang|ano(?= ba| kasi|,|\s*$))\b/gi;
  function listen() {
    if (!SR || S.mode === "chat" || S.done) return;
    if (!micOn) { setHear("Mic is off. Tap Mic, or type below."); return; }
    stopListen(true);
    heard = ""; interim = ""; turnStart = 0; lastHeard = 0;
    rec = new SR(); rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = function (e) {
      var fin = "", tmp = "";
      for (var i = e.resultIndex; i < e.results.length; i++) { var t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t + " "; else tmp += t; }
      if (fin) heard += fin;
      interim = tmp;
      var now = Date.now(); if (!turnStart) turnStart = now; lastHeard = now;
      setHear((heard + interim).trim() || "Listening…", true);
      clearTimeout(silence); silence = setTimeout(function () { if ((heard + interim).trim().split(/\s+/).length >= 2) finishTalking(); }, 2600);
    };
    rec.onerror = function (e) {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { micOn = false; $("#micBtn").classList.add("off"); setHear("Microphone is blocked. Allow it in the address bar, or type your answer."); listening = false; }
    };
    rec.onend = function () { if (listening && !S.done && !S.busy) { try { rec.start(); } catch (x) {} } };
    try { rec.start(); listening = true; Anim.listen = true; setHear("Listening… speak when you're ready"); $("#personaState").textContent = "Listening"; } catch (x) {}
  }
  function stopListen(quiet) { listening = false; Anim.listen = false; clearTimeout(silence); if (rec) { try { rec.onend = null; rec.abort(); } catch (x) {} rec = null; } if (!quiet) $("#hear").hidden = true; }
  function setHear(t, live) { var h = $("#hear"); h.hidden = false; h.classList.toggle("live", !!live); $("#hearText").textContent = t; }
  function finishTalking() {
    var text = (heard + " " + interim).trim();
    if (!text) { toast("I didn't catch that. Try again, or type it."); return; }
    var words = text.split(/\s+/).length;
    S.metrics.words += words; S.metrics.ms += Math.max(1500, (lastHeard || Date.now()) - (turnStart || Date.now()) + 800);
    S.metrics.fillers += (text.match(FILL) || []).length;
    stopListen();
    sendAnswer(text);
  }

  /* ---------------- camera + eye contact (on the device) ---------------- */
  var cam = null, faceLm = null, eyeTimer = 0;
  function startCam() {
    if (!CAN_CAM) return Promise.resolve();
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } }, audio: false }).then(function (st) {
      cam = st; var v = $("#meVid"); v.srcObject = st; $("#meBox").hidden = false; v.play().catch(function () {});
      loadEyes();
    }).catch(function () { toast("Camera is off. You can still practice by voice."); });
  }
  function loadEyes() {
    var base = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
    import(base + "/vision_bundle.mjs").then(function (m) {
      return m.FilesetResolver.forVisionTasks(base + "/wasm").then(function (fs) {
        return m.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task", delegate: "GPU" }, runningMode: "VIDEO", numFaces: 1, outputFacialTransformationMatrixes: true });
      });
    }).then(function (lm) { faceLm = lm; $("#eyeTag").hidden = false; eyeLoop(); }).catch(function () { faceLm = null; });
  }
  function eyeLoop() {
    clearInterval(eyeTimer);
    eyeTimer = setInterval(function () {
      var v = $("#meVid"); if (!faceLm || !v || v.readyState < 2 || !listening) return;
      try {
        var r = faceLm.detectForVideo(v, performance.now()), ok = false;
        if (r.facialTransformationMatrixes && r.facialTransformationMatrixes[0]) {
          var d = r.facialTransformationMatrixes[0].data, yaw = Math.atan2(d[8], d[10]) * 57.3, pitch = Math.asin(-Math.max(-1, Math.min(1, d[9]))) * 57.3;
          ok = Math.abs(yaw) < 16 && Math.abs(pitch) < 16;
        }
        S.metrics.eyeAll++; if (ok) S.metrics.eyeOk++;
        $("#eyePct").textContent = Math.round(S.metrics.eyeOk / S.metrics.eyeAll * 100) + "%";
        $("#meBox").classList.toggle("away", !ok);
      } catch (x) {}
    }, 350);
  }
  function stopCam() { clearInterval(eyeTimer); if (cam) cam.getTracks().forEach(function (t) { t.stop(); }); cam = null; $("#meBox").hidden = true; }

  /* ---------------- the call ---------------- */
  function addLine(who, text) {
    var r = ROOMS[S.room], d = document.createElement("div");
    d.className = "pr-msg " + (who === "ai" ? "pr-them" : "pr-mine");
    d.innerHTML = (who === "ai" ? '<span class="pr-face xs">' + faceSVG(r.who) + "</span>" : "") + '<div class="pr-bub"><small>' + (who === "ai" ? esc(r.persona) : "You") + "</small>" + esc(text) + "</div>";
    $("#log").appendChild(d); $("#log").scrollTop = 1e6;
  }
  function caption(t) { var c = $("#caption"); c.textContent = t; c.hidden = !S.captions || !t; }
  function tick() { var s = Math.floor((Date.now() - S.t0) / 1000); $("#callTime").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }

  function startPractice() {
    var r = ROOMS[S.room], btn = $("#startBtn");
    btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Connecting…';
    unlockAudio();   // must run on the tap, so phones allow sound
    var it = introFor(), introBuf = it ? loadIntro(it) : null;
    if (introBuf) introBuf.catch(function () {});
    api({ action: "start", room: S.room, scenario: S.scn, mode: S.mode }).then(function (j) {
      if (it) j.opening = it.text;     // the recorded first question replaces the AI's opening
      S.sid = j.id; S.opening = j.opening; S.history = []; S.done = false; S.busy = false; S.report = { en: null, tl: null }; S.lang = "en";
      S.metrics = { words: 0, ms: 0, fillers: 0, eyeOk: 0, eyeAll: 0 };
      var call = $("#call"); call.className = "pr-call m-" + S.mode;
      var pv = $("#pv"), useVid = S.mode === "video" && VID[r.who];
      $("#stage").classList.toggle("vid", !!useVid); pv.hidden = !useVid; pv.classList.remove("talking");
      pv.innerHTML = useVid ? videoFace(r.who) : ""; Anim.pv = useVid ? pv : null;
      if (useVid) pv.querySelectorAll("video").forEach(function (v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
      $("#face").innerHTML = useVid ? "" : faceSVG(r.who); animStart($("#face"));
      $("#personaName").textContent = r.persona;
      $("#callTitle").textContent = (r.scns.filter(function (x) { return x[0] === S.scn; })[0] || [0, ""])[1];
      $("#log").innerHTML = ""; caption(""); $("#hear").hidden = true;
      $("#micBtn").hidden = $("#doneBtn").hidden = S.mode === "chat"; $("#capBtn").hidden = S.mode === "chat";
      show("sCall");
      if (!LIVE) toast("Preview mode: sample questions only. The real AI runs on nxsvn.com.");
      S.t0 = Date.now(); clearInterval(S.timer); S.timer = setInterval(tick, 1000); tick();
      return (S.mode === "video" ? startCam() : Promise.resolve()).then(function () { return it && introBuf ? playIntro(it, introBuf) : aiSays(j.opening); });
    }).catch(function (e) {
      if (e.code === 429 || e.code === 401) {
        if (e.reason === "signin" || !S.user) modal("Sign in to keep practicing", e.message, [['<i class="fa-brands fa-google"></i> Sign in with Google', signIn], ["Not now", function () {}]]);
        else modal("That's today's free practice", e.message, [["OK", function () {}]]);
      } else toast(e.message || "Couldn't start. Please try again.");
    }).then(function () { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-play"></i> Start practice'; });
  }
  function aiSays(text) {
    $("#personaState").textContent = "Speaking"; addLine("ai", text); caption(text);
    return say(text).then(function () {
      $("#personaState").textContent = S.done ? "Call ended" : "Your turn";
      if (S.done) return endCall(true);
      if (S.mode === "chat") $("#typeIn").focus(); else listen();
    });
  }
  function sendAnswer(text) {
    if (S.busy || S.done) return;
    text = String(text).trim().slice(0, 1500); if (!text) return;
    S.busy = true; addLine("me", text); caption("");
    S.history.push({ role: "user", content: text });
    $("#personaState").textContent = "Thinking…"; $("#face").classList.add("think");
    api({ action: "turn", id: S.sid, history: S.history, opening: S.opening }).then(function (j) {
      $("#face").classList.remove("think"); S.busy = false;
      if (j.reply) S.history.push({ role: "assistant", content: j.reply });
      S.done = !!j.done;
      return j.reply ? aiSays(j.reply) : endCall(true);
    }).catch(function (e) { $("#face").classList.remove("think"); S.busy = false; S.history.pop(); toast(e.message || "Connection problem. Please say that again."); if (S.mode !== "chat") listen(); });
  }
  function endCall(auto) {
    var answers = S.history.filter(function (m) { return m.role === "user"; }).length;
    var go = function () {
      S.done = true; stopListen(); stopCam(); clearInterval(S.timer); stopVoice(); if (Anim.pv) Anim.pv.querySelectorAll("video").forEach(function (v) { v.pause(); });
    var iv = document.querySelector(".pv-intro"); if (iv) iv.remove();
      if (answers < 2) { show("sHome"); toast("Practice ended. Answer at least 2 questions to get a report."); return; }
      makeReport("en");
    };
    if (auto) return setTimeout(go, 700);
    if (answers < 2) modal("End this practice?", "You've answered fewer than 2 questions, so there won't be a report yet.", [["Keep practicing", function () {}], ["End anyway", go]]);
    else go();
  }

  /* ---------------- report ---------------- */
  function metricsOut() {
    var m = S.metrics, o = {};
    if (m.ms > 4000 && m.words > 10) o.wpm = Math.round(m.words / (m.ms / 60000));
    if (S.mode !== "chat") o.fillers = m.fillers;
    if (m.eyeAll > 8) o.eye = Math.round(m.eyeOk / m.eyeAll * 100);
    return o;
  }
  function makeReport(lang) {
    S.lang = lang; show("sReport");
    if (S.report[lang]) return renderReport(S.report[lang]);
    $("#rep").innerHTML = '<div class="pr-loading"><div class="pr-face md">' + faceSVG(ROOMS[S.room].who) + '</div><b>Scoring your practice…</b><p>Checking your answers' + (S.mode !== "chat" ? ", pace and filler words" : "") + (S.metrics.eyeAll > 8 ? " and eye contact" : "") + ".</p><i class=\"fa-solid fa-spinner fa-spin\"></i></div>";
    api({ action: "report", id: S.sid, history: S.history, opening: S.opening, lang: lang, metrics: metricsOut() }).then(function (j) {
      S.report[lang] = j.report;
      if (lang === "en") {
        var r = ROOMS[S.room], recent = store.get("nx7_hire_recent", []);
        recent.unshift({ room: S.room, scenario: S.scn, title: (r.scns.filter(function (x) { return x[0] === S.scn; })[0] || [0, ""])[1], overall: j.report.overall, at: Date.now() });
        store.set("nx7_hire_recent", recent.slice(0, 20));
      }
      renderReport(j.report);
    }).catch(function (e) {
      $("#rep").innerHTML = '<div class="pr-loading"><b>We couldn\'t make the report.</b><p>' + esc(e.message || "") + '</p><button class="btn" type="button" id="retryRep">Try again</button> <button class="btn o" type="button" data-go="home">Back to rooms</button></div>';
      $("#retryRep").onclick = function () { makeReport(lang); };
    });
  }
  function renderReport(R) {
    var room = ROOMS[S.room], m = metricsOut(), o = Math.max(0, Math.min(100, R.overall | 0));
    var band = o >= 85 ? ["Hire-ready", "hi"] : o >= 70 ? ["Almost there", "md"] : o >= 50 ? ["Getting there", "md"] : ["Keep practicing", "lo"];
    var list = function (a) { return (a || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); };
    var tl = S.lang === "tl";
    $("#rep").innerHTML =
      '<div class="pr-rep-top"><div class="pr-ring big" style="--v:' + o + '"><b>' + o + '</b><small>/100</small></div><div><span class="pr-tag ' + band[1] + '">' + band[0] + '</span><h1>' + esc(R.verdict || "") + '</h1><p>' + esc(room.name) + " · with " + esc(room.persona) + '</p>' +
      '<div class="pr-lang" role="group" aria-label="Report language"><button type="button" data-lang="en" class="' + (tl ? "" : "on") + '">English</button><button type="button" data-lang="tl" class="' + (tl ? "on" : "") + '">Taglish</button></div></div></div>' +
      (Object.keys(m).length ? '<div class="pr-metrics">' + (m.wpm ? '<div><i class="fa-solid fa-gauge"></i><b>' + m.wpm + '</b><small>words/min ' + (m.wpm < 110 ? "(a bit slow)" : m.wpm > 170 ? "(a bit fast)" : "(good pace)") + "</small></div>" : "") + (m.fillers != null ? '<div><i class="fa-solid fa-comment-dots"></i><b>' + m.fillers + '</b><small>filler words (um, uh, parang)</small></div>' : "") + (m.eye != null ? '<div><i class="fa-solid fa-eye"></i><b>' + m.eye + '%</b><small>eye contact ' + (m.eye >= 70 ? "(great)" : "(look at the camera more)") + "</small></div>" : "") + "</div>" : "") +
      '<div class="pr-card"><h2>' + (tl ? "Scores mo" : "Your scores") + '</h2>' + (R.skills || []).map(function (s) { var v = Math.max(0, Math.min(10, s.score | 0)); return '<div class="pr-skill"><div><b>' + esc(s.name) + '</b><span>' + v + '/10</span></div><i style="--w:' + v * 10 + '%"></i><small>' + esc(s.note || "") + "</small></div>"; }).join("") + "</div>" +
      '<div class="pr-two"><div class="pr-card good"><h2><i class="fa-solid fa-circle-check"></i> ' + (tl ? "Magaling ka dito" : "What you did well") + "</h2><ul>" + list(R.strengths) + '</ul></div><div class="pr-card fix"><h2><i class="fa-solid fa-wrench"></i> ' + (tl ? "Ayusin next time" : "Fix next time") + "</h2><ul>" + list(R.fixes) + "</ul></div></div>" +
      '<div class="pr-card"><h2>' + (tl ? "Mas magandang sagot" : "Better answers") + '</h2>' + (R.better || []).map(function (b) { return '<div class="pr-better"><small>' + esc(b.moment || "") + '</small><p class="said"><i class="fa-regular fa-comment"></i> ' + esc(b.said || "") + '</p><p class="try"><i class="fa-solid fa-wand-magic-sparkles"></i> ' + esc(b.try || "") + "</p></div>"; }).join("") + "</div>" +
      (R.phrases && R.phrases.length ? '<div class="pr-card"><h2>' + (tl ? "Phrases na pwede mong gamitin" : "Phrases to use") + '</h2><div class="pr-phr">' + R.phrases.map(function (p) { return '<button type="button" class="pr-chip" data-say="' + esc(p) + '"><i class="fa-solid fa-volume-high"></i> ' + esc(p) + "</button>"; }).join("") + "</div></div>" : "") +
      (R.next ? '<div class="pr-next"><i class="fa-solid fa-bullseye"></i><div><b>' + (tl ? "Next mong i-practice" : "Practice this next") + "</b><p>" + esc(R.next) + "</p></div></div>" : "") +
      '<details class="pr-card pr-trans"><summary>' + (tl ? "Buong usapan" : "Full transcript") + "</summary>" + [["ai", S.opening]].concat(S.history.map(function (x) { return [x.role === "user" ? "me" : "ai", x.content]; })).map(function (x) { return "<p><b>" + (x[0] === "ai" ? esc(room.persona) : "You") + ":</b> " + esc(x[1]) + "</p>"; }).join("") + "</details>" +
      '<div class="pr-rep-act"><button class="btn" type="button" id="againBtn"><i class="fa-solid fa-rotate-right"></i> Practice again</button><button class="btn o" type="button" data-go="home"><i class="fa-solid fa-grip"></i> Other rooms</button></div>';
    $("#againBtn").onclick = function () { openRoom(S.room); };
    loadStatus();
  }

  /* ---------------- events ---------------- */
  document.addEventListener("click", function (e) {
    var tt = e.target.closest("[data-tool],[data-target],[data-tlang],[data-copy],[data-dl],[data-mk],#againTool");
    if (tt) {
      if (tt.dataset.tool) openTool(tt.dataset.tool);
      else if (tt.dataset.target) { T.target = tt.dataset.target; $$("#tTarget button").forEach(function (b) { b.classList.toggle("on", b === tt); }); }
      else if (tt.dataset.tlang) { T.lang = tt.dataset.tlang; $$("#tLang button").forEach(function (b) { b.classList.toggle("on", b === tt); }); }
      else if (tt.dataset.copy) { var tx = $("#" + tt.dataset.copy).textContent; (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { toast("Copied"); }).catch(function () { toast("Select the text and copy it"); }); }
      else if (tt.dataset.dl) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([$("#" + tt.dataset.dl).textContent], { type: "text/plain" })); a.download = "resume-nx7-hire.txt"; document.body.appendChild(a); a.click(); a.remove(); }
      else if (tt.dataset.mk) {
        var src = $("#tRw") ? $("#tRw").textContent : ""; if (!src) return;
        var old = tt.innerHTML; tt.disabled = true; tt.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Making it…';
        (tt.dataset.mk === "pdf" ? makePdf(src) : makeDocx(src)).then(function () { toast("Downloaded. Check it before you send it."); }, function () { toast("Couldn't make the file. Try again, or copy the text."); })
          .then(function () { tt.disabled = false; tt.innerHTML = old; });
      }
      else if (tt.id === "againTool") { $("#toolOut").innerHTML = ""; $("#tJob").value = ""; $("#tJob").focus(); }
      return;
    }
    var t = e.target.closest("[data-room],[data-scn],[data-mode],[data-go],[data-lang],[data-say]"); if (!t) { var mm = $("#meMenu"); if (mm && !e.target.closest("#who")) mm.hidden = true; return; }
    if (t.dataset.room) { if (isLocked()) return show("sBeta"); openRoom(t.dataset.room); }
    else if (t.dataset.scn) { S.scn = t.dataset.scn; $$(".pr-scn").forEach(function (b) { var on = b === t; b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false"); }); }
    else if (t.dataset.mode) pickMode(t.dataset.mode);
    else if (t.dataset.go === "home") { show("sHome"); renderLevel(); }
    else if (t.dataset.lang && t.dataset.lang !== S.lang) makeReport(t.dataset.lang);
    else if (t.dataset.say && window.speechSynthesis) { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t.dataset.say), v = pickVoice("f", "en-us"); if (v) u.voice = v; u.rate = 0.96; speechSynthesis.speak(u); }
  });
  $("#startBtn").onclick = startPractice;
  $("#typeForm").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#typeIn").value; if (!v.trim()) return; $("#typeIn").value = ""; stopListen(); stopVoice(); sendAnswer(v); });
  $("#typeIn").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#typeForm").requestSubmit(); } });
  $("#doneBtn").onclick = function () { if (listening) finishTalking(); };
  $("#micBtn").onclick = function () { micOn = !micOn; this.classList.toggle("off", !micOn); this.querySelector("i").className = "fa-solid " + (micOn ? "fa-microphone" : "fa-microphone-slash"); if (micOn) { if (!S.busy && !S.done) listen(); } else { stopListen(); setHear("Mic is off. Tap Mic, or type below."); } };
  $("#capBtn").onclick = function () { S.captions = !S.captions; this.classList.toggle("off", !S.captions); $("#caption").hidden = !S.captions; };
  $("#endBtn").onclick = function () { endCall(false); };
  $("#themeBtn").onclick = function () {
    var d = document.documentElement, dark = d.getAttribute("data-theme") === "dark" || (!d.getAttribute("data-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
    d.setAttribute("data-theme", dark ? "light" : "dark"); try { localStorage.setItem("nx7-theme", dark ? "light" : "dark"); } catch (x) {}
  };
  addEventListener("beforeunload", function () { if (window.speechSynthesis) speechSynthesis.cancel(); stopCam(); });

  var rz = 0; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (!$("#sHome").hidden) renderLevel(); }, 200); });
  renderRooms(); pickMode(CAN_VOICE ? "video" : "chat"); renderLevel();
  initUser().catch(function () { gate(); });
})();
