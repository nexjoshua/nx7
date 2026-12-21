/*!
 * nx7 chat widget \u2014 embeddable AI chat bubble with Home and Chat tabs.
 * Paste on any website (before </body>):
 *
 *   <script>
 *     window.nx7Config = {
 *       botName: "CoolPro Assistant",
 *       endpoint: "https://YOUR-PROJECT.supabase.co/functions/v1/nx7-chat", // real AI (optional)
 *       leadWebhook: "https://script.google.com/macros/s/XXXX/exec",         // saves leads to Google Sheets (optional)
 *       channels: { messenger: "https://m.me/yourpage", instagram: "https://ig.me/m/yourhandle", whatsapp: "https://wa.me/15551234567", email: "you@business.com" }
 *     };
 *   </script>
 *   <script src="https://YOUR-DOMAIN/nx7-widget.js" defer></script>
 *
 * With no endpoint the widget uses its built-in demo replies.
 * API: nx7.open(), nx7.close(), nx7.toggle(), nx7.send("text"), nx7.lead({name, email, ...})
 */
(function () {
  if (window.nx7 && window.nx7.__loaded) return;

  var NX7_ENDPOINT = "https://nowrqacpfeggidryuygl.supabase.co/functions/v1/nx7-chat";
  var user = window.nx7Config || {};
  // Client mode: a business embedded its own trained bot. Nothing about nx7 is shown, only their bot.
  var CLIENT = !!user.clientId;
  var cfg = Object.assign({
    botName: "nx7 Assistant",
    subtitle: "AI agent \u00b7 replies instantly",
    headline: "Hello there",
    replyTime: "We usually reply in seconds",
    greeting: "Hi! I'm the nx7 assistant. I can explain how nx7 works, show pricing, start your free trial or book a demo. What would you like to know?",
    quickReplies: ["How does nx7 work?", "Pricing", "Start free trial", "Book a demo"],
    channels: {},          // { messenger, instagram, whatsapp, email } \u2014 links shown on the Home tab
    bookUrl: "",           // link for "Book a demo"; empty = the chat collects details
    bookLabel: "Book a demo",
    signupUrl: "signup.html",
    clientId: "",          // the client's nx7 account id (from their dashboard); the backend loads their bot
    endpoint: "",          // POST {message, history, sessionId, page, clientId} -> {reply, quickReplies?}
    leadWebhook: "",       // POST {name, email, business, page, source}
    contactEmail: "shuakai15@gmail.com",
    position: "right",
    color: "#0b0b14",
    gradient: "",
    poweredBy: true,
    openOnLoad: false,
    teaser: "Hi! Have a question? I reply in seconds.", // small greeting bubble; "" turns it off
    theme: "auto"          // "auto" follows the page (data-theme or system), "light" or "dark"
  }, CLIENT ? {
    botName: "Assistant",
    subtitle: "Online \u00b7 replies instantly",
    greeting: "Hi! \ud83d\udc4b How can I help you today?",
    quickReplies: [],
    signupUrl: "",
    bookLabel: "Book an appointment",
    teaser: "Hi! Have a question? We reply in seconds.",
    logo: ""
  } : {}, user);
  cfg.channels = cfg.channels || {};
  if (CLIENT && (!cfg.endpoint || /YOUR-PROJECT/.test(cfg.endpoint))) cfg.endpoint = NX7_ENDPOINT; // older snippets still connect
  if (CLIENT && user.botName && /^.+ Assistant$/.test(user.botName)) cfg._snippetName = user.botName;
  var FALLBACK = "Thanks for your message! Our team will reply shortly.";

  var FA = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
  if (!document.querySelector('link[href*="font-awesome"]')) { var fl = document.createElement("link"); fl.rel = "stylesheet"; fl.href = FA; document.head.appendChild(fl); }

  var BG = cfg.gradient || cfg.color, side = cfg.position === "left" ? "left" : "right";
  var ICON = '<svg viewBox="6 18 184 180" aria-hidden="true"><line x1="62" y1="52" x2="156" y2="52" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><line x1="156" y1="52" x2="78" y2="164" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><circle cx="38" cy="52" r="24" fill="none" stroke="currentColor" stroke-width="12"/><circle cx="156" cy="52" r="30" fill="currentColor"/><circle cx="78" cy="164" r="30" fill="currentColor"/></svg>';
  var CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor"/></svg>';
  if (CLIENT) ICON = CHAT;
  // The bot's face: the business logo if they uploaded one, else the bot's first letter. Never the nx7 mark in client mode.
  function face() {
    if (cfg.logo && /^(https:|data:image\/)/.test(cfg.logo)) return '<img class="lg" src="' + esc(cfg.logo) + '" alt="">';
    if (CLIENT) return '<span class="ini">' + esc((cfg.botName || "A").trim().charAt(0).toUpperCase()) + '</span>';
    return ICON;
  }
  var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var MIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHN = { messenger: ["fa-brands fa-facebook-messenger", "Messenger", "linear-gradient(45deg,#0099ff,#a033ff 60%,#ff5280)"], instagram: ["fa-brands fa-instagram", "Instagram", "radial-gradient(circle at 30% 107%,#fdf497 0%,#fd5949 45%,#d6249f 60%,#285aeb 90%)"], whatsapp: ["fa-brands fa-whatsapp", "WhatsApp", "#25d366"], email: ["fa-regular fa-envelope", "Email", "#3a3a4c"] };

  var css = [
    ".lg{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}.ini{font-weight:800;font-size:18px;line-height:1}.ch .ini{font-size:16px}.ma .ini{font-size:12px;color:#fff}.ma .lg{border-radius:9px}",
    ":host{all:initial;--bg:#ffffff;--soft:#f5f5f7;--card:#ffffff;--ink:#0b0b14;--mute:#6b6b7b;--line:#ececf0;--shadow:0 2px 14px rgba(10,10,30,.07)}",
    ":host([data-theme=dark]){--bg:#0f0f15;--soft:#0b0b10;--card:#17171f;--ink:#f4f4f6;--mute:#9a9aab;--line:#25252f;--shadow:0 2px 14px rgba(0,0,0,.4)}",
    "*{box-sizing:border-box;font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased}",
    "button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #9ca3af;outline-offset:2px}",
    /* launcher */
    ".l{position:fixed;bottom:calc(20px + var(--nx7-lift, 0px));" + side + ":20px;width:60px;height:60px;border-radius:50%;border:0;background:" + BG + ";color:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:0 12px 30px rgba(10,10,30,.35),inset 0 1px 0 rgba(255,255,255,.15);z-index:2147483000;transition:transform .35s cubic-bezier(.34,1.56,.64,1),bottom .35s ease}",
    ".l::before{content:'';position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 0 rgba(120,120,150,.45);animation:pulse 2.6s infinite}",
    ".open .l::before,.seen .l::before{animation:none}",
    ".l:hover{transform:scale(1.08) rotate(-4deg)}.l:active{transform:scale(.94)}",
    ".l svg{width:28px;height:28px;transition:transform .35s cubic-bezier(.34,1.56,.64,1),opacity .2s}.l .x{position:absolute;opacity:0;transform:rotate(-90deg) scale(.5)}.l .i{display:grid}",
    ".open .l .i svg{opacity:0;transform:rotate(90deg) scale(.5)}.open .l .x{opacity:1;transform:none}.l .x svg{width:22px;height:22px}",
    ".dot{position:absolute;top:0;" + side + ":0;min-width:18px;height:18px;border-radius:9px;background:#ef4444;border:2px solid #fff;color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center;padding:0 4px}.open .dot,.seen .dot{display:none}",
    /* teaser */
    ".tz{position:fixed;bottom:calc(92px + var(--nx7-lift, 0px));" + side + ":20px;max-width:260px;background:var(--card);color:var(--ink);border-radius:18px;border-bottom-" + side + "-radius:6px;padding:14px 16px;box-shadow:0 18px 50px rgba(10,10,30,.22),0 0 0 1px var(--line);z-index:2147483000;cursor:pointer;opacity:0;transform:translateY(10px) scale(.96);pointer-events:none;transition:opacity .3s,transform .4s cubic-bezier(.34,1.56,.64,1)}",
    ".tz.on{opacity:1;transform:none;pointer-events:auto}.open .tz{opacity:0;pointer-events:none}",
    ".tz b{display:block;font-size:13px;margin-bottom:3px}.tz span{font-size:14px;line-height:1.45;color:var(--mute)}",
    ".tzx{position:absolute;top:-8px;" + (side === "right" ? "left" : "right") + ":-8px;width:24px;height:24px;border-radius:50%;border:0;background:var(--ink);color:var(--bg);cursor:pointer;font-size:14px;line-height:1;display:grid;place-items:center}",
    /* panel */
    ".p{position:fixed;bottom:calc(92px + var(--nx7-lift, 0px));" + side + ":20px;width:390px;max-width:calc(100vw - 24px);height:640px;max-height:calc(100vh - 116px - var(--nx7-lift, 0px));background:var(--bg);color:var(--ink);border-radius:24px;box-shadow:0 30px 80px rgba(10,10,30,.28),0 0 0 1px rgba(10,10,30,.06);display:flex;flex-direction:column;overflow:hidden;z-index:2147483000;opacity:0;transform:translateY(20px) scale(.92);transform-origin:bottom " + side + ";pointer-events:none;transition:opacity .25s,transform .45s cubic-bezier(.34,1.4,.64,1)}",
    ".open .p{opacity:1;transform:none;pointer-events:auto}",
    "@media(max-width:520px){.p{" + side + ":0;bottom:0;width:100vw;max-width:100vw;height:100%;max-height:100%;border-radius:0}.open .l{display:none}.tz{" + side + ":14px;bottom:calc(86px + var(--nx7-lift, 0px))}}",
    ".views{flex:1;position:relative;overflow:hidden}",
    ".v{position:absolute;inset:0;display:flex;flex-direction:column;transition:opacity .3s,transform .35s cubic-bezier(.2,.7,.2,1)}",
    ".v[hidden]{display:flex!important;opacity:0;transform:translateX(24px);pointer-events:none}",
    ".home{overflow-y:auto;background:var(--soft);scrollbar-width:thin}",
    ".hh{background:" + BG + ";color:#fff;padding:22px 22px 84px;position:relative;overflow:hidden;flex:none}",
    ".blob{position:absolute;width:260px;height:260px;right:-80px;top:-110px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.22),transparent);animation:drift 9s ease-in-out infinite alternate}",
    ".blob.b2{width:200px;height:200px;left:-70px;top:60px;right:auto;opacity:.6;animation-duration:12s}",
    ".grid{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.12) 1px,transparent 1px);background-size:18px 18px;mask-image:linear-gradient(180deg,#000,transparent)}",
    ".hh>*:not(.blob):not(.grid){position:relative}",
    ".hh .top{display:flex;justify-content:space-between;align-items:center}",
    ".avs{display:flex;align-items:center}",
    ".av{width:44px;height:44px;border-radius:14px;background:#fff;color:" + cfg.color + ";display:grid;place-items:center;flex:none;box-shadow:0 6px 16px rgba(0,0,0,.25)}.av svg{width:24px;height:24px}",
    ".onl{display:inline-flex;align-items:center;gap:6px;margin-left:10px;font-size:12px;font-weight:600;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.16);padding:5px 10px;border-radius:999px}.onl::before{content:'';width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.25)}",
    ".ic{width:36px;height:36px;border:0;border-radius:11px;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;display:grid;place-items:center;transition:background .2s}.ic:hover{background:rgba(255,255,255,.22)}.ic svg{width:18px;height:18px}",
    ".hh h2{margin:28px 0 0;font-size:30px;font-weight:700;letter-spacing:-.035em;line-height:1.08}",
    ".hh p{margin:8px 0 0;opacity:.72;font-size:14px}",
    ".cards{margin:-46px 14px 14px;display:grid;gap:10px;position:relative;flex:none}",
    ".card{background:var(--card);border-radius:18px;padding:18px;box-shadow:var(--shadow);border:1px solid var(--line);animation:up .5s cubic-bezier(.2,.7,.2,1) both}",
    ".card:nth-child(2){animation-delay:.06s}.card:nth-child(3){animation-delay:.12s}",
    ".card b{display:block;font-size:15.5px;letter-spacing:-.01em}.card .rt{display:flex;gap:8px;align-items:center;color:var(--mute);font-size:13px;margin-top:6px}",
    ".cta{position:relative;overflow:hidden;margin-top:14px;width:100%;border:0;border-radius:13px;background:" + BG + ";color:#fff;font-weight:600;font-size:14.5px;padding:13px;cursor:pointer;display:flex;justify-content:center;gap:10px;align-items:center;transition:transform .2s}",
    ".cta::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.25) 48%,transparent 66%);transform:translateX(-120%);transition:transform .7s}.cta:hover::after{transform:translateX(120%)}.cta:active{transform:scale(.97)}",
    ".cta svg{width:16px;height:16px;transition:transform .3s}.cta:hover svg{transform:translateX(3px)}",
    ".chs{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}",
    ".chs a{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;color:#fff;font-size:20px;text-decoration:none;transition:transform .25s cubic-bezier(.34,1.56,.64,1);box-shadow:0 6px 14px -6px rgba(0,0,0,.4)}.chs a:hover{transform:translateY(-3px) scale(1.05)}",
    ".row{display:flex;justify-content:space-between;align-items:center;gap:12px;text-decoration:none;color:var(--ink);font-weight:600;font-size:14.5px;cursor:pointer;border:1px solid var(--line);background:var(--card);width:100%;text-align:left;padding:16px 18px;border-radius:18px;box-shadow:var(--shadow);transition:transform .2s;animation:up .5s .18s cubic-bezier(.2,.7,.2,1) both}.row:hover{transform:translateY(-2px)}.row i{color:var(--mute);transition:transform .25s}.row:hover i{transform:translateX(3px)}",
    ".row .ri{width:34px;height:34px;border-radius:11px;background:var(--soft);display:grid;place-items:center;flex:none;color:var(--ink)}.row .rl{display:flex;gap:12px;align-items:center}",
    /* chat */
    ".ch{display:flex;align-items:center;gap:12px;padding:14px 16px;background:" + BG + ";color:#fff}",
    ".ch .av{width:38px;height:38px;border-radius:12px}.ch .av svg{width:20px;height:20px}",
    ".ch b{display:block;font-size:15px}.ch small{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.78}.ch small:before{content:'';width:7px;height:7px;border-radius:50%;background:#22c55e}",
    ".ch .ic{margin-left:auto}",
    ".m{flex:1;overflow-y:auto;padding:16px 14px;display:flex;flex-direction:column;gap:10px;background:var(--soft);position:relative;scroll-behavior:smooth}",
    ".rw{display:flex;gap:8px;align-items:flex-end;max-width:88%;animation:in .35s cubic-bezier(.2,.7,.2,1) both}.rw.me{align-self:flex-end;flex-direction:row-reverse}",
    ".ma{width:26px;height:26px;border-radius:9px;background:" + BG + ";color:#fff;display:grid;place-items:center;flex:none}.ma svg{width:14px;height:14px}",
    ".b{padding:10px 13px;border-radius:18px;font-size:14px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}",
    ".bot .b{background:var(--card);border:1px solid var(--line);border-bottom-left-radius:6px;color:var(--ink)}",
    ".me .b{background:" + BG + ";color:#fff;border-bottom-right-radius:6px}",
    ".tm{display:block;font-size:10.5px;opacity:.5;margin-top:4px}",
    ".t{display:flex;gap:4px;align-items:center;padding:13px 14px}.t i{width:7px;height:7px;border-radius:50%;background:var(--mute);animation:bl 1.2s infinite}.t i:nth-child(2){animation-delay:.15s}.t i:nth-child(3){animation-delay:.3s}",
    ".q{display:flex;gap:6px;padding:2px 14px 10px;background:var(--soft);overflow-x:auto;scrollbar-width:none}.q::-webkit-scrollbar{display:none}",
    ".q button{flex:none;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 13px;font-size:13px;font-weight:500;cursor:pointer;min-height:36px;transition:border-color .2s,transform .2s;animation:in .35s both}.q button:hover{border-color:var(--ink);transform:translateY(-1px)}",
    ".f{display:flex;gap:8px;padding:12px;border-top:1px solid var(--line);background:var(--bg)}",
    ".f input{flex:1;border:1px solid var(--line);border-radius:999px;padding:12px 16px;font-size:16px;color:var(--ink);background:var(--soft);outline:none;transition:border-color .2s,background .2s}.f input:focus{border-color:var(--ink);background:var(--bg)}",
    ".f button{width:46px;height:46px;border:0;border-radius:50%;background:" + BG + ";color:#fff;cursor:pointer;display:grid;place-items:center;transition:transform .25s cubic-bezier(.34,1.56,.64,1)}.f button:hover{transform:scale(1.07) rotate(-8deg)}.f button:active{transform:scale(.92)}.f button svg{width:19px;height:19px}",
    /* tabs */
    ".tabs{position:relative;display:flex;border-top:1px solid var(--line);background:var(--bg);padding:6px 8px 0}",
    ".tabs::before{content:'';position:absolute;top:6px;left:8px;width:calc(50% - 8px);height:46px;border-radius:14px;background:var(--soft);transition:transform .4s cubic-bezier(.34,1.3,.64,1)}",
    ".tabs.chat::before{transform:translateX(100%)}",
    ".tabs button{position:relative;flex:1;border:0;background:none;height:46px;display:grid;justify-items:center;align-content:center;gap:2px;font-size:12px;color:var(--mute);cursor:pointer;font-weight:600;transition:color .2s}",
    ".tabs button i{font-size:17px}.tabs button[aria-selected=true]{color:var(--ink)}",
    ".pw{text-align:center;font-size:11px;color:var(--mute);padding:6px 0 10px;background:var(--bg);display:flex;gap:6px;justify-content:center;align-items:center}.pw a{color:var(--ink);text-decoration:none;font-weight:700;display:inline-flex;gap:4px;align-items:center}.pw svg{width:12px;height:12px}",
    "@keyframes in{from{opacity:0;transform:translateY(8px) scale(.98)}}@keyframes up{from{opacity:0;transform:translateY(14px)}}@keyframes bl{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-2px)}}",
    "@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(120,120,150,.45)}70%{box-shadow:0 0 0 16px rgba(120,120,150,0)}100%{box-shadow:0 0 0 0 rgba(120,120,150,0)}}@keyframes drift{to{transform:translate(-30px,30px) scale(1.15)}}",
    "@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}"
  ].join("");

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function chLink(k, v) { if (!v) return ""; if (k === "email") return v.indexOf("mailto:") === 0 ? v : "mailto:" + v; return v; }
  var chHtml = Object.keys(CHN).filter(function (k) { return cfg.channels[k]; }).map(function (k) {
    return '<a href="' + esc(chLink(k, cfg.channels[k])) + '" target="_blank" rel="noopener" style="background:' + CHN[k][2] + '" aria-label="' + CHN[k][1] + '" title="' + CHN[k][1] + '"><i class="' + CHN[k][0] + '"></i></a>';
  }).join("");

  var host = document.createElement("div"); host.id = "nx7-widget";
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML = '<link rel="stylesheet" href="' + FA + '"><style>' + css + "</style>" +
    '<div class="w">' +
    '<div class="p" role="dialog" aria-label="' + esc(cfg.botName) + ' chat">' +
    '<div class="views">' +
    // Home view
    '<div class="v home" id="vHome">' +
    '<div class="hh"><div class="grid"></div><div class="blob"></div><div class="blob b2"></div><div class="top"><div class="avs"><div class="av" data-face>' + face() + '</div><span class="onl">Online</span></div><button class="ic" data-close aria-label="Minimize chat">' + MIN + '</button></div>' +
    '<h2>' + esc(cfg.headline) + ' <span aria-hidden="true">\ud83d\udc4b</span></h2><p><span data-name>' + esc(cfg.botName) + '</span> is here to help.</p></div>' +
    '<div class="cards">' +
    '<div class="card"><b>Ask a question</b><div class="rt"><i class="fa-regular fa-clock"></i>' + esc(cfg.replyTime) + '</div><button class="cta" data-go="chat">Send us a message ' + SEND + '</button></div>' +
    (chHtml ? '<div class="card"><b>Contact us on other channels</b><div class="chs">' + chHtml + '</div></div>' : "") +
    '<button class="row" data-book><span class="rl"><span class="ri"><i class="fa-regular fa-calendar"></i></span>' + esc(cfg.bookLabel) + '</span><i class="fa-solid fa-arrow-up-right-from-square"></i></button>' +
    (cfg.signupUrl ? '<a class="row" href="' + esc(cfg.signupUrl) + '"><span class="rl"><span class="ri"><i class="fa-solid fa-bolt"></i></span>Start your free trial</span><i class="fa-solid fa-arrow-right"></i></a>' : "") +
    '</div></div>' +
    // Chat view
    '<div class="v" id="vChat" hidden>' +
    '<div class="ch"><div class="av" data-face>' + face() + '</div><div><b data-name>' + esc(cfg.botName) + '</b><small>' + esc(cfg.subtitle) + '</small></div><button class="ic" data-close aria-label="Minimize chat">' + MIN + '</button></div>' +
    '<div class="m" aria-live="polite"></div><div class="q"></div>' +
    '<form class="f"><input type="text" placeholder="Type your message\u2026" aria-label="Message" autocomplete="off" maxlength="600"><button type="submit" aria-label="Send">' + SEND + '</button></form>' +
    '</div></div>' +
    '<div class="tabs" role="tablist" id="tabs"><button role="tab" data-tab="home" aria-selected="true"><i class="fa-solid fa-house"></i>Home</button><button role="tab" data-tab="chat" aria-selected="false"><i class="fa-regular fa-comment"></i>Chat</button></div>' +
    (cfg.poweredBy ? (CLIENT ? '<div class="pw">Powered by <a href="https://nxsvn.com" target="_blank" rel="noopener">nx7</a></div>' : '<div class="pw">Powered by <a href="https://ainexbot.com" target="_blank" rel="noopener">' + ICON + 'nx7</a></div>') : "") +
    '</div>' + (cfg.teaser ? '<div class="tz" id="tz" role="status"><button class="tzx" type="button" aria-label="Dismiss">\u00d7</button><b data-name>' + esc(cfg.botName) + '</b><span>' + esc(cfg.teaser) + '</span></div>' : '') + '<button class="l" aria-label="Open chat"><span class="i">' + ICON + '</span><span class="x">' + X + '</span><span class="dot">1</span></button></div>';

  var W = root.querySelector(".w"), M = root.querySelector(".m"), Q = root.querySelector(".q"),
      F = root.querySelector(".f"), I = F.querySelector("input"), vHome = root.getElementById("vHome"), vChat = root.getElementById("vChat");

  var NS = CLIENT ? "nx7c_" + String(cfg.clientId).slice(0, 8) + "_" : "nx7_";
  var store = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem(NS + k)); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) {} }
  };
  var sessionId = store.get("sid") || ("s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
  store.set("sid", sessionId);
  var history = store.get("hist") || [], state = store.get("state") || {}, busy = false, greeted = false;

  function scroll() { M.scrollTop = M.scrollHeight; }
  function bubble(who, text) {
    var rw = document.createElement("div"); rw.className = "rw " + (who === "user" ? "me" : "bot");
    if (who !== "user") rw.innerHTML = '<span class="ma">' + (CLIENT || cfg.logo ? face() : ICON) + '</span>';
    var d = document.createElement("div"); d.className = "b"; d.textContent = text;
    var tm = document.createElement("span"); tm.className = "tm"; tm.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); d.appendChild(tm);
    rw.appendChild(d); M.appendChild(rw);
    if (who !== "user" && rw.offsetHeight > M.clientHeight * 0.6) M.scrollTop = rw.offsetTop - 12; else scroll();
    return rw;
  }
  function chips(list) {
    Q.innerHTML = "";
    (list || []).forEach(function (c) { var b = document.createElement("button"); b.type = "button"; b.textContent = c; b.onclick = function () { send(c); }; Q.appendChild(b); });
  }
  function save() { store.set("hist", history.slice(-30)); store.set("state", state); }
  function typing() { var rw = document.createElement("div"); rw.className = "rw bot"; rw.innerHTML = '<span class="ma">' + (CLIENT || cfg.logo ? face() : ICON) + '</span><div class="b t"><i></i><i></i><i></i></div>'; M.appendChild(rw); scroll(); return rw; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function tab(name) {
    var chat = name === "chat";
    vHome.hidden = chat; vChat.hidden = !chat;
    root.querySelectorAll(".tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tab") === name); });
    root.getElementById("tabs").classList.toggle("chat", chat);
    if (chat) { if (!greeted) greet(); setTimeout(function () { I.focus(); }, 200); }
  }
  function greet() {
    greeted = true;
    if (history.length) { history.forEach(function (h) { bubble(h.role === "user" ? "user" : "bot", h.content); }); chips(cfg.quickReplies); }
    else { bubble("bot", cfg.greeting); chips(cfg.quickReplies); }
  }

  /* ---------- Built-in demo replies (used when no endpoint is set) ---------- */
  function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } }
  function tzCity() { var z = zone(); return z ? z.split("/").pop().replace(/_/g, " ") + " time" : "your local time"; }
  function nextDays() {
    var out = [], d = new Date(); d.setHours(12, 0, 0, 0);
    while (out.length < 5) { d.setDate(d.getDate() + 1); if (d.getDay() === 0) continue;
      out.push({ label: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }), y: d.getFullYear(), m: d.getMonth(), d: d.getDate() }); }
    return out;
  }
  function has(t, re) { return re.test(t); }
  function brain(raw) {
    var t = raw.toLowerCase().trim();
    if (state.flow === "name") { state.lead = { name: raw.trim() }; state.flow = "email"; return { text: "Nice to meet you, " + raw.trim().split(" ")[0] + "! What's the best email to reach you?" }; }
    if (state.flow === "email") {
      var m = raw.match(/[^\s@]+@[^\s@]+\.[^\s@]+/);
      if (!m) return { text: "That doesn't look like an email yet. Could you type it again? (example: you@business.com)" };
      state.lead.email = m[0]; state.flow = "biz";
      return { text: "Got it. Last one: what's your business, and which channels get the most messages? (Messenger, Instagram, WhatsApp, website)" };
    }
    if (state.flow === "biz") {
      state.lead.business = raw.trim(); state.flow = "day"; state.days = nextDays();
      return { text: "Thanks! The demo is a 30-minute Zoom call. Which day works best for you?", chips: state.days.map(function (d) { return d.label; }).concat(["Another day"]) };
    }
    if (state.flow === "day") {
      var pick = null; (state.days || []).forEach(function (d) { if (d.label.toLowerCase() === t) pick = d; });
      if (t === "another day") return { text: "No problem. Type the day that suits you, for example \"Friday, Jan 8\"." };
      if (!pick && !/(mon|tue|wed|thu|fri|sat|sun|tomorrow|next|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d)/i.test(t))
        return { text: "Let's pick the day first, then I can help with anything else. Which day works for your demo?", chips: (state.days || []).map(function (d) { return d.label; }).concat(["Another day"]) };
      state.lead.day = pick; state.lead.dayText = pick ? pick.label : raw.trim(); state.flow = "time";
      return { text: "And what time works for you? (your time, " + tzCity() + ")", chips: ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM", "7:00 PM"] };
    }
    if (state.flow === "time") {
      var L = state.lead, tm = raw.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i);
      if (!tm && !/(morning|noon|afternoon|evening|night|anytime|any time|flexible)/i.test(t))
        return { text: "Almost done! What time works for you? (your time, " + tzCity() + ")", chips: ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM", "7:00 PM"] };
      L.preferred = L.dayText + " at " + raw.trim(); L.tz = zone();
      if (L.day && tm) {
        var h = +tm[1] % 12, mn = +(tm[2] || 0), ap = (tm[3] || "").toLowerCase();
        if (ap.charAt(0) === "p") h += 12; else if (!ap && h < 7) h += 12;     // "2" means 2 PM
        if (h < 24 && mn < 60) { var dt = new Date(L.day.y, L.day.m, L.day.d, h, mn); L.preferred_iso = dt.toISOString(); L.preferred = L.day.label + " at " + dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
      }
      var lead = { name: L.name, email: L.email, business: L.business, preferred: L.preferred, preferred_iso: L.preferred_iso || "", tz: L.tz };
      state.flow = null; state.days = null; submitLead(lead);
      return { text: "You're all set! I've sent your request for " + L.preferred + " (" + tzCity() + ").\n\nJoshua will confirm by email with your Zoom link, usually within 24 hours. Check " + L.email + " for a copy of your request.\n\nAnything else I can help with?", chips: ["Pricing", "Start free trial"] };
    }
    if (has(t, /^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/)) return { text: "Hello! How can I help you today?", chips: cfg.quickReplies };
    if (has(t, /(book|demo|call|meeting|schedule|appointment|talk to)/)) {
      if (cfg.bookUrl) return { text: "You can pick a time that suits you here: " + cfg.bookUrl };
      state.flow = "name"; return { text: "Let's book your demo. It takes 30 seconds.\n\nWhat's your name?" };
    }
    if (has(t, /(trial|sign ?up|start free|try it|free)/)) return { text: "Every plan starts with a 14-day free trial: 300 AI replies, all channels, no card needed. Sign up with Google and you're in.", chips: ["Start free trial", "Pricing"] };
    if (has(t, /(price|pricing|cost|how much|plan|subscription|\$)/))
      return { text: "nx7 plans, all with AI included:\n\n\u2022 Starter: $19/month, 1 channel + website, 1,000 AI replies\n\u2022 Growth: $39/month, all 4 channels, unlimited AI replies (fair use), bookings\n\u2022 Pro: $79/month, unlimited AI replies (fair use), CRM sync, priority support\n\nYearly billing gets 2 months free, and every plan starts with a 14-day free trial.", chips: ["Start free trial", "Book a demo"] };
    if (has(t, /(how.*work|what is nx7|what does|explain)/))
      return { text: "Here's how nx7 works:\n\n1. A customer messages you on Messenger, Instagram, WhatsApp or your website.\n2. nx7's AI reads it and checks your knowledge base (prices, services, FAQs).\n3. It replies in seconds, qualifies the lead and can book an appointment.\n4. Leads are saved, and your team can take over anytime.", chips: ["Pricing", "Start free trial"] };
    if (has(t, /(channel|messenger|facebook|instagram|\big\b|whatsapp|website|widget|tiktok|telegram|viber)/))
      return { text: "nx7 works on Facebook Messenger, Instagram DMs, WhatsApp and a website chat widget like this one, all in one inbox. TikTok, Telegram, Viber and LINE are coming soon.", chips: ["Pricing", "Start free trial"] };
    if (has(t, /(language|spanish|tagalog|french|chinese|translate)/))
      return { text: "nx7 replies in the language your customer writes in, so you can serve customers from anywhere.", chips: ["Start free trial"] };
    if (has(t, /(openai|api key|token|chatgpt)/))
      return { text: "No API keys needed. AI replies are included in your plan price, so there are no surprise AI bills.", chips: ["Pricing"] };
    if (has(t, /(hire|team|agency|ads|seo|creative|developer|custom|build|website design)/))
      return { text: "Need more than a chatbot? The Ainex family can help:\n\n\u2022 Ainexbot: CRM, booking pages, automations and dashboards\n\u2022 ainexdev: custom websites (including 3D), apps and AI systems\n\u2022 ainexdigital: hire a full team for ads, content, SEO and automation\n\nWant me to connect you with Joshua?", chips: ["Book a demo"] };
    if (has(t, /(human|agent|person|real|staff|support)/)) return { text: "Sure! I'll flag this for a person. You can also email " + cfg.contactEmail + ". Want to leave your details so we can reach you?", chips: ["Book a demo"] };
    if (has(t, /(thank|thanks|ty\b)/)) return { text: "You're welcome! Anything else I can help with?", chips: cfg.quickReplies };
    return { text: "Good question! I'm the demo version of the nx7 assistant, so I can best help with how nx7 works, pricing, the free trial or booking a demo. A trained nx7 bot answers anything about your own business.", chips: cfg.quickReplies };
  }

  function submitLead(lead) {
    var payload = Object.assign({ source: "nx7-widget" }, lead, { page: location.href, ts: new Date().toISOString() });
    try { var all = JSON.parse(localStorage.getItem("nx7_leads") || "[]"); all.push(payload); localStorage.setItem("nx7_leads", JSON.stringify(all)); } catch (e) {}
    var hook = cfg.leadWebhook || window.NX7_LEAD_URL;
    if (hook) fetch(hook, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }).catch(function () {});
    try { window.dispatchEvent(new CustomEvent("nx7:lead", { detail: payload })); } catch (e) {}
  }

  function ask(text) {
    if (!CLIENT && (!cfg.endpoint || state.flow)) return Promise.resolve(brain(text));
    return fetch(cfg.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text, history: history.slice(-12), sessionId: sessionId, page: location.href, clientId: cfg.clientId }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { return { text: j.reply || "Sorry, I didn't catch that.", chips: j.quickReplies }; })
      .catch(function () { return CLIENT ? { text: FALLBACK } : brain(text); });
  }

  function send(text) {
    text = String(text || "").trim();
    if (!text || busy) return;
    if (text === "Start free trial" && cfg.signupUrl) { location.href = cfg.signupUrl; return; }
    busy = true; chips([]);
    bubble("user", text); history.push({ role: "user", content: text }); save();
    var tp = typing(), started = Date.now();
    ask(text).then(function (res) { var delay = Math.min(1400, 450 + res.text.length * 6) - (Date.now() - started); return wait(Math.max(0, delay)).then(function () { return res; }); })
      .then(function (res) { tp.remove(); bubble("bot", res.text); history.push({ role: "assistant", content: res.text }); save(); chips(res.chips || []); busy = false; });
  }

  function open() { W.classList.add("open", "seen"); store.set("seen", 1); var t = root.getElementById("tz"); if (t) t.classList.remove("on"); }
  function close() { W.classList.remove("open"); }
  function toggle() { W.classList.contains("open") ? close() : open(); }

  root.querySelector(".l").onclick = toggle;
  root.querySelectorAll("[data-close]").forEach(function (b) { b.onclick = close; });
  root.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab(b.getAttribute("data-tab")); }; });
  root.querySelector("[data-go]").onclick = function () { tab("chat"); };
  root.querySelector("[data-book]").onclick = function () { if (cfg.bookUrl) window.open(cfg.bookUrl, "_blank", "noopener"); else { tab("chat"); send(cfg.bookLabel); } };
  F.addEventListener("submit", function (e) { e.preventDefault(); var v = I.value; I.value = ""; send(v); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  function applyTheme() {
    var t = cfg.theme;
    if (t === "auto") { var a = document.documentElement.getAttribute("data-theme"); t = a === "dark" || a === "light" ? a : (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
    host.setAttribute("data-theme", t);
  }
  /* ---------- Client mode: load the bot the business trained (name, greeting, logo, quick questions) ---------- */
  function applyProfile(p) {
    if (!p) return;
    if (p.botName) cfg.botName = p.botName;
    if (p.greeting) cfg.greeting = p.greeting;
    if (p.quickReplies && p.quickReplies.length) cfg.quickReplies = p.quickReplies;
    if (p.logo) cfg.logo = p.logo;
    if (p.color && /^#[0-9a-f]{6}$/i.test(p.color)) {
      var c = p.color, st = root.getElementById("brand") || root.appendChild(Object.assign(document.createElement("style"), { id: "brand" }));
      st.textContent = ".l,.hh,.cta,.ch,.ma,.me .b,.f button{background:" + c + "}.av{color:" + c + "}";
    }
    if (p.booking === false) { var bk = root.querySelector("[data-book]"); if (bk) bk.hidden = true; }
    root.querySelectorAll("[data-name]").forEach(function (n) { n.textContent = cfg.botName; });
    root.querySelectorAll("[data-face]").forEach(function (n) { n.innerHTML = face(); });
    var pn = root.querySelector(".p"); if (pn) pn.setAttribute("aria-label", cfg.botName + " chat");
    root.querySelector(".l").setAttribute("aria-label", "Chat with " + cfg.botName);
    if (greeted && !history.length) { M.innerHTML = ""; bubble("bot", cfg.greeting); chips(cfg.quickReplies); }
  }
  function loadProfile() {
    var cached = store.get("profile"); if (cached) applyProfile(cached);
    fetch(cfg.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "profile", clientId: cfg.clientId }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) { if (p && p.botName) { store.set("profile", p); applyProfile(p); } })
      .catch(function () {});
  }

  function boot() {
    document.body.appendChild(host);
    applyTheme();
    if (cfg.theme === "auto") new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    var tz = root.getElementById("tz");
    if (tz) {
      tz.onclick = function (e) { if (e.target.closest(".tzx")) { tz.classList.remove("on"); store.set("seen", 1); W.classList.add("seen"); return; } open(); tab("chat"); };
      if (!store.get("seen") && innerWidth > 700) setTimeout(function () { if (!W.classList.contains("open")) tz.classList.add("on"); }, 4000);
    }
    if (store.get("seen")) W.classList.add("seen");
    if (cfg.openOnLoad) open();
    if (CLIENT) loadProfile();
  }
  if (document.body) boot(); else document.addEventListener("DOMContentLoaded", boot);

  window.nx7 = {
    __loaded: true, open: open, close: close, toggle: toggle,
    send: function (t) { open(); tab("chat"); send(t); },
    lead: function (data) { submitLead(Object.assign({ source: "nx7-form" }, data)); return !!(cfg.leadWebhook || window.NX7_LEAD_URL); }
  };
})();
