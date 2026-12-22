/* Çevrimdışı çalışma: program dosyaları bu cihazda saklanır; internet varken yeni sürüm kendiliğinden alınır. */
const SURUM = "scu-sivil14-1797933214", TEMEL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(TEMEL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k !== SURUM && k !== "scu-cdn").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || /script\.google(usercontent)?\.com$/.test(u.hostname)) return; // Drive eşitlemesi her zaman canlı
  if (u.origin === location.origin) {
    // program: önce ağ (yeni sürüm), yoksa saklanan kopya
    /* Safari yönlendirilmiş yanıtı sayfa olarak kabul etmez: gövdeyi yeni yanıta aktar */
    const temiz = y => y.redirected ? y.blob().then(b => new Response(b, { status: y.status, statusText: y.statusText, headers: y.headers })) : y;
    e.respondWith(fetch(r).then(temiz).then(y => { if (y.ok) { const k = y.clone(); caches.open(SURUM).then(c => c.put(r.mode === "navigate" ? "index.html" : r, k)); } return y; })
      .catch(() => caches.match(r.mode === "navigate" ? "index.html" : r, { ignoreSearch: true }).then(x => x || caches.match("index.html")).then(temiz)));
    return;
  }
  if (/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)) {
    // Excel/PDF kütüphaneleri: saklanan kopya, arkada tazelenir
    e.respondWith(caches.open("scu-cdn").then(c => c.match(r).then(x => { const f = fetch(r).then(y => { if (y.ok || y.type === "opaque") c.put(r, y.clone()); return y; }).catch(() => x); return x || f; })));
  }
});
