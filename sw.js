/* nx7 service worker: makes the site installable and fast, and shows the last version offline. */
const CACHE = "nx7-v39";
const SHELL = ["./", "index.html", "app.html", "login.html", "signup.html", "assets/site.css", "assets/site.js", "assets/chrome.js", "assets/app.js", "assets/auth.js", "nx7-widget.js", "favicon.svg", "manifest.webmanifest", "assets/icons/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;            // never cache Supabase, AI or other sites
  if (/\.(mp4|webm)$/.test(u.pathname)) return;                              // videos stream straight from the network (Safari needs range requests)
  if (r.mode === "navigate" || r.destination === "document") {               // pages: fresh first, cached copy offline
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; }).catch(() => caches.match(r).then(m => m || caches.match("app.html"))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok && !/\.mp4$/.test(u.pathname)) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })));
});
