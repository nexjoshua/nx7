/*!
 * nx7 motion — one timeline, drawn on a <canvas>.
 * Used two ways: the website scrubs it with scroll, and the promo video is filmed from it.
 *   const m = NX7Motion(canvas);  m.draw(seconds);   // 0 … m.DUR
 * Canvas aspect: 16:9 (landscape layout) or 9:16 (portrait layout).
 */
(function (root) {
  var DUR = 26;
  var C = { bg: "#07070c", card: "#12121a", card2: "#1a1a24", line: "#262633", ink: "#ffffff", mute: "#8d8d9e", dim: "#5d5d6e", red: "#ff3b30" };
  var BR = { msg: ["\uf39f", ["#0099ff", "#a033ff", "#ff5280"], "Messenger"], ig: ["\uf16d", ["#fdb44b", "#e1306c", "#833ab4"], "Instagram"], wa: ["\uf232", ["#25d366", "#25d366"], "WhatsApp"], web: ["\uf0ac", ["#3a3a4c", "#3a3a4c"], "Website"] };
  var FONT = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

  // ---------- math ----------
  function cl(x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); }
  function p(t, a, b) { return cl((t - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function eio(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function back(x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function lerp(a, b, x) { return a + (b - a) * x; }
  function win(t, a, b, f) { f = f || .35; return Math.min(p(t, a, a + f), 1 - p(t, b - f, b)); }

  function NX7Motion(canvas) {
    var ctx = canvas.getContext("2d");
    var LW, LH, port, S;

    function layout() {
      port = canvas.height > canvas.width;
      LW = port ? 1080 : 1920; LH = port ? 1920 : 1080;
      S = canvas.width / LW;
    }

    // ---------- primitives ----------
    function font(size, weight) { ctx.font = (weight || 600) + " " + size + "px " + FONT; }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
    function txt(s, x, y, o) {
      o = o || {}; font(o.size || 32, o.weight); ctx.fillStyle = o.color || C.ink;
      ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "alphabetic";
      if (o.ls && ctx.letterSpacing !== undefined) ctx.letterSpacing = o.ls + "px";
      ctx.fillText(s, x, y);
      if (ctx.letterSpacing !== undefined) ctx.letterSpacing = "0px";
    }
    function wrap(s, maxW, size, weight) {
      font(size, weight); var words = s.split(" "), lines = [], cur = "";
      words.forEach(function (w) { var tryS = cur ? cur + " " + w : w; if (ctx.measureText(tryS).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryS; });
      if (cur) lines.push(cur); return lines;
    }
    function grad(x0, y0, x1, y1, cols) { var g = ctx.createLinearGradient(x0, y0, x1, y1); cols.forEach(function (c, i) { g.addColorStop(cols.length === 1 ? 0 : i / (cols.length - 1), c); }); return g; }
    function brandTile(k, x, y, s, a) {
      var b = BR[k]; ctx.save(); ctx.globalAlpha *= (a === undefined ? 1 : a);
      rr(x, y, s, s, s * .28); ctx.fillStyle = grad(x, y + s, x + s, y, b[1]); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = (k === "web" ? "900 " : "400 ") + (s * .56) + "px '" + (k === "web" ? "Font Awesome 6 Free" : "Font Awesome 6 Brands") + "'";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(b[0], x + s / 2, y + s / 2 + s * .02);
      ctx.restore();
    }
    function check(x, y, s, col) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, s / 2, 0, 7); ctx.fillStyle = col || "#fff"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - s * .22, y); ctx.lineTo(x - s * .05, y + s * .17); ctx.lineTo(x + s * .24, y - s * .16);
      ctx.strokeStyle = col ? "#fff" : C.bg; ctx.lineWidth = s * .12; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); ctx.restore();
    }
    // nx7 logo (node 7). size = height in px, k = 0..1 draw progress
    function logo(cx, cy, size, k, col) {
      var s = size / 180; col = col || "#fff";
      ctx.save(); ctx.translate(cx - 98 * s, cy - 108 * s); ctx.scale(s, s);
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 12; ctx.lineCap = "round";
      var a = p(k, 0, .3); if (a > 0) { ctx.beginPath(); ctx.arc(38, 52, 24, -Math.PI / 2, -Math.PI / 2 + a * Math.PI * 2); ctx.stroke(); }
      var l1 = eio(p(k, .22, .45)); if (l1 > 0) { ctx.beginPath(); ctx.moveTo(62, 52); ctx.lineTo(lerp(62, 156, l1), 52); ctx.stroke(); }
      var b = back(p(k, .4, .58)); if (b > 0) { ctx.beginPath(); ctx.arc(156, 52, 30 * Math.max(0, b), 0, 7); ctx.fill(); }
      var l2 = eio(p(k, .52, .75)); if (l2 > 0) { ctx.beginPath(); ctx.moveTo(156, 52); ctx.lineTo(lerp(156, 78, l2), lerp(52, 164, l2)); ctx.stroke(); }
      var c = back(p(k, .7, .9)); if (c > 0) { ctx.beginPath(); ctx.arc(78, 164, 30 * Math.max(0, c), 0, 7); ctx.fill(); }
      ctx.restore();
    }
    function bubble(textS, x, y, maxW, mine, a, size) {
      size = size || 30; var lines = wrap(textS, maxW - 44, size, 500), lh = size * 1.35;
      font(size, 500); var w = 0; lines.forEach(function (l) { w = Math.max(w, ctx.measureText(l).width); });
      w += 44; var h = lines.length * lh + 30, bx = mine ? x + maxW - w : x;
      ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 18);
      rr(bx, y, w, h, 26); ctx.fillStyle = mine ? "#fff" : C.card2; ctx.fill();
      lines.forEach(function (l, i) { txt(l, bx + 22, y + 15 + size * 1.02 + i * lh, { size: size, weight: 500, color: mine ? C.bg : C.ink }); });
      ctx.restore(); return h;
    }
    function dots(x, y, t, a, mine, maxW) {
      var w = 104, bx = mine ? x + maxW - w : x;
      ctx.save(); ctx.globalAlpha *= a; rr(bx, y, w, 60, 26); ctx.fillStyle = mine ? "#fff" : C.card2; ctx.fill();
      for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(bx + 30 + i * 22, y + 30, 7, 0, 7); ctx.fillStyle = mine ? "rgba(7,7,12," + (.25 + .6 * Math.max(0, Math.sin(t * 8 - i * .9))) + ")" : "rgba(255,255,255,.6)"; ctx.fill(); }
      ctx.restore(); return 60;
    }
    function caption(s, t, a, b, y) {
      var al = win(t, a, b, .3); if (al <= 0) return;
      var size = port ? 58 : 54, lines = wrap(s, port ? 900 : 1500, size, 700);
      ctx.save(); ctx.globalAlpha = al; ctx.translate(0, (1 - eo(p(t, a, a + .4))) * 24);
      lines.forEach(function (l, i) { txt(l, LW / 2, y + i * size * 1.15, { size: size, weight: 700, align: "center", ls: -1.5 }); });
      ctx.restore();
    }

    // ---------- background ----------
    function bg(t) {
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, LW, LH);
      var g = ctx.createRadialGradient(LW / 2, LH * .45, 0, LW / 2, LH * .45, Math.max(LW, LH) * .6);
      g.addColorStop(0, "rgba(90,90,120,.22)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
      ctx.fillStyle = "rgba(255,255,255,.055)"; var sp = 48, off = (t * 6) % sp;
      for (var x = sp / 2; x < LW; x += sp) for (var y = sp / 2 - off; y < LH + sp; y += sp) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    }

    // ---------- scene A + B: 2 AM flood ----------
    var NOTES = [["msg", "Andrea", "How much is aircon cleaning?"], ["ig", "mark.torres", "Are you available tomorrow?"], ["wa", "Jessa", "Can I book for tomorrow?"], ["msg", "Paolo", "Hello?? Anyone there?"], ["ig", "carla.santos", "Can I see your price list?"], ["wa", "Ben", "How much for 3 units?"], ["msg", "Grace", "Are you open right now?"], ["ig", "rj.cruz", "Do you do repairs?"]];
    function noteTimes() { var a = []; for (var i = 0; i < 5; i++) a.push(.9 + i * .42); for (var j = 0; j < 18; j++) a.push(4.4 + j * .17); return a; }
    var NT = noteTimes();
    function sceneFlood(t) {
      var al = win(t, 0, 7.9, .3); if (al <= 0) return;
      ctx.save(); ctx.globalAlpha = al;
      var ph = port ? { x: 160, y: 520, w: 760, h: 1080 } : { x: 1130, y: 70, w: 600, h: 940 };
      var arrived = NT.filter(function (x) { return x <= t; }).length;
      var shake = 0; NT.forEach(function (x) { var d = t - x; if (d >= 0 && d < .25) shake = Math.sin(d * 90) * 7 * (1 - d / .25); });
      // left / top text
      var tx = port ? LW / 2 : 150, al1 = 1 - p(t, 3.9, 4.3);
      ctx.save(); ctx.globalAlpha *= al1;
      txt("2:13 AM", tx, port ? 250 : 430, { size: port ? 190 : 210, weight: 800, align: port ? "center" : "left", ls: -8, color: grad(0, 0, 0, 500, ["#fff", "#9a9aab"]) });
      var a2 = eo(p(t, 1.1, 1.6));
      ctx.globalAlpha *= a2;
      wrap("Your customers are messaging you right now.", port ? 900 : 860, port ? 48 : 58, 600).forEach(function (l, i) { txt(l, tx, (port ? 340 : 540) + i * (port ? 60 : 72), { size: port ? 48 : 58, weight: 600, align: port ? "center" : "left", color: "#c9c9d6", ls: -1 }); });
      ctx.restore();
      var al2 = p(t, 4.3, 4.7) * (1 - p(t, 7.3, 7.7));
      if (al2 > 0) {
        ctx.save(); ctx.globalAlpha *= al2;
        var l1 = "No reply in 5 minutes?", l2 = "They buy somewhere else.";
        var hs = port ? 78 : 84, y1 = port ? 250 : 380;
        var L1 = wrap(l1, port ? 960 : 950, hs, 800), L2 = wrap(l2, port ? 960 : 950, hs, 800);
        L1.forEach(function (l, i) { txt(l, tx, y1 + i * hs * 1.08, { size: hs, weight: 800, align: port ? "center" : "left", ls: -3 }); });
        ctx.globalAlpha *= eo(p(t, 5.4, 5.9));
        L2.forEach(function (l, i) { txt(l, tx, y1 + (L1.length + i) * hs * 1.08 + (port ? 0 : 10), { size: hs, weight: 800, align: port ? "center" : "left", ls: -3, color: "#8d8d9e" }); });
        ctx.restore();
      }
      // phone
      ctx.save(); ctx.translate(shake, 0);
      var dim = p(t, 6.6, 7.4);
      rr(ph.x - 14, ph.y - 14, ph.w + 28, ph.h + 28, 72); ctx.fillStyle = "#1c1c26"; ctx.fill();
      rr(ph.x, ph.y, ph.w, ph.h, 60); ctx.fillStyle = "#0d0d14"; ctx.fill();
      ctx.save(); rr(ph.x, ph.y, ph.w, ph.h, 60); ctx.clip();
      var g = ctx.createLinearGradient(0, ph.y, 0, ph.y + ph.h); g.addColorStop(0, "#1b1b2a"); g.addColorStop(1, "#0a0a10"); ctx.fillStyle = g; ctx.fillRect(ph.x, ph.y, ph.w, ph.h);
      rr(ph.x + ph.w / 2 - 70, ph.y + 22, 140, 38, 19); ctx.fillStyle = "#000"; ctx.fill();
      txt("2:13", ph.x + ph.w / 2, ph.y + 175, { size: port ? 120 : 104, weight: 700, align: "center", ls: -4 });
      txt("Thursday, December 18", ph.x + ph.w / 2, ph.y + 225, { size: 26, weight: 500, align: "center", color: "#a7a7b8" });
      var count = arrived <= 5 ? arrived : Math.min(47, 5 + Math.floor((t - 4.4) / .065));
      if (count > 0) {
        var bw = 220; rr(ph.x + ph.w / 2 - bw / 2, ph.y + 252, bw, 46, 23); ctx.fillStyle = C.red; ctx.fill();
        txt(count + " unread", ph.x + ph.w / 2, ph.y + 284, { size: 26, weight: 700, align: "center" });
      }
      var cw = ph.w - 48, chH = 122, list = [], topY = ph.y + 330;
      for (var i = 0; i < NT.length; i++) if (NT[i] <= t) list.push(i);
      list.reverse().slice(0, 7).forEach(function (idx, k) {
        var n = NOTES[idx % NOTES.length], age = t - NT[idx], e = eo(cl(age / .35)), y = topY + k * (chH + 14) - (1 - e) * 60;
        ctx.save(); ctx.globalAlpha *= e * (k === 6 ? .35 : 1);
        rr(ph.x + 24, y, cw, chH, 28); ctx.fillStyle = "rgba(255,255,255,.11)"; ctx.fill();
        brandTile(n[0], ph.x + 46, y + 24, 46);
        txt(BR[n[0]][2].toUpperCase() + " · " + n[1], ph.x + 108, y + 44, { size: 21, weight: 600, color: "#b9b9c8" });
        txt("now", ph.x + 24 + cw - 22, y + 44, { size: 20, weight: 500, align: "right", color: "#8d8d9e" });
        var line = wrap(n[2], cw - 110, 27, 500)[0];
        txt(line, ph.x + 108, y + 90, { size: 27, weight: 500 });
        ctx.restore();
      });
      if (dim > 0) { ctx.fillStyle = "rgba(7,7,12," + dim * .7 + ")"; ctx.fillRect(ph.x, ph.y, ph.w, ph.h); }
      ctx.restore(); ctx.restore(); ctx.restore();
    }

    // ---------- scene C: reveal ----------
    function sceneReveal(t) {
      var al = win(t, 7.7, 10.9, .35); if (al <= 0) return;
      ctx.save(); ctx.globalAlpha = al;
      var k = p(t, 7.9, 9.2), cy = LH / 2 - (port ? 60 : 40);
      var flash = Math.max(0, 1 - Math.abs(t - 7.95) / .25);
      if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + flash * .25 + ")"; ctx.fillRect(0, 0, LW, LH); }
      var gl = ctx.createRadialGradient(LW / 2, cy, 0, LW / 2, cy, 520); gl.addColorStop(0, "rgba(255,255,255," + .14 * eo(k) + ")"); gl.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = gl; ctx.fillRect(0, 0, LW, LH);
      var wm = eo(p(t, 9.0, 9.6)), size = port ? 230 : 250;
      font(size * 1.05, 800); var ww = ctx.measureText("nx7").width, gap = 40, total = size * .95 + gap + ww;
      var lx = LW / 2 - lerp(0, total / 2 - size * .48, wm);
      var sc = lerp(1.25, 1, eo(k));
      ctx.save(); ctx.translate(lx, cy); ctx.scale(sc, sc); logo(0, 0, size, k); ctx.restore();
      if (wm > 0) { ctx.save(); ctx.globalAlpha *= wm; txt("nx7", lx + size * .48 + gap - (1 - wm) * 30, cy + size * .37, { size: size * 1.05, weight: 800, ls: -10 }); ctx.restore(); }
      var tg = eo(p(t, 9.6, 10.1));
      ctx.save(); ctx.globalAlpha *= tg; txt("Your AI chat agent. Always on.", LW / 2, cy + size * .95 + (1 - tg) * 20, { size: port ? 50 : 52, weight: 500, align: "center", color: "#b4b4c4", ls: -1 }); ctx.restore();
      ctx.restore();
    }

    // ---------- scene D: workflow ----------
    function L() {
      if (port) return {
        chat: { x: 90, y: 150, w: 900, h: 660 },
        ch: [["msg", 210, 950], ["ig", 540, 950], ["wa", 870, 950]], cw: 280, chh: 96,
        ai: { x: 540, y: 1170, w: 420, h: 130 },
        act: [["kb", "Knowledge base", "Prices · FAQs", 290, 1400], ["book", "Book appointment", "Calendar", 790, 1400], ["qual", "Qualify lead", "Score & tag", 290, 1535], ["crm", "Save to CRM", "Ainexbot", 790, 1535]], aw: 440, ah: 104, cap: 1730
      };
      return {
        chat: { x: 110, y: 120, w: 560, h: 800 },
        ch: [["msg", 880, 300], ["ig", 880, 520], ["wa", 880, 740]], cw: 250, chh: 92,
        ai: { x: 1275, y: 520, w: 350, h: 128 },
        act: [["kb", "Knowledge base", "Prices · FAQs", 1655, 210], ["book", "Book appointment", "Calendar", 1655, 417], ["qual", "Qualify lead", "Score & tag", 1655, 624], ["crm", "Save to CRM", "Ainexbot", 1655, 831]], aw: 330, ah: 96, cap: 1020
      };
    }
    function wire(a, b) { // a,b: {x,y} ports
      if (port) { var my = (a.y + b.y) / 2; return [a, { x: a.x, y: my }, { x: b.x, y: my }, b]; }
      var mx = (a.x + b.x) / 2; return [a, { x: mx, y: a.y }, { x: mx, y: b.y }, b];
    }
    function bz(P, u) { var v = 1 - u; return { x: v * v * v * P[0].x + 3 * v * v * u * P[1].x + 3 * v * u * u * P[2].x + u * u * u * P[3].x, y: v * v * v * P[0].y + 3 * v * v * u * P[1].y + 3 * v * u * u * P[2].y + u * u * u * P[3].y }; }
    function strokeWire(P, draw, lit, t) {
      ctx.save(); ctx.beginPath(); var n = 40, m = Math.max(1, Math.round(n * draw));
      for (var i = 0; i <= m; i++) { var q = bz(P, i / n); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.strokeStyle = lit ? "#fff" : "#2e2e3c"; ctx.lineWidth = lit ? 4 : 3;
      if (lit) { ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 60; ctx.shadowColor = "rgba(255,255,255,.6)"; ctx.shadowBlur = 12; }
      ctx.stroke(); ctx.restore();
    }
    function pulse(P, u) { if (u <= 0 || u >= 1) return; var q = bz(P, eio(u)); ctx.save(); ctx.shadowColor = "#fff"; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(q.x, q.y, 11, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore(); }
    var EV = { m1: 11.5, p1: [11.7, 12.3], kb: [12.4, 12.95], r1: 13.4, m2: 14.5, p2: [14.6, 15.1], bk: [15.2, 15.75], r2: 16.2, ql: [16.9, 17.4], crm: [17.45, 18.0] };
    function sceneFlow(t) {
      var al = win(t, 10.6, 20.6, .4); if (al <= 0) return;
      ctx.save(); ctx.globalAlpha = al;
      var Lx = L(), ap = function (k) { return eo(p(t, 10.75 + k * .07, 11.15 + k * .07)); };
      var ai = Lx.ai, aiL = port ? { x: ai.x, y: ai.y - ai.h / 2 } : { x: ai.x - ai.w / 2, y: ai.y }, aiR = port ? { x: ai.x, y: ai.y + ai.h / 2 } : { x: ai.x + ai.w / 2, y: ai.y };
      var chPort = function (c) { return port ? { x: c[1], y: c[2] + Lx.chh / 2 } : { x: c[1] + Lx.cw / 2, y: c[2] }; };
      var acPort = function (a) { return port ? { x: a[3], y: a[4] - Lx.ah / 2 } : { x: a[3] - Lx.aw / 2, y: a[4] }; };
      var wIn = Lx.ch.map(function (c) { return wire(chPort(c), aiL); });
      var wOut = {}; Lx.act.forEach(function (a) { wOut[a[0]] = wire(aiR, acPort(a)); });
      var litIn = (t >= EV.p1[0] && t < EV.kb[1] + .4) || (t >= EV.p2[0] && t < EV.p2[1] + .3);
      var litAct = function (k) { var r = k === "kb" ? EV.kb : k === "book" ? EV.bk : k === "qual" ? EV.ql : EV.crm; return t >= r[0] && t < 20.6; };
      var draw = eio(p(t, 10.9, 11.6));
      wIn.forEach(function (P, i) { strokeWire(P, draw, i === 0 && litIn, t); });
      Lx.act.forEach(function (a) { strokeWire(wOut[a[0]], draw, litAct(a[0]) && t < (a[0] === "kb" ? EV.kb[1] + .5 : a[0] === "book" ? EV.bk[1] + .6 : 20.6), t); });
      pulse(wIn[0], p(t, EV.p1[0], EV.p1[1])); pulse(wIn[0], p(t, EV.p2[0], EV.p2[1]));
      pulse(wOut.kb, p(t, EV.kb[0], EV.kb[1])); pulse(wOut.book, p(t, EV.bk[0], EV.bk[1])); pulse(wOut.qual, p(t, EV.ql[0], EV.ql[1])); pulse(wOut.crm, p(t, EV.crm[0], EV.crm[1]));
      // channel nodes
      Lx.ch.forEach(function (c, i) {
        var a = ap(i), on = i === 0 && (t >= EV.m1 && t < EV.r1 + .3 || t >= EV.m2 && t < EV.r2);
        ctx.save(); ctx.globalAlpha *= a; ctx.translate(c[1], c[2]); ctx.scale(lerp(.8, 1, back(a)), lerp(.8, 1, back(a)));
        rr(-Lx.cw / 2, -Lx.chh / 2, Lx.cw, Lx.chh, 22); ctx.fillStyle = C.card; ctx.fill(); ctx.lineWidth = on ? 3 : 2; ctx.strokeStyle = on ? "#fff" : C.line; if (on) { ctx.shadowColor = "rgba(255,255,255,.5)"; ctx.shadowBlur = 24; } ctx.stroke(); ctx.shadowBlur = 0;
        brandTile(c[0], -Lx.cw / 2 + 18, -26, 52);
        txt(BR[c[0]][2], -Lx.cw / 2 + 84, 9, { size: port ? 28 : 27, weight: 600 });
        ctx.restore();
      });
      // AI node
      var aia = ap(3), aiOn = (t >= EV.p1[1] - .05 && t < EV.r1) || (t >= EV.p2[1] - .05 && t < EV.r2) || (t >= EV.ql[0] - .1 && t < EV.crm[1]);
      ctx.save(); ctx.globalAlpha *= aia; ctx.translate(ai.x, ai.y); var sc = lerp(.7, 1, back(aia)); ctx.scale(sc, sc);
      if (aiOn) { var rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 260); rg.addColorStop(0, "rgba(255,255,255,.22)"); rg.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = rg; ctx.fillRect(-300, -300, 600, 600); }
      rr(-ai.w / 2, -ai.h / 2, ai.w, ai.h, 34); ctx.fillStyle = "#fff"; ctx.fill();
      rr(-ai.w / 2 + 20, -40, 80, 80, 22); ctx.fillStyle = C.bg; ctx.fill(); logo(-ai.w / 2 + 60, 0, 50, 1);
      txt("nx7 AI Agent", -ai.w / 2 + 120, -4, { size: 33, weight: 800, color: C.bg, ls: -1 });
      txt(aiOn ? "Thinking…" : "Online 24/7", -ai.w / 2 + 120, 34, { size: 23, weight: 600, color: "#5d5d6e" });
      ctx.restore();
      // action nodes
      Lx.act.forEach(function (a, i) {
        var e = ap(4 + i), on = litAct(a[0]);
        ctx.save(); ctx.globalAlpha *= e; ctx.translate(a[3], a[4]); ctx.scale(lerp(.8, 1, back(e)), lerp(.8, 1, back(e)));
        rr(-Lx.aw / 2, -Lx.ah / 2, Lx.aw, Lx.ah, 22); ctx.fillStyle = on ? "#fff" : C.card; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = on ? "#fff" : C.line; ctx.stroke();
        rr(-Lx.aw / 2 + 18, -24, 48, 48, 14); ctx.fillStyle = on ? C.bg : C.card2; ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "900 22px 'Font Awesome 6 Free'"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText({ kb: "\uf02d", book: "\uf073", qual: "\uf0b0", crm: "\uf1c0" }[a[0]], -Lx.aw / 2 + 42, 1);
        txt(a[1], -Lx.aw / 2 + 82, -4, { size: port ? 27 : 25, weight: 700, color: on ? C.bg : C.ink });
        txt(on && a[0] === "book" ? "Sat · 2:00 PM booked" : on && a[0] === "crm" ? "Lead saved" : a[2], -Lx.aw / 2 + 82, 26, { size: port ? 21 : 20, weight: 500, color: on ? "#4a4a5a" : C.mute });
        ctx.restore();
      });
      // chat card
      var ch = Lx.chat, ce = eo(p(t, 10.7, 11.2));
      ctx.save(); ctx.globalAlpha *= ce; ctx.translate((1 - ce) * -40, 0);
      rr(ch.x, ch.y, ch.w, ch.h, 40); ctx.fillStyle = C.card; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(ch.x + 66, ch.y + 64, 32, 0, 7); ctx.fillStyle = C.card2; ctx.fill();
      txt("AR", ch.x + 66, ch.y + 74, { size: 24, weight: 700, align: "center" }); brandTile("msg", ch.x + 80, ch.y + 76, 28);
      txt("Andrea Reyes", ch.x + 116, ch.y + 58, { size: 28, weight: 700 }); txt("via Messenger · 2:13 AM", ch.x + 116, ch.y + 90, { size: 21, weight: 500, color: C.mute });
      ctx.fillStyle = C.line; ctx.fillRect(ch.x, ch.y + 128, ch.w, 2);
      ctx.save(); rr(ch.x, ch.y + 130, ch.w, ch.h - 130, 0); ctx.clip();
      var msgs = [], bw = ch.w - 60, bs = port ? 31 : 28;
      if (t >= EV.m1) msgs.push({ s: "Hi! How much is aircon cleaning for 2 units?", m: false, t0: EV.m1 });
      if (t >= EV.kb[0] + .2 && t < EV.r1) msgs.push({ dots: true, m: true });
      if (t >= EV.r1) msgs.push({ s: "Hi Andrea! It's $45 per unit, so $90 for 2. Want me to book you for Saturday?", m: true, t0: EV.r1 });
      if (t >= EV.m2) msgs.push({ s: "Yes please, 2 PM", m: false, t0: EV.m2 });
      if (t >= EV.bk[0] && t < EV.r2) msgs.push({ dots: true, m: true });
      if (t >= EV.r2) msgs.push({ s: "Booked! Saturday, 2:00 PM. We'll send a reminder the day before.", m: true, t0: EV.r2 });
      // measure, bottom-align
      var hs = msgs.map(function (m) { if (m.dots) return 60; font(bs, 500); return wrap(m.s, bw - 44, bs, 500).length * bs * 1.35 + 30; });
      var y = ch.y + ch.h - 30 - hs.reduce(function (a, b) { return a + b + 16; }, 0) + 16;
      msgs.forEach(function (m, i) {
        if (m.dots) dots(ch.x + 30, y, t, 1, true, bw); else bubble(m.s, ch.x + 30, y, bw, m.m, eo(cl((t - m.t0) / .35)), bs);
        y += hs[i] + 16;
      });
      ctx.restore();
      // replied-in badge
      var bdg = win(t, EV.r1 + .1, 15.6, .3);
      if (bdg > 0) {
        ctx.save(); ctx.globalAlpha *= bdg; var bx = ch.x + ch.w - 280, by = ch.y - 74, s2 = back(p(t, EV.r1 + .1, EV.r1 + .5));
        ctx.translate(bx + 140, by + 28); ctx.scale(s2, s2); rr(-140, -28, 280, 56, 28); ctx.fillStyle = "#fff"; ctx.fill();
        ctx.fillStyle = C.bg; ctx.font = "900 22px 'Font Awesome 6 Free'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("\uf0e7", -108, 1);
        txt("Replied in 2.4s", 12, 9, { size: 25, weight: 700, color: C.bg, align: "center" }); ctx.restore();
      }
      ctx.restore();
      // lead toast
      var ty = win(t, 18.0, 20.3, .3);
      if (ty > 0) {
        ctx.save(); ctx.globalAlpha *= ty; var tw = 470, tx2 = port ? LW / 2 - tw / 2 : 1450, tyy = port ? 1640 : 940; ctx.translate(0, (1 - eo(p(t, 18, 18.4))) * 30);
        rr(tx2, tyy - 50, tw, 100, 26); ctx.fillStyle = "#fff"; ctx.fill(); check(tx2 + 52, tyy, 48, "#16a34a");
        txt("New lead saved to CRM", tx2 + 96, tyy - 6, { size: 25, weight: 700, color: C.bg }); txt("Andrea Reyes · Booked · Hot", tx2 + 96, tyy + 26, { size: 21, weight: 500, color: "#5d5d6e" });
        ctx.restore();
      }
      ctx.restore();
      if (!port || true) {
        caption("It reads every message instantly.", t, 11.5, 13.2, Lx.cap);
        caption("Replies in seconds. Day or night.", t, 13.3, 14.9, Lx.cap);
        caption("Books the appointment for you.", t, 15.0, 16.8, Lx.cap);
        caption(port ? "Saves every lead." : "And saves every lead to your CRM.", t, 16.9, port ? 18.0 : 20.5, Lx.cap);
      }
    }

    // ---------- scene E: while you sleep ----------
    function sceneSleep(t) {
      var al = win(t, 20.4, 23.4, .35); if (al <= 0) return;
      ctx.save(); ctx.globalAlpha = al;
      var cy = port ? 560 : 250, size = port ? 84 : 92;
      wrap("While you sleep, nx7 is working.", port ? 900 : 1600, size, 800).forEach(function (l, i) { txt(l, LW / 2, cy + i * size * 1.1, { size: size, weight: 800, align: "center", ls: -3 }); });
      var rows = ["Answers every chat", "Books appointments", "Captures every lead"], y0 = port ? 860 : 430;
      rows.forEach(function (r, i) {
        var e = back(p(t, 20.9 + i * .3, 21.3 + i * .3)); if (e <= 0) return;
        ctx.save(); ctx.globalAlpha *= cl(e); var w = port ? 760 : 700, x = LW / 2 - w / 2, y = y0 + i * (port ? 140 : 124);
        ctx.translate(LW / 2, y + 50); ctx.scale(lerp(.85, 1, e), lerp(.85, 1, e)); ctx.translate(-LW / 2, -(y + 50));
        rr(x, y, w, 100, 50); ctx.fillStyle = C.card; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
        check(x + 56, y + 50, 52); txt(r, x + 108, y + 62, { size: port ? 40 : 38, weight: 700 }); ctx.restore();
      });
      var e2 = eo(p(t, 22.0, 22.5)); ctx.save(); ctx.globalAlpha *= e2;
      var ks = ["msg", "ig", "wa", "web"], s = port ? 96 : 84, gap = 28, tot = ks.length * s + (ks.length - 1) * gap, yy = port ? 1340 : 830;
      ks.forEach(function (k, i) { brandTile(k, LW / 2 - tot / 2 + i * (s + gap), yy + (1 - e2) * 20, s); });
      txt("Messenger · Instagram · WhatsApp · Website", LW / 2, yy + s + 60, { size: port ? 34 : 32, weight: 500, align: "center", color: C.mute });
      ctx.restore(); ctx.restore();
    }

    // ---------- scene F: CTA ----------
    function sceneCTA(t) {
      var al = p(t, 23.2, 23.6); if (al <= 0) return;
      ctx.save(); ctx.globalAlpha = al;
      var cy = port ? 700 : 300;
      logo(LW / 2, cy, port ? 170 : 150, p(t, 23.3, 24.2));
      var size = port ? 92 : 100, lines = wrap("Never miss a customer again.", port ? 920 : 1500, size, 800);
      var e = eo(p(t, 23.8, 24.3));
      ctx.save(); ctx.globalAlpha *= e;
      lines.forEach(function (l, i) { txt(l, LW / 2, cy + (port ? 260 : 240) + i * size * 1.08 + (1 - e) * 24, { size: size, weight: 800, align: "center", ls: -4, color: grad(0, cy, 0, cy + 400, ["#fff", "#a9a9ba"]) }); });
      ctx.restore();
      var b = back(p(t, 24.3, 24.8)); if (b > 0) {
        var by = cy + (port ? 260 : 240) + lines.length * size * 1.08 + 40, bw = port ? 560 : 520, bh = 110;
        ctx.save(); ctx.translate(LW / 2, by + bh / 2); ctx.scale(cl(b, 0, 2), cl(b, 0, 2));
        rr(-bw / 2, -bh / 2, bw, bh, 55); ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(255,255,255,.35)"; ctx.shadowBlur = 40; ctx.fill(); ctx.shadowBlur = 0;
        ctx.save(); rr(-bw / 2, -bh / 2, bw, bh, 55); ctx.clip(); var sx = lerp(-bw, bw, ((t - 24.6) % 1.4) / 1.4); var sg = ctx.createLinearGradient(sx - 80, 0, sx + 80, 0); sg.addColorStop(0, "rgba(160,160,190,0)"); sg.addColorStop(.5, "rgba(160,160,190,.35)"); sg.addColorStop(1, "rgba(160,160,190,0)"); ctx.fillStyle = sg; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.restore();
        txt("Start your free trial  →", 0, 15, { size: 42, weight: 700, align: "center", color: C.bg }); ctx.restore();
        ctx.save(); ctx.globalAlpha *= eo(p(t, 24.8, 25.3)); txt("14 days free · AI included · from $19/month", LW / 2, by + bh + 90, { size: 32, weight: 500, align: "center", color: C.mute }); ctx.restore();
      }
      ctx.restore();
    }

    function draw(t) {
      layout(); t = cl(t, 0, DUR);
      ctx.setTransform(S, 0, 0, S, 0, 0);
      bg(t); sceneFlood(t); sceneReveal(t); sceneFlow(t); sceneSleep(t); sceneCTA(t);
    }
    return { draw: draw, DUR: DUR };
  }
  NX7Motion.DUR = DUR;
  root.NX7Motion = NX7Motion;
})(window);
