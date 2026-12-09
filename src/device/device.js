// Phone features, kept apart from the game so other features can call them:
//  - buzz(kind): vibration on splats and crashes, with an on/off setting remembered in localStorage
//    ("piccioni-vibra"). Phones without navigator.vibrate (iPhones) simply never buzz, and the
//    setting button is hidden there.
//  - the installable web app: registers sw.js (offline play), offers an "Install" button on the
//    title screen (Android prompt, or a how-to card on iPhone), and reloads to a new version when
//    the game comes back to the foreground on the title screen.
// Text lives here in Italian and English; the game calls deviceLang(lang) from applyLang().
import { KEYS, readText, writeText } from "../core/storage.js";

const TX = {
  it: {
    v1: "VIBRA: SÌ",
    v0: "VIBRA: NO",
    inst: "INSTALLA",
    instH: "Installa il gioco",
    iosA: "Tocca <b>Condividi</b> (il quadrato con la freccia in su) in basso nella barra di Safari.",
    iosB: "Scegli <b>Aggiungi alla schermata Home</b> e poi <b>Aggiungi</b>.",
    iosC: "Il gioco si apre a tutto schermo dall'icona e funziona anche senza connessione.",
    ok: "OK",
    upd: "NUOVA VERSIONE...",
  },
  en: {
    v1: "VIBRATE: ON",
    v0: "VIBRATE: OFF",
    inst: "INSTALL",
    instH: "Install the game",
    iosA: "Tap <b>Share</b> (the square with the arrow pointing up) in Safari's bar at the bottom.",
    iosB: "Choose <b>Add to Home Screen</b>, then <b>Add</b>.",
    iosC: "The game opens full screen from its icon and works offline too.",
    ok: "OK",
    upd: "NEW VERSION...",
  },
};
let lang = "it";
const L = (k) => (TX[lang] || TX.it)[k];

// vibration
const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
let vibOn = readText(KEYS.vibration) !== "0";
// patterns in ms: [buzz, pause, buzz, ...]
const PATTERNS = {
  splat: [35],
  crash: [70, 40, 110],
  over: [120, 60, 260],
  tap: [15],
  pick: [12],
  near: [22],
  big: [40, 30, 40, 30, 90],
};
let lastBuzz = 0;
export function buzz(kind = "tap") {
  if (!canVibrate || !vibOn || document.hidden) return;
  const now = performance.now();
  // a burst of hits in the same instant feels like one long rattle: keep it to one buzz
  if (kind !== "over" && now - lastBuzz < 90) return;
  lastBuzz = now;
  try {
    navigator.vibrate(PATTERNS[kind] || kind);
  } catch {}
}

function setVib(v) {
  vibOn = v;
  writeText(KEYS.vibration, v ? "1" : "0");
  if (v) buzz("tap");
  else
    try {
      navigator.vibrate(0);
    } catch {}
  paint();
}

// look: these buttons reuse the game's outlined-button style
const CSS = `
.pfr-b{font:400 12px Silkscreen,ui-monospace,monospace;min-height:44px;padding:10px 12px;background:transparent;color:var(--ink);border:2px solid #e3a948;cursor:pointer}
.pfr-b.sm{font-size:11px;min-height:44px;padding:6px 10px}
.pfr-b[hidden]{display:none}
@media (max-width:400px){.ov .row:has(.pfr-vib){gap:6px}.ov .row:has(.pfr-vib) .mute,.ov .row .pfr-vib{font-size:10px;padding:8px 7px}.ov .row:has(.pfr-vib) .lang span{padding:0 8px}}
/* the tutorial card used to sit on top of the pause screen and hide its Resume button */
#cab:has(#pause:not([hidden])) .tut{display:none}
#pfr-ios{z-index:5;background:rgba(36,16,12,.94)}
#pfr-ios ol{margin:0;padding-left:20px;display:grid;gap:8px}
#pfr-ios h2{margin:0 0 8px;font-size:18px;color:var(--gold)}
#pfr-upd{position:absolute;left:0;right:0;top:40%;z-index:6;text-align:center;color:var(--gold);font:700 16px Silkscreen,ui-monospace,monospace;text-shadow:2px 2px 0 #8a2c14}
`;

const vibBtns = [];
let instBtn = null,
  iosCard = null;
const standalone = () =>
  matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let deferredPrompt = null;
const topLevel = (() => {
  try {
    return window.top === window;
  } catch {
    return false;
  }
})();

function paint() {
  for (const b of vibBtns) {
    b.textContent = L(vibOn ? "v1" : "v0");
    b.setAttribute("aria-pressed", vibOn ? "true" : "false");
  }
  if (instBtn) {
    instBtn.textContent = L("inst");
    // only when the game can be installed (Android's prompt, or Safari on an iPhone) and is not already running as an app
    const show = !standalone() && topLevel && !!(deferredPrompt || isIOS);
    for (const id of ["o-app-h", "o-app"]) document.getElementById(id).hidden = !show;
  }
  if (iosCard) for (const el of iosCard.querySelectorAll("[data-pt]")) el.innerHTML = L(el.dataset.pt);
}
export function deviceLang(l) {
  lang = l;
  paint();
}

function stopTap(el) {
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
}

function makeIosCard() {
  const d = document.createElement("div");
  d.className = "ov shop";
  d.id = "pfr-ios";
  d.hidden = true;
  d.innerHTML = `<div class="card"><h2 data-pt="instH"></h2><ol><li data-pt="iosA"></li><li data-pt="iosB"></li></ol><p style="margin-top:10px" data-pt="iosC"></p></div><button class="big" data-pt="ok"></button>`;
  stopTap(d);
  d.querySelector("button").addEventListener("click", () => {
    d.hidden = true;
  });
  document.getElementById("cab").appendChild(d);
  return d;
}

async function install() {
  if (deferredPrompt) {
    const p = deferredPrompt;
    deferredPrompt = null;
    try {
      await p.prompt();
      await p.userChoice;
    } catch {}
    paint();
  } else if (isIOS) {
    iosCard = iosCard || makeIosCard();
    paint();
    iosCard.hidden = false;
  }
}

// staying up to date: when the game comes back on screen at the title, look at the newest index.html and reload
// into it when its build id (the <meta name="pfr-build"> that tools/build.mjs writes) is not the one this page was
// loaded with. The id is read from the page that is actually running, so a copy served from the cache is noticed
// as old. Saves live in localStorage, so nothing is lost. (The dev server's id is "dev": it never reloads.)
const BUILD_RE = /<meta name="pfr-build" content="([^"]*)"/;
const loadedBuild = () => document.querySelector('meta[name="pfr-build"]')?.content || "dev";
let lastCheck = 0;
async function latestBuild() {
  try {
    const r = await fetch(location.pathname, { cache: "no-store" });
    if (!r.ok || !r.body) return null;
    // the id is in the head: read just the start of the page
    const rd = r.body.getReader(),
      dec = new TextDecoder();
    let head = "";
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      head += dec.decode(value, { stream: true });
      const m = head.match(BUILD_RE);
      if (m) {
        rd.cancel().catch(() => {});
        return m[1];
      }
      if (head.length > 20000) break;
    }
    rd.cancel().catch(() => {});
  } catch {
    // offline: try again next time
  }
  return null;
}
async function checkUpdate() {
  const mine = loadedBuild();
  if (mine === "dev" || !navigator.onLine || Date.now() - lastCheck < 60000) return;
  lastCheck = Date.now();
  const s = await latestBuild();
  const title = document.getElementById("title");
  if (s && s !== mine && title && !title.hidden) {
    const n = document.createElement("div");
    n.id = "pfr-upd";
    n.textContent = L("upd");
    document.getElementById("cab").appendChild(n);
    setTimeout(() => location.reload(), 400);
  }
}

export function initDevice() {
  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  // vibration toggle beside every audio button (title, game over, pause); hidden where phones can't vibrate
  if (canVibrate) {
    for (const m of document.querySelectorAll(".mute:not(.tutb)")) {
      const b = document.createElement("button");
      b.className = "pfr-b pfr-vib";
      b.type = "button";
      b.addEventListener("click", () => setVib(!vibOn));
      stopTap(b);
      m.after(b);
      vibBtns.push(b);
    }
  }

  // install button in the options sheet (shell.html, #instbtn), shown only while installing is possible
  instBtn = document.getElementById("instbtn");
  if (instBtn) instBtn.addEventListener("click", install);
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // Chrome's own mini-bar stays away: the Install button in the options does the same
    deferredPrompt = e;
    paint();
  });
  addEventListener("appinstalled", () => {
    deferredPrompt = null;
    paint();
  });

  // offline play: only when served as a real page (not inside a preview frame)
  if (topLevel && "serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" }).catch(() => {});
      // On the very first visit the menus' font arrives before the service worker is in charge, so it would not be
      // kept for offline play until the second visit: ask for it again once the worker is there, and it keeps it.
      // (only what is missing from the cache is fetched, so a normal launch costs no font traffic)
      const keepFonts = async () => {
        try {
          for (const link of document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]')) {
            const saved = await caches.match(link.href);
            const css = await (
              saved && saved.type !== "opaque" ? saved : await fetch(link.href, { mode: "cors" })
            ).text();
            for (const m of css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g))
              if (!(await caches.match(m[1]))) fetch(m[1], { mode: "cors" }).catch(() => {});
          }
        } catch {
          // offline or blocked: the menus fall back to the phone's own monospace font
        }
      };
      if (navigator.serviceWorker.controller) keepFonts();
      else navigator.serviceWorker.addEventListener("controllerchange", keepFonts, { once: true });
    });
    checkUpdate();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        try {
          navigator.vibrate && navigator.vibrate(0);
        } catch {}
      } else checkUpdate();
    });
  }
  paint();
}
