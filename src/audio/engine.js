// Engine sounds: one synthesised engine per vehicle, Web Audio only (no files).
// Each engine is a pulse train shaped like one 720-degree four-stroke cycle (one pulse per cylinder firing, at the
// real firing angles: so the V-twin lopes, the single putters, the four buzzes), played at rpm/120 Hz, then given
// grit (waveshaper), a body (fixed exhaust resonances: they stay put while the pitch moves, like a real pipe) and a
// bit of pulse-synchronous noise (intake, valve and diesel clatter), a slow random wobble of the revs (no two
// firings alike) and, for the cars, the steady roar of intake and tyres. A gearbox / CVT model (gearbox.js) turns
// the game speed and the steering into rpm, so you hear idle at the lights, the warm-up going up through the gears,
// a kick-down when you swerve, the CVT scream of scooters and the turbo.
// Everything goes to the effects bus: the engine is part of the game, not of the music, so "effects only" keeps it
// and "off" silences it. It sits under the effects, is a little lower while the music plays, and settles quieter
// when you cruise at a steady speed so it never drones.
//
// Usage from the game: const ENG = makeEngine({ ac, out, noise, sfx, music, lang });  then, every frame (also when
// paused): ENG.tick(dt, { st, speed, paused, turbo, car, bike, stopped, x, lane, steerMax }).  ENG.rev(id) plays a short start-and-rev
// sample (garage), ENG.demo(id) a longer one (debug menu). Unknown vehicle ids fall back to a sensible default
// (bikes to the scooter, everything else to the city car), so new vehicles or skins work without changes here.

import { Gearbox } from "./gearbox.js";

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;

// p: firing angles in degrees over a 720 cycle (a: relative strength); w: width of each firing pulse (narrow = raspy
// and buzzy, wide = round and muffled); idle/max rpm; gears: km/h per 1000 rpm, spread over the speeds the game uses
// (empty = CVT, with eng = rpm where the clutch engages); up: where it changes up (fraction of max); lp: lowpass base
// + per-rpm (the silencer: cars are muffled, bikes open); peaks: [Hz, Q, dB] body; drive: waveshaper grit;
// nz: noise ticking with each firing [band Hz, Q, level]; roar: steady intake / tyre roar [band Hz, Q, level];
// jit: cycle-to-cycle unsteadiness of the revs (what makes it sound mechanical and not like a synth); lope: idle
// unsteadiness; vol: loudness trim (balanced for a phone speaker); pops: crackles; whine: CVT belt whine;
// diesel: knock in the firing noise; spool: turbo whistle that rises with load and revs (and a pssh changing up).
// A phone speaker plays almost nothing under 300 Hz, so what tells the vehicles apart has to live above that: the
// cars are muffled hums with a roar under them, the jeep a lumpy V8 burble, the bikes raspy and open.
export const ENGINES = {
  // small red city car: a smooth 1.2 four behind a proper silencer, a round hum with some intake roar
  red: {
    p: [0, 180, 360, 540],
    a: [1, 0.95, 0.98, 0.93],
    w: 0.032,
    idle: 850,
    max: 6200,
    gears: [6, 10, 14.5, 19.5, 25, 31],
    up: 0.62,
    lp: [300, 0.12],
    peaks: [
      [420, 1.3, 6],
      [950, 2.2, 2],
    ],
    drive: 1.4,
    nz: [1400, 1, 0.03],
    roar: [750, 0.8, 0.05],
    jit: 0.006,
    lope: 0.01,
    vol: 1.15,
  },
  // black 4x4: a big 2.8 four-cylinder turbo diesel: low and slow-revving, a deep thrum with the diesel knock
  // ticking on every firing, the turbo whistling as it pulls and a "pssh" from the wastegate when it changes up
  jeep: {
    p: [0, 180, 360, 540],
    a: [1, 0.86, 0.97, 0.82],
    w: 0.045,
    idle: 720,
    max: 4300,
    gears: [7.2, 12.3, 18.8, 26.5, 34],
    up: 0.64,
    lp: [190, 0.1],
    peaks: [
      [260, 1.1, 7],
      [480, 1.6, 4],
    ],
    drive: 2.2,
    nz: [1900, 1.4, 0.09],
    roar: [380, 0.8, 0.05],
    jit: 0.01,
    lope: 0.025,
    vol: 1.15,
    diesel: 1,
    spool: 1,
  },
  // microcar: a two-cylinder diesel with a CVT, all rattle and clatter, flat out most of the time
  micro: {
    p: [0, 360],
    a: [1, 0.9],
    w: 0.02,
    idle: 950,
    max: 3700,
    eng: 2300,
    lp: [900, 0.3],
    peaks: [
      [1250, 3, 6],
      [2900, 4, 3],
    ],
    drive: 1.8,
    nz: [3200, 1.6, 0.2],
    jit: 0.015,
    lope: 0.03,
    vol: 1.35,
    diesel: 1,
  },
  // convertible: a smooth, raspy sporty straight six that loves to rev; crackles when it changes up
  cabrio: {
    p: [0, 120, 240, 360, 480, 600],
    a: [1, 0.96, 0.98, 0.95, 1, 0.97],
    w: 0.02,
    idle: 900,
    max: 7400,
    gears: [4.6, 7.7, 11, 14.7, 18.3, 22],
    up: 0.72,
    lp: [450, 0.22],
    peaks: [
      [720, 1.8, 5],
      [1700, 2.5, 3],
    ],
    drive: 2.1,
    nz: [2000, 1.3, 0.04],
    roar: [950, 0.9, 0.04],
    jit: 0.005,
    lope: 0.008,
    vol: 0.62,
    pops: 1,
  },
  // high-wheel scooter: a 125 single through a CVT, thin and buzzy, with a little belt whine
  scoot: {
    p: [0],
    a: [1],
    w: 0.012,
    idle: 1700,
    max: 9200,
    eng: 4600,
    lp: [650, 0.13],
    peaks: [
      [1150, 2.5, 6],
      [2500, 3, 2],
    ],
    drive: 1.7,
    nz: [2600, 1.2, 0.06],
    jit: 0.01,
    lope: 0.03,
    vol: 1,
    whine: 1,
  },
  // maxi-scooter: a fat 400 single, deeper thump, same CVT
  maxi: {
    p: [0],
    a: [1],
    w: 0.014,
    idle: 1400,
    max: 7800,
    eng: 3700,
    lp: [430, 0.12],
    peaks: [
      [620, 1.8, 6],
      [1400, 2.5, 3],
    ],
    drive: 2.2,
    nz: [1500, 1.2, 0.06],
    jit: 0.012,
    lope: 0.035,
    vol: 0.85,
    whine: 0.6,
  },
  // enduro bike: a big air-cooled 90-degree V-twin, firing 270/450 degrees apart: the famous lumpy lope at idle,
  // a deep bark when it pulls, and a pop or two on the overrun
  guzzi: {
    p: [0, 270],
    a: [1, 0.95],
    w: 0.022,
    idle: 1100,
    max: 8000,
    gears: [4.6, 7.8, 11.1, 14.8, 18.5, 22.5],
    up: 0.66,
    lp: [320, 0.16],
    peaks: [
      [540, 1.6, 6],
      [1250, 2.4, 3],
    ],
    drive: 2.6,
    nz: [950, 1.1, 0.07],
    jit: 0.015,
    lope: 0.06,
    vol: 0.8,
    pops: 0.6,
  },
};
const fallback = (id, bike) =>
  ENGINES[id] || (bike || /scoot|moto|bike|vespa/i.test(id || "") ? ENGINES.scoot : ENGINES.red);

const TX = {
  it: {
    dgEng: "Motori",
    dgEngHint: "Tocca un mezzo per sentirne il motore: avvio, sgasata e marce.",
    red: "Rossa",
    jeep: "Jeep nera",
    micro: "Microcar",
    cabrio: "Cabrio",
    scoot: "Scooter",
    maxi: "Maxi",
    guzzi: "Enduro bike",
  },
  en: {
    dgEng: "Engines",
    dgEngHint: "Tap a vehicle to hear its engine: start, rev and gears.",
    red: "Red car",
    jeep: "Black 4x4",
    micro: "Microcar",
    cabrio: "Convertible",
    scoot: "Scooter",
    maxi: "Maxi",
    guzzi: "Enduro bike",
  },
};

// one 720-degree cycle as a PeriodicWave: a sharp, slightly asymmetric bump per firing
const waveCache = new Map();
function cycleWave(ac, E) {
  const key = E.p.join() + "|" + E.a.join() + "|" + E.w;
  let pw = waveCache.get(ac) && waveCache.get(ac)[key];
  if (pw) return pw;
  const N = 2048,
    s = new Float32Array(N),
    HN = 360;
  for (let i = 0; i < E.p.length; i++) {
    const c = E.p[i] / 720;
    for (let j = 0; j < N; j++) {
      let x = j / N - c;
      x -= Math.floor(x); // 0..1 after the firing
      // fast rise, exponential decay, with a small negative rebound (the pressure wave in the pipe)
      s[j] +=
        E.a[i] *
        (Math.exp(-x / E.w) * (1 - Math.exp(-x / (E.w * 0.15))) - 0.25 * Math.exp(-Math.abs(x - E.w * 3) / E.w));
    }
  }
  let m = 0;
  for (let j = 0; j < N; j++) m += s[j];
  m /= N;
  const re = new Float32Array(HN),
    im = new Float32Array(HN);
  for (let k = 1; k < HN; k++) {
    let a = 0,
      b = 0;
    for (let j = 0; j < N; j += 2) {
      const ph = (2 * Math.PI * k * j) / N,
        v = s[j] - m;
      a += v * Math.cos(ph);
      b += v * Math.sin(ph);
    }
    re[k] = a / N;
    im[k] = b / N;
  }
  pw = ac.createPeriodicWave(re, im);
  if (!waveCache.has(ac)) waveCache.set(ac, {});
  waveCache.get(ac)[key] = pw;
  return pw;
}
function shaperCurve(drive) {
  const n = 1024,
    c = new Float32Array(n),
    k = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(drive * x) / k;
  }
  return c;
}

export function makeEngine(api) {
  // api: ac() -> AudioContext|null, out() -> destination node (effects bus), noise() -> 1 s white-noise buffer,
  // sfx() -> effects allowed, music() -> music playing mode, lang() -> "it"|"en"
  let live = 0; // sources started and not yet stopped (for tests: should be 0 outside a run)
  const started = (n) => {
    live++;
    n.onended = () => {
      live--;
    };
  };

  // a voice: one engine, built when a run starts (or for a preview) and thrown away when it ends
  function voice(E, level) {
    const ac = api.ac(),
      t = ac.currentTime;
    const v = { E, ac, nodes: [], srcs: [], rpm: E.idle, dead: false };
    const add = (n) => (v.nodes.push(n), n);
    const src = (n) => (v.srcs.push(n), started(n), n);
    v.out = add(ac.createGain());
    v.out.gain.value = 0;
    v.out.connect(api.out());
    v.gain = add(ac.createGain());
    v.gain.gain.value = 1;
    v.gain.connect(v.out); // throttle / shift dips
    // body: lowpass that opens with rpm and throttle, then fixed resonances, then a gentle highpass so nothing
    // below what a phone can play wastes headroom
    const hp = add(ac.createBiquadFilter());
    hp.type = "highpass";
    hp.frequency.value = 160;
    hp.Q.value = 0.6;
    hp.connect(v.gain);
    let last = hp;
    for (const [f, q, db] of E.peaks) {
      const p = add(ac.createBiquadFilter());
      p.type = "peaking";
      p.frequency.value = f;
      p.Q.value = q;
      p.gain.value = db;
      p.connect(last);
      last = p;
    }
    v.lp = add(ac.createBiquadFilter());
    v.lp.type = "lowpass";
    v.lp.Q.value = 0.9;
    v.lp.connect(last);
    const sh = add(ac.createWaveShaper());
    sh.curve = shaperCurve(E.drive);
    sh.oversample = "2x";
    sh.connect(v.lp);
    const pre = add(ac.createGain());
    pre.gain.value = 0.9;
    pre.connect(sh);
    v.osc = src(ac.createOscillator());
    v.osc.setPeriodicWave(cycleWave(ac, E));
    v.osc.frequency.value = E.idle / 120;
    v.osc.connect(pre);
    // noise, gated by the same pulse train so it ticks with each firing (diesel: lots of it)
    v.nz = src(ac.createBufferSource());
    v.nz.buffer = api.noise();
    v.nz.loop = true;
    const bp = add(ac.createBiquadFilter());
    bp.type = "bandpass";
    bp.frequency.value = E.nz[0];
    bp.Q.value = E.nz[1];
    const ng = add(ac.createGain());
    ng.gain.value = E.nz[2] * 0.3;
    v.mod = src(ac.createOscillator());
    v.mod.setPeriodicWave(cycleWave(ac, E));
    v.mod.frequency.value = E.idle / 120;
    const md = add(ac.createGain());
    md.gain.value = E.nz[2] * (E.diesel ? 1.4 : 0.8);
    v.nz.connect(bp).connect(ng).connect(v.gain);
    v.mod.connect(md).connect(ng.gain);
    // turbo whistle (quiet, high, rises with boost) and CVT belt whine for the scooters
    v.wh = src(ac.createOscillator());
    v.wh.type = "sine";
    v.wh.frequency.value = 1800;
    v.whg = add(ac.createGain());
    v.whg.gain.value = 0;
    v.wh.connect(v.whg).connect(v.out);
    // jitter: slow random wobble of the revs, so no two firings are quite alike (a pure tone sounds like a synth)
    v.jn = src(ac.createBufferSource());
    v.jn.buffer = api.noise();
    v.jn.loop = true;
    const jl = add(ac.createBiquadFilter());
    jl.type = "lowpass";
    jl.frequency.value = 28;
    v.jg = add(ac.createGain());
    v.jg.gain.value = 0;
    v.jn.connect(jl).connect(v.jg);
    v.jg.connect(v.osc.frequency);
    v.jg.connect(v.mod.frequency);
    // roar: the steady whoosh of intake and tyres under a car engine, louder with throttle and revs
    v.rn = src(ac.createBufferSource());
    v.rn.buffer = api.noise();
    v.rn.loop = true;
    const rb = add(ac.createBiquadFilter());
    rb.type = "bandpass";
    rb.frequency.value = E.roar ? E.roar[0] : 800;
    rb.Q.value = E.roar ? E.roar[1] : 1;
    v.rg = add(ac.createGain());
    v.rg.gain.value = 0;
    v.rn.connect(rb).connect(v.rg).connect(v.gain);
    for (const n of [v.osc, v.nz, v.mod, v.wh]) n.start(t);
    // the noise sources start at different points of the buffer, so they do not move together
    v.jn.start(t, 0.31);
    v.rn.start(t, 0.67);
    v.level = level;
    return v;
  }
  // set rpm/throttle on a voice, smoothed by tc seconds, at audio time `at`
  function drive(v, rpm, thr, tc, at, boost = 0) {
    const E = v.E,
      f = rpm / 120;
    v.osc.frequency.setTargetAtTime(f, at, tc);
    v.mod.frequency.setTargetAtTime(f, at, tc);
    v.lp.frequency.setTargetAtTime(clamp(E.lp[0] + E.lp[1] * rpm * (0.55 + 0.6 * thr), 200, 9000), at, tc);
    const r = clamp((rpm - E.idle) / (E.max - E.idle), 0, 1);
    v.gain.gain.setTargetAtTime(0.8 + 0.2 * thr + 0.15 * r, at, tc);
    v.jg.gain.setTargetAtTime(f * (E.jit || 0) * 35, at, tc);
    if (E.roar) v.rg.gain.setTargetAtTime(E.roar[2] * (0.25 + 0.75 * thr) * (0.35 + r), at, tc);
    const whine = E.whine ? E.whine * 0.004 * r : 0,
      spool = E.spool ? E.spool * 0.0035 * thr * thr * (0.2 + r) : 0;
    v.whg.gain.setTargetAtTime(whine + spool + boost * 0.006, at, 0.15);
    v.wh.frequency.setTargetAtTime(
      E.whine && !boost
        ? 900 + rpm * 0.25
        : E.spool
          ? 2300 + thr * r * 2600 + boost * 900
          : 1900 + boost * 1500 + r * 900,
      at,
      E.spool ? 0.35 : 0.2,
    );
  }
  function fadeOut(v, sec) {
    if (!v || v.dead) return;
    v.dead = true;
    const t = v.ac.currentTime,
      g = v.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + sec);
    for (const s of v.srcs) {
      try {
        s.stop(t + sec + 0.05);
      } catch {}
    }
    setTimeout(
      () => {
        for (const n of v.nodes) {
          try {
            n.disconnect();
          } catch {}
        }
        for (const s of v.srcs) {
          try {
            s.disconnect();
          } catch {}
        }
      },
      (sec + 0.3) * 1000,
    );
  }
  // a crackle on the overrun: a few short filtered noise pops
  function pops(v, n) {
    const ac = v.ac,
      t0 = ac.currentTime;
    for (let i = 0; i < n; i++) {
      const t = t0 + 0.03 + i * (0.05 + Math.random() * 0.07),
        s = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      f.type = "bandpass";
      f.frequency.value = 900 + Math.random() * 1400;
      f.Q.value = 1.5;
      g.gain.setValueAtTime(0.05 + Math.random() * 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      s.buffer = api.noise();
      s.connect(f).connect(g).connect(v.out);
      started(s);
      s.start(t, Math.random() * 0.5);
      s.stop(t + 0.06);
    }
  }
  // the starter motor: a short whirring grind before the engine catches
  function starter(at, out) {
    const ac = api.ac(),
      o = ac.createOscillator(),
      g = ac.createGain(),
      f = ac.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(14, at);
    o.frequency.linearRampToValueAtTime(19, at + 0.4);
    f.type = "bandpass";
    f.frequency.value = 600;
    f.Q.value = 0.8;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.14, at + 0.03);
    g.gain.setValueAtTime(0.14, at + 0.36);
    g.gain.linearRampToValueAtTime(0, at + 0.42);
    o.connect(f).connect(g).connect(out);
    started(o);
    o.start(at);
    o.stop(at + 0.45);
  }

  // the running engine (the player's vehicle during a run)
  let V = null,
    box = null,
    vid = "",
    prevSpeed = 0,
    prevX = null,
    prevLane = null,
    acc = 0,
    cruise = 0,
    shiftT = 0,
    downT = 0,
    blipT = 0,
    wasTurbo = false,
    dieT = 0,
    // the engine has stalled after a crash: it stays silent until the run is over (no fresh voice while "dying")
    stalled = false;
  // the in-game level: louder than the garage preview, because in a run it has music, birds and effects around it
  const LEVEL = 0.08;
  const modeLevel = () => (api.music() ? 0.88 : 1);
  function speedToKmh(speed) {
    return Math.max(0, speed) * 0.42;
  }
  function tick(dt, s) {
    const ac = api.ac();
    const running = ac && api.sfx() && !s.paused && (s.st === "count" || s.st === "play" || s.st === "dying");
    if (!running) {
      if (V) {
        fadeOut(V, s.paused ? 0.12 : 0.35);
        V = null;
      }
      stalled = false;
      prevSpeed = s.speed;
      prevX = prevLane = null;
      return;
    }
    if (stalled) return;
    const id = s.car;
    if (V && vid !== id) {
      fadeOut(V, 0.1);
      V = null;
    }
    if (!V) {
      const E = fallback(id, s.bike);
      V = voice(E, 1);
      box = new Gearbox(E);
      vid = id;
      cruise = 0;
      dieT = 0;
      acc = 0;
      shiftT = downT = 0;
      prevSpeed = s.speed;
      V.out.gain.setTargetAtTime(LEVEL * E.vol * modeLevel(), ac.currentTime, 0.15);
    }
    const E = V.E,
      t = ac.currentTime;
    if (dt <= 0) return;
    // throttle from the acceleration (smoothed): accelerating = open, braking = closed (overrun)
    const a = (s.speed - prevSpeed) / dt;
    prevSpeed = s.speed;
    acc += (a - acc) * Math.min(1, dt * 6);
    // on the road the engine is always pulling against the air, so the throttle sits well open even at a steady
    // speed (with it half closed the sound went dull and thin); a driver's foot is never quite still either, so the
    // load wanders a little and the engine breathes instead of droning
    const foot = s.st === "play" ? 0.07 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 2.3 + 1.7) : 0;
    let thr = clamp((s.st === "play" ? 0.62 : 0.38) + foot + acc / 70, 0, 1);
    if (s.turbo) thr = Math.max(thr, 0.95);
    // the player's driving: dashing ahead (x rising faster than the road) opens the throttle and kicks down a gear,
    // dropping back closes it; a lane change is a swerve and kicks down too. As fractions of the top steering speed.
    let push = 0,
      swerve = 0;
    if (s.x != null && prevX != null && s.steerMax) push = clamp((s.x - prevX) / dt / s.steerMax, -1, 1);
    if (s.lane != null && prevLane != null) swerve = clamp((Math.abs(s.lane - prevLane) / dt) * 0.3, 0, 1);
    prevX = s.x;
    prevLane = s.lane;
    if (s.st === "play") thr = clamp(thr + push * 0.5, 0, 1);
    const steer = Math.max(push, swerve);
    // countdown: neutral, with a blip of the throttle now and then (ready... set...)
    if (s.st === "count") {
      blipT -= dt;
      if (blipT <= 0) blipT = 0.55 + Math.random() * 0.5;
      thr = blipT > 0.4 ? 1 : 0.3;
    }
    const kmh = speedToKmh(s.speed) * (s.turbo ? 1.08 : 1);
    const g = box.update(dt, kmh, thr, { idle: s.st === "count" || s.stopped, steer: s.st === "play" ? steer : 0 });
    let rpm = g.rpm;
    thr = g.thr;
    if (g.shift === "up") {
      shiftT = 0.15;
      downT = 0;
      if (E.pops && Math.random() < E.pops) pops(V, 2 + ((Math.random() * 3) | 0));
      if (E.spool) blowOff(V, 0.45);
    } else if (g.shift === "down") {
      downT = 0.16;
      shiftT = 0;
    }
    if (s.st === "count" && blipT > 0.4) rpm = E.idle + (E.max - E.idle) * 0.45;
    if (s.turbo) rpm = Math.min(E.max * 1.04, rpm * 1.06);
    // idle lope: a slow, irregular wobble, bigger on the twin and the singles
    const idleK = clamp(1 - (rpm - E.idle) / (E.idle * 1.5), 0, 1);
    rpm *= 1 + E.lope * idleK * (Math.sin(t * 5.3) * 0.6 + (Math.random() - 0.5) * 0.8);
    if (s.st === "dying") {
      // stall: revs sag, a couple of misfires, then silence
      dieT += dt;
      rpm = Math.max(E.idle * 0.35, E.idle * (1 - dieT * 0.6));
      thr = Math.random() < 0.25 ? 0 : 0.2;
      if (dieT > 0.9) {
        fadeOut(V, 0.3);
        V = null;
        stalled = true;
        return;
      }
    }
    // changing up: the throttle closes and the clutch goes in, so the sound dips while the revs fall to the new gear;
    // changing down: a blip of the throttle, the revs jump up fast to match the lower gear
    const tc = shiftT > 0 ? 0.07 : downT > 0 ? 0.035 : s.st === "count" ? 0.07 : 0.12;
    drive(V, rpm, downT > 0 ? 1 : thr, tc, t, s.turbo ? 1 : 0);
    if (shiftT > 0) {
      shiftT -= dt;
      V.gain.gain.setTargetAtTime(0.3, t, 0.02);
    } else if (downT > 0) {
      downT -= dt;
      V.gain.gain.setTargetAtTime(downT > 0.11 ? 0.55 : 1.25, t, 0.02);
    }
    // lifting off hard (braking for a light, turbo ending): the sporty ones crackle
    if (E.pops && acc < -60) {
      if (Math.random() < E.pops * dt * 3) pops(V, 1 + ((Math.random() * 3) | 0));
    }
    if (wasTurbo && !s.turbo) blowOff(V);
    wasTurbo = s.turbo;
    // cruising at a steady speed for a while: settle a little quieter so the engine never drones
    cruise = Math.abs(acc) < 8 && !g.shift && box.kick <= 0 && s.st === "play" ? cruise + dt : 0;
    const settle = cruise > 3 ? lerp(1, 0.86, clamp((cruise - 3) / 5, 0, 1)) : 1;
    V.out.gain.setTargetAtTime(LEVEL * E.vol * modeLevel() * settle * (s.turbo ? 1.25 : 1), t, cruise > 3 ? 0.8 : 0.15);
  }
  function blowOff(v, k = 1) {
    const ac = v.ac,
      t = ac.currentTime,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    f.type = "bandpass";
    f.frequency.setValueAtTime(3500, t);
    f.frequency.exponentialRampToValueAtTime(1200, t + 0.35);
    f.Q.value = 1.2;
    g.gain.setValueAtTime(0.07 * k, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    s.buffer = api.noise();
    s.connect(f).connect(g).connect(v.out);
    started(s);
    s.start(t);
    s.stop(t + 0.45);
  }

  // previews: start the engine, let it idle, blip it (and in the long demo, pull through the gears)
  let P = null;
  function preview(id, long) {
    const ac = api.ac();
    if (!ac || !api.sfx() || V) return; // never over a running engine
    if (P) fadeOut(P, 0.08);
    const E = fallback(id),
      v = voice(E, 1),
      t = ac.currentTime + 0.02;
    P = v;
    starter(t, api.out());
    const on = t + 0.4,
      lvl = 0.06 * E.vol;
    v.out.gain.setValueAtTime(0, t);
    v.out.gain.setValueAtTime(0, on);
    v.out.gain.linearRampToValueAtTime(lvl, on + 0.06);
    // catch: a flare of revs, then settle to idle
    drive(v, E.idle * 0.6, 0.2, 0.01, t);
    drive(v, E.idle * 1.8, 0.9, 0.05, on);
    drive(v, E.idle, 0.3, 0.15, on + 0.2);
    let at = on + 0.9;
    const blip = (k, dur) => {
      drive(v, E.idle + (E.max - E.idle) * k, 1, 0.06, at);
      drive(v, E.idle, 0.15, 0.18, at + dur);
      at += dur + 0.55;
    };
    blip(0.55, 0.22);
    if (long) {
      blip(0.8, 0.3);
      if (E.gears) {
        // pull away through four gears, with the dip of each change, then a kick-down with its throttle blip
        const n = Math.min(4, E.gears.length);
        for (let g = 0; g < n; g++) {
          const from = g ? (E.max * 0.7 * E.gears[g - 1]) / E.gears[g] : E.idle * 1.6;
          drive(v, from, 1, 0.06, at);
          drive(v, E.max * 0.7, 1, 0.35, at + 0.08);
          v.gain.gain.setTargetAtTime(0.3, at + 0.82, 0.02);
          at += 0.9;
        }
        drive(v, (E.max * 0.7 * E.gears[n - 2]) / E.gears[n - 1], 0.6, 0.07, at);
        at += 0.9;
        drive(v, E.max * 0.68, 1, 0.035, at + 0.05);
        v.gain.gain.setTargetAtTime(1.25, at + 0.05, 0.02);
        drive(v, E.max * 0.68, 0.7, 0.2, at + 0.3);
        at += 1;
        drive(v, E.idle * 1.4, 0, 0.3, at);
        if (E.pops)
          setTimeout(
            () => {
              if (P === v && !v.dead) pops(v, 4);
            },
            (at - ac.currentTime) * 1000,
          );
        at += 0.9;
      } else {
        // CVT: twist and hold, the variator keeps the revs up
        drive(v, E.eng, 1, 0.12, at);
        drive(v, E.max * 0.92, 1, 1.0, at + 0.3);
        at += 2.4;
        drive(v, E.idle, 0, 0.35, at);
        at += 1;
      }
    }
    const end = at + 0.4;
    setTimeout(
      () => {
        if (P === v) P = null;
        fadeOut(v, 0.25);
      },
      (end - ac.currentTime) * 1000,
    );
  }

  return {
    tick,
    rev: (id) => preview(id, false),
    demo: (id) => preview(id, true),
    stop: () => {
      if (V) fadeOut(V, 0.1);
      if (P) fadeOut(P, 0.1);
      V = P = null;
    },
    on: () => !!V, // the player's engine is audible (the game mutes its generic turbo hum then)
    live: () => live,
    ids: () => Object.keys(ENGINES),
    L: (k) => (TX[api.lang()] || TX.it)[k] || k,
  };
}
