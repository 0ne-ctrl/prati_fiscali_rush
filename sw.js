// Prati Fiscali Rush service worker: lets the game start offline, without keeping players on old versions.
// - The game page is fetched from the network first (bypassing the browser cache), so a new version
//   shows up on the very next launch; the saved copy is used only offline or on a very slow network.
// - The manifest and the icons are fetched from the network first too, so installing the app always picks
//   up the current name and icon (v1 served them from the cache, so an install could get the old ones).
// - The Silkscreen font is served from the cache; the page asks for it only when it is missing, and the saved
//   style sheet is looked at again once a week (the font files it no longer lists are then deleted).
// - A page or file answered with an error (4xx/5xx) never wins over the saved copy.
// Bump VERSION only when this file's own logic changes; game updates need no bump.
const VERSION = "pfr-v3";
const FONT_REFRESH_MS = 7 * 24 * 3600 * 1000;
const CORE = [
  "./",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-192.png",
  "icons/maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon.png",
];
const SLOW_MS = 4000;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function pageFirst(req) {
  const key = new URL("./", self.registration.scope).href;
  return new Promise((resolve) => {
    let done = false;
    const fallback = () => caches.match(key).then((r) => r || caches.match(req));
    const finish = (r) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(r);
    };
    const timer = setTimeout(() => {
      fallback().then((r) => {
        if (r && !done) {
          done = true;
          resolve(r);
        }
      });
    }, SLOW_MS);
    fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(key, copy));
          finish(res);
        } else fallback().then((r) => finish(r || res)); // an error page only when there is nothing saved
      })
      .catch(() => fallback().then((r) => finish(r || Response.error())));
  });
}
// the network copy (bypassing the browser cache), saved for offline use; the saved copy only when offline
function networkFirst(req) {
  return fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
    .then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    })
    .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || Response.error()));
}
// the font style sheet lists the font files; once a new sheet is saved, files it does not list are deleted
async function pruneFonts(cache, css) {
  const keep = new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]));
  for (const k of await cache.keys())
    if (new URL(k.url).hostname === "fonts.gstatic.com" && !keep.has(k.url)) await cache.delete(k);
}
function cacheFirst(e) {
  const req = e.request;
  const host = new URL(req.url).hostname,
    isSheet = host === "fonts.googleapis.com",
    isFont = isSheet || host === "fonts.gstatic.com";
  return caches.match(req).then((hit) => {
    // saved fonts are used as they are; only the style sheet is looked at again, once it is a week old
    const saved = hit && isSheet ? Date.parse(hit.headers.get("date")) : NaN, // (a sheet saved opaque has no date)
      age = saved ? Date.now() - saved : 0;
    if (hit && isFont && age < FONT_REFRESH_MS) return hit;
    const net = fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") {
        const copy = res.clone(),
          sheet = isSheet && res.type !== "opaque" ? res.clone() : null;
        caches.open(VERSION).then(async (c) => {
          await c.put(req, copy);
          if (sheet) await pruneFonts(c, await sheet.text());
        });
      }
      return res;
    });
    if (hit) {
      e.waitUntil(net.catch(() => {}));
      return hit;
    }
    return net;
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (
    req.mode === "navigate" ||
    (url.origin === scope.origin && (url.pathname === scope.pathname || url.pathname === scope.pathname + "index.html"))
  ) {
    e.respondWith(pageFirst(req));
  } else if (
    url.origin === scope.origin &&
    (url.pathname.endsWith(".webmanifest") || url.pathname.startsWith(scope.pathname + "icons/"))
  ) {
    e.respondWith(networkFirst(req));
  } else if (url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    e.respondWith(cacheFirst(e));
  } else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(cacheFirst(e));
  }
});
