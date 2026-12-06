// Prati Fiscali Rush service worker: lets the game start offline, without keeping players on old versions.
// - The game page is fetched from the network first (bypassing the browser cache), so a new version
//   shows up on the very next launch; the saved copy is used only offline or on a very slow network.
// - The manifest and the icons are fetched from the network first too, so installing the app always picks
//   up the current name and icon (v1 served them from the cache, so an install could get the old ones).
// - The Silkscreen font is served from the cache and refreshed in the background.
// Bump VERSION only when this file's own logic changes; game updates need no bump.
const VERSION = "pfr-v2";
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
        }
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(res);
        }
      })
      .catch(() => {
        clearTimeout(timer);
        fallback().then((r) => {
          if (!done) {
            done = true;
            resolve(r || Response.error());
          }
        });
      });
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
function cacheFirst(e) {
  const req = e.request;
  return caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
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
