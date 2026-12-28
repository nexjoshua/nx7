/* nx7 shared page frame: nav + footer. Include right after <nav id="nav"></nav>.
   Each page sets <body data-page="home|features|integrations|solutions|pricing|resources|ainex"> */
(function () {
  var LOGO = '<svg viewBox="6 18 184 180" aria-hidden="true"><line x1="62" y1="52" x2="156" y2="52" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><line x1="156" y1="52" x2="78" y2="164" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><circle cx="38" cy="52" r="24" fill="none" stroke="currentColor" stroke-width="12"/><circle cx="156" cy="52" r="30" fill="currentColor"/><circle cx="78" cy="164" r="30" fill="currentColor"/></svg>';
  window.NX7_LOGO = LOGO;
  // where demo requests from the chat and the "Book a demo" form go (Google Apps Script "nx7 Leads": sheet + email)
  window.NX7_LEAD_URL = "https://script.google.com/macros/s/AKfycby2Gh2FrJwSF5lb79sZH5sSDpqFMmJO9VANaMlgOTW4HM5CI_DmcT_p78-FxnhpK5Qn/exec";
  var page = document.body.getAttribute("data-page") || "";
  var links = [["how", "how-it-works.html", "How it works"], ["features", "features.html", "Features"], ["integrations", "integrations.html", "Integrations"], ["solutions", "solutions.html", "Solutions"], ["pricing", "pricing.html", "Pricing"], ["work", "work.html", "Work"], ["games", "games.html", "Games"], ["resources", "resources.html", "Resources"], ["hire", "hire.html", "Hire"]];
  // Ainex brand logos: a full URL, or a file name in assets/img/brands/. Empty = letter badge.
  var BRAND = {
    ainexbot: "https://ainexbot.com/favicon.ico?v=5",
    ainexdev: "https://ainexdev.com/images/favicons/favicon.svg",
    ainexdigital: "https://ainex.digital/images/logo-x.png"
  };
  var badge = function (k, letter) {
    var src = BRAND[k]; if (!src) return "<i>" + letter + "</i>";
    if (!/^https?:/.test(src)) src = "assets/img/brands/" + src;
    // if a logo fails to load, fall back to the letter badge
    return '<i class="bimg"><img src="' + src + '" alt="" onerror="this.parentNode.className=\'\';this.parentNode.textContent=\'' + letter + '\'"></i>';
  };
  window.NX7_BADGE = badge;
  // signed in already? (Supabase keeps the session in localStorage as sb-<project>-auth-token)
  var me = null;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (/^sb-.+-auth-token$/.test(k)) { var t = JSON.parse(localStorage.getItem(k)); var u = t && (t.user || (t.currentSession && t.currentSession.user)); if (u) { var m = u.user_metadata || {}; me = { name: m.full_name || m.name || u.email || "", avatar: m.avatar_url || m.picture || "" }; } }
    }
  } catch (e) {}
  var esc = function (x) { return String(x || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var meChip = me ? '<a class="mechip" href="app.html#overview" title="Go to your dashboard">' + (me.avatar ? '<img src="' + esc(me.avatar) + '" alt="" referrerpolicy="no-referrer">' : '<span>' + esc((me.name || "?").charAt(0).toUpperCase()) + '</span>') + 'Dashboard</a>' : "";
  var nav = document.getElementById("nav");
  if (nav) {
    nav.innerHTML =
      '<div class="wrap">' +
      '<a class="logo" href="index.html" aria-label="nx7 home">' + LOGO + 'nx7</a>' +
      '<div class="links">' +
      links.map(function (l) { return '<a href="' + l[1] + '"' + (page === l[0] ? ' aria-current="page"' : "") + ">" + l[2] + (l[0] === "games" ? '<em class="navsoon new">New</em>' : "") + "</a>"; }).join("") +
      '<div class="dd"><button type="button" aria-haspopup="true"' + (page === "ainex" ? ' aria-current="page"' : "") + '>Ainex</button><div class="menu">' +
      '<a href="ainex.html#ainexbot">' + badge("ainexbot", "A") + '<div><b>Ainexbot</b><span>CRM, booking, automations, dashboards</span></div></a>' +
      '<a href="ainex.html#ainexdev">' + badge("ainexdev", "D") + '<div><b>ainexdev</b><span>My personal portfolio</span></div></a>' +
      '<a href="ainex.html#ainexdigital">' + badge("ainexdigital", "T") + '<div><b>ainexdigital</b><span>Hire a full team: ads, content, SEO</span></div></a>' +
      "</div></div>" +
      (me ? '<a class="mob" href="app.html#overview">Go to dashboard</a>' : '<a class="mob" href="login.html">Log in</a><a class="mob" href="signup.html">Start free trial</a>') +
      "</div>" +
      '<div class="navr">' + (me ? meChip : '<a class="btn o" href="login.html">Log in</a><a class="btn" href="signup.html">Start free trial</a>') + '</div>' +
      '<button class="tog" type="button" id="tog" aria-label="Switch between light and dark mode"><svg class="mo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="su" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>' +
      '<button class="burger" type="button" aria-label="Menu" id="burger">☰</button>' +
      '</div><div class="prog" id="prog"></div>';
  }
  window.NX7_FOOTER = function () {
    var f = document.getElementById("footer");
    if (!f) return;
    f.innerHTML =
      '<div class="wrap">' +
      '<div><a class="logo" href="index.html">' + LOGO + 'nx7</a><p style="margin:0;max-width:34ch">AI chat agents for Messenger, Instagram, WhatsApp and your website, plus games for Roblox and the web. Part of the Ainex family.</p>' +
      '<div class="soc" aria-label="nx7 on social media">' +
      '<a href="https://www.facebook.com/profile.php?id=61597661765356" target="_blank" rel="noopener" aria-label="Facebook" title="Facebook"><i class="fa-brands fa-facebook-f"></i></a>' +
      '<a href="https://www.instagram.com/ainexdev/" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram"><i class="fa-brands fa-instagram"></i></a>' +
      '<a href="https://www.tiktok.com/@ainexbot" target="_blank" rel="noopener" aria-label="TikTok" title="TikTok"><i class="fa-brands fa-tiktok"></i></a>' +
      '<a href="https://www.youtube.com/@ainexseven" target="_blank" rel="noopener" aria-label="YouTube" title="YouTube"><i class="fa-brands fa-youtube"></i></a>' +
      '<a href="https://www.linkedin.com/company/144280990" target="_blank" rel="noopener" aria-label="LinkedIn" title="LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>' +
      '</div></div>' +
      '<div><b>Product</b><a href="features.html">Features</a><a href="integrations.html">Integrations</a><a href="pricing.html">Pricing</a><a href="index.html#film">Watch the demo</a><a href="hire.html">nx7 Hire</a><a href="games.html">nx7 Games</a></div>' +
      '<div><b>Games</b><a href="games.html#nxzero">NX ZERO</a><a href="https://goanddo.nxsvn.com" target="_blank" rel="noopener">Go &amp; Do</a><a href="games.html">Build a game</a></div><div><b>Solutions</b><a href="solutions.html#va">Virtual assistants</a><a href="solutions.html#hvac">Aircon and HVAC</a><a href="solutions.html#clinic">Clinics</a><a href="solutions.html#salon">Salons and spas</a><a href="solutions.html#shop">Online shops</a></div>' +
      '<div><b>Ainex</b><a href="ainex.html#ainexbot">Ainexbot</a><a href="https://ainexdev.com" target="_blank" rel="noopener">ainexdev (portfolio)</a><a href="ainex.html#ainexdigital">ainexdigital</a></div>' +
      '<div><b>Company</b><a href="work.html">Work by Joshua</a><a href="https://ainexbot.com" target="_blank" rel="noopener">Ainexbot</a><a href="resources.html">Resources</a><a href="resources.html#faq">FAQ</a><a href="resources.html#contact">Contact</a><a href="login.html">Log in</a></div>' +
      '<div class="bot"><span>© 2026 nx7 by Ainexbot. All rights reserved.</span><span><a href="privacy.html">Privacy</a> · <a href="mailto:shuakai15@gmail.com">shuakai15@gmail.com</a></span></div>' +
      "</div>";
  };
})();
