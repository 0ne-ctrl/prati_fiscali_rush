// Injected into the page before the game (tools/golden/run.mjs): makes a run reproducible. Seeded Math.random, a
// clock that only moves when told to (timers, animation frames, Date, performance.now), a recording stand-in for
// Web Audio, recorded vibration, no network.
// (the "honk" class of the horn button is left out of the page hash: a CSS animation takes it off in real time)
(() => {
  const P = window.__PRESET__ || {};
  // ---- seeded random
  let s = (P.seed || 1) >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // ---- hashing
  const fnv = (h, str) => {
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  };
  const G = (window.__G = { audio: 2166136261, audioN: 0, vib: [], errors: [], audioLog: P.keepAudio ? [] : null });
  // ---- manual clock
  let now = 0;
  const EPOCH = P.epoch || Date.UTC(2026, 5, 10, 10, 0, 0);
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(EPOCH + now);
    }
    static now() {
      return EPOCH + now;
    }
  }
  window.Date = FakeDate;
  performance.now = () => now;
  Object.defineProperty(Event.prototype, "timeStamp", { get: () => now });
  let tid = 1;
  const timers = new Map();
  window.setTimeout = (fn, ms = 0, ...a) => {
    timers.set(tid, { at: now + Math.max(0, +ms || 0), fn, a, id: tid });
    return tid++;
  };
  window.setInterval = (fn, ms = 0, ...a) => {
    timers.set(tid, { at: now + Math.max(1, +ms || 0), fn, a, id: tid, every: Math.max(1, +ms || 0) });
    return tid++;
  };
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  let rafs = [];
  window.requestAnimationFrame = (fn) => {
    rafs.push({ id: tid, fn });
    return tid++;
  };
  window.cancelAnimationFrame = (id) => {
    rafs = rafs.filter((r) => r.id !== id);
  };
  const guard = (fn, a) => {
    try {
      fn(...a);
    } catch (e) {
      G.errors.push(String(e && e.stack ? e.stack.split("\n").slice(0, 2).join(" | ") : e));
    }
  };
  const runTimers = () => {
    for (let n = 0; n < 1000; n++) {
      let next = null;
      for (const t of timers.values())
        if (t.at <= now && (!next || t.at < next.at || (t.at === next.at && t.id < next.id))) next = t;
      if (!next) return;
      if (next.every) next.at += next.every;
      else timers.delete(next.id);
      guard(next.fn, next.a);
    }
  };
  window.__advance = (ms) => {
    const end = now + ms;
    while (now < end) {
      now += 1;
      runTimers();
      if (now % 16 === 0) {
        const q = rafs;
        rafs = [];
        for (const r of q) guard(r.fn, [now]);
      }
    }
  };
  window.__flush = runTimers;
  addEventListener("error", (e) => G.errors.push("error: " + e.message));
  addEventListener("unhandledrejection", (e) => G.errors.push("rejection: " + String(e.reason)));
  // ---- recorded audio
  let nodeN = 0;
  const ser = (v) => {
    if (v === null || v === undefined) return String(v);
    if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") return String(v);
    if (typeof v === "function" && v.__path) return v.__path;
    if (typeof v === "function") return "fn";
    if (ArrayBuffer.isView(v) || Array.isArray(v)) {
      let h = 2166136261;
      for (let i = 0; i < v.length; i++) h = fnv(h, String(v[i]));
      return "arr" + v.length + ":" + h;
    }
    try {
      return JSON.stringify(v);
    } catch {
      return "obj";
    }
  };
  const rec = (line) => {
    G.audio = fnv(G.audio, line + "\n");
    G.audioN++;
    if (G.audioLog) G.audioLog.push(now + " " + line);
  };
  function mk(path) {
    const store = {};
    const f = function () {};
    f.__path = path;
    return new Proxy(f, {
      get(t, k) {
        if (k === "__path") return path;
        if (typeof k === "symbol" || k === "then" || k === "toJSON") return undefined;
        if (k in store) return store[k];
        if (k === "currentTime") return now / 1000;
        if (k === "state") return "running";
        if (k === "sampleRate") return 8000;
        if (k === "value") return 0;
        if (k === "baseLatency" || k === "outputLatency") return 0;
        return (store[k] = mk(path + "." + k));
      },
      set(t, k, v) {
        store[k] = v;
        rec(path + "." + String(k) + "=" + ser(v));
        return true;
      },
      has() {
        return true;
      },
      apply(t, th, args) {
        rec(path + "(" + args.map(ser).join(",") + ")");
        if (path.endsWith(".getChannelData")) return (store.__data ||= new Float32Array(8000));
        if (path.endsWith(".resume") || path.endsWith(".suspend") || path.endsWith(".close")) return Promise.resolve();
        if (path.endsWith(".connect")) return args[0];
        return mk("n" + ++nodeN + ":" + path.split(".").pop());
      },
      construct() {
        rec("new " + path);
        return mk("ctx" + ++nodeN);
      },
    });
  }
  window.AudioContext = window.webkitAudioContext = mk("AudioContext");
  // ---- other side effects
  try {
    Object.defineProperty(navigator, "vibrate", {
      value: (p) => {
        G.vib.push(now + ":" + ser(p));
        return true;
      },
      configurable: true,
    });
  } catch {}
  window.fetch = () => Promise.reject(new Error("offline"));
  window.open = () => null;
  try {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "onLine", { get: () => false, configurable: true });
    Object.defineProperty(navigator, "serviceWorker", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "wakeLock", { value: undefined, configurable: true });
  } catch {}
  // ---- stored state for the scenario (only on the first load: a reload inside the scenario keeps what it wrote)
  try {
    if (!sessionStorage.getItem("__golden")) {
      sessionStorage.setItem("__golden", "1");
      localStorage.clear();
      for (const [k, v] of Object.entries(P.storage || {})) localStorage.setItem(k, v);
    }
  } catch {}
  // ---- snapshot
  window.__snap = () => {
    let c = 2166136261;
    for (const cv of document.querySelectorAll("canvas")) {
      try {
        if (!cv.width || !cv.height) continue;
        const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
        let h = 2166136261;
        for (let i = 0; i < d.length; i += 1) {
          h ^= d[i];
          h = Math.imul(h, 16777619) >>> 0;
        }
        c = fnv(c, cv.id + ":" + cv.width + "x" + cv.height + ":" + h + ";");
      } catch {
        c = fnv(c, "err");
      }
    }
    // the page as a canonical string: attributes sorted (their order is not behaviour), comments and scripts left out
    const ser = (n) => {
      if (n.nodeType === 3) return n.data;
      if (n.nodeType !== 1 || n.tagName === "SCRIPT") return "";
      const at = [...n.attributes]
        .map(
          (x) =>
            x.name +
            "=" +
            JSON.stringify(
              x.name === "class"
                ? x.value
                    .split(/\s+/)
                    .filter((c) => c && c !== "honk")
                    .join(" ")
                : x.value,
            ),
        )
        .sort()
        .join(" ");
      let out = "<" + n.tagName + " " + at + ">";
      for (const ch of n.childNodes) out += ser(ch);
      return out + "</>";
    };
    const html = ser(document.body);
    return { c, d: fnv(2166136261, html), a: G.audio, v: G.vib.length, html: window.__KEEP_HTML ? html : undefined };
  };
  window.__final = () => {
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) ls[localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
    return { storage: ls, vib: G.vib, audio: G.audio, audioN: G.audioN, errors: G.errors, audioLog: G.audioLog };
  };
  // buttons a person could press now: visible, enabled and not covered
  window.__buttons = () => {
    const out = [];
    const all = document.querySelectorAll("button, a[href], input, select, [role=button]");
    let i = 0;
    for (const el of all) {
      const idx = i++;
      if (el.disabled || el.offsetParent === null) continue;
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      if (!top || !(el === top || el.contains(top))) continue;
      out.push({ idx, x, y, id: el.id || "", text: (el.textContent || "").trim().slice(0, 30), tag: el.tagName });
    }
    return out;
  };
})();
