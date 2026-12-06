// Engine sounds: one synthesised engine per vehicle, Web Audio only (no files).
// Each engine is a pulse train shaped like one 720-degree four-stroke cycle (one pulse per cylinder firing, at the
// real firing angles: so the V-twin lopes, the single putters, the four buzzes), played at rpm/120 Hz, then given
// grit (waveshaper), a body (fixed exhaust resonances: they stay put while the pitch moves, like a real pipe) and a
// bit of pulse-synchronous noise (intake, valve and diesel clatter). A tiny gearbox / CVT model turns the game speed
// into rpm, so you hear idle at the lights, gear changes, the CVT scream of scooters and the turbo.
// Everything goes to the effects bus: the engine is part of the game, not of the music, so "effects only" keeps it
// and "off" silences it. It sits under the effects, is a little lower while the music plays, and settles quieter
// when you cruise at a steady speed so it never drones.
//
// Usage from the game: const ENG = makeEngine({ ac, out, noise, sfx, music, lang });  then, every frame (also when
// paused): ENG.tick(dt, { st, speed, paused, turbo, car, stopped }).  ENG.rev(id) plays a short start-and-rev
// sample (garage), ENG.demo(id) a longer one (debug menu). Unknown vehicle ids fall back to a sensible default
// (bikes to the scooter, everything else to the city car), so new vehicles or skins work without changes here.

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;

// p: firing angles in degrees over a 720 cycle (a: relative strength); idle/max rpm; gears: km/h per 1000 rpm
// (empty = CVT, with eng = rpm where the clutch engages); lp: lowpass base + per-rpm; peaks: [Hz, Q, dB] body;
// drive: waveshaper grit; nz: noise [band Hz, Q, level]; lope: idle unsteadiness; vol: loudness trim; pops: crackles
export const ENGINES = {
  // small red city car: a willing little 1.2 four, buzzy and a touch nasal
  red: {
    p: [0, 180, 360, 540],
    a: [1, 0.93, 0.97, 0.9],
    idle: 850,
    max: 6200,
    gears: [7.5, 13, 19, 25, 31],
    up: 0.62,
    lp: [520, 0.26],
    peaks: [
      [950, 2.2, 5],
      [2100, 3, 2],
    ],
    drive: 1.6,
    nz: [1900, 1.2, 0.05],
    lope: 0.012,
    vol: 0.8,
    w: 0.012,
  },
  // black 4x4: big, slow-revving and throaty, dark lowpass and a lumpier beat
  jeep: {
    p: [0, 180, 360, 540],
    a: [1, 0.78, 1, 0.84],
    idle: 720,
    max: 4800,
    gears: [6.5, 11.5, 17.5, 24, 30],
    up: 0.55,
    lp: [300, 0.17],
    peaks: [
      [320, 1.4, 6],
      [620, 2, 4],
    ],
    drive: 2.6,
    nz: [700, 1, 0.07],
    lope: 0.025,
    vol: 0.55,
    w: 0.012,
  },
  // microcar: a two-cylinder diesel with a CVT, all rattle and clatter, flat out most of the time
  micro: {
    p: [0, 360],
    a: [1, 0.9],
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
    lope: 0.03,
    vol: 1.15,
    w: 0.012,
    diesel: 1,
  },
  // convertible: a smooth, raspy sporty six that loves to rev; short-shifts with a crackle on lift-off
  cabrio: {
    p: [0, 120, 240, 360, 480, 600],
    a: [1, 0.96, 0.98, 0.95, 1, 0.97],
    idle: 900,
    max: 7400,
    gears: [8, 13.5, 19, 24.5, 30, 35],
    up: 0.72,
    lp: [700, 0.36],
    peaks: [
      [1450, 2.6, 6],
      [3000, 3, 2],
    ],
    drive: 2.2,
    nz: [2400, 1.4, 0.06],
    lope: 0.008,
    vol: 0.62,
    w: 0.012,
    pops: 1,
  },
  // high-wheel scooter: a 125 single through a CVT, thin and buzzy, with a little belt whine
  scoot: {
    p: [0],
    a: [1],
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
    lope: 0.03,
    vol: 1.1,
    w: 0.012,
    whine: 1,
  },
  // maxi-scooter: a fat 400 single, deeper thump, same CVT
  maxi: {
    p: [0],
    a: [1],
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
    lope: 0.035,
    vol: 0.88,
    w: 0.012,
    whine: 0.6,
  },
  // enduro bike: a big air-cooled 90-degree V-twin, firing 270/450 degrees apart: the famous lumpy lope at idle,
  // a deep bark when it pulls, and a pop or two on the overrun
  guzzi: {
    p: [0, 270],
    a: [1, 0.95],
    idle: 1100,
    max: 8000,
    gears: [9, 15, 21, 27, 33, 38],
    up: 0.66,
    lp: [360, 0.21],
    peaks: [
      [700, 2, 6],
      [1600, 2.6, 3],
    ],
    drive: 2.6,
    nz: [950, 1.1, 0.07],
    lope: 0.06,
    vol: 0.8,
    w: 0.012,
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
    for (const n of [v.osc, v.nz, v.mod, v.wh]) n.start(t);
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
    const whine = E.whine ? E.whine * 0.004 * r : 0;
    v.whg.gain.setTargetAtTime(whine + boost * 0.006, at, 0.15);
    v.wh.frequency.setTargetAtTime(E.whine && !boost ? 900 + rpm * 0.25 : 1900 + boost * 1500 + r * 900, at, 0.2);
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
      } catch (e) {}
    }
    setTimeout(
      () => {
        for (const n of v.nodes) {
          try {
            n.disconnect();
          } catch (e) {}
        }
        for (const s of v.srcs) {
          try {
            s.disconnect();
          } catch (e) {}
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

  // ---- the running engine (the player's vehicle during a run)
  let V = null,
    vid = "",
    gear = 0,
    rpmS = 0,
    prevSpeed = 0,
    acc = 0,
    cruise = 0,
    shiftT = 0,
    blipT = 0,
    wasTurbo = false,
    dieT = 0,
    lifted = 0;
  const modeLevel = () => (api.music() ? 0.75 : 1);
  function speedToKmh(speed) {
    return Math.max(0, speed) * 0.42;
  }
  function targetRpm(E, kmh, thr, st, stopped) {
    if (st === "count" || stopped || kmh < 1.5) return E.idle;
    if (!E.gears) {
      // CVT: the clutch engages at E.eng, then the variator holds rpm and slowly climbs
      const k = clamp(kmh / 70, 0, 1);
      return Math.min(E.max, lerp(E.eng, E.max, Math.pow(k, 0.7)) * (0.82 + 0.18 * thr));
    }
    const G = E.gears;
    let r = (kmh * 1000) / G[gear];
    const upAt = E.max * lerp(E.up * 0.8, Math.min(0.94, E.up * 1.25), thr),
      downAt = E.max * E.up * 0.42;
    if (r > upAt && gear < G.length - 1) {
      gear++;
      shiftT = 0.14;
      if (E.pops && Math.random() < E.pops) lifted = 1;
    } else if (r < downAt && gear > 0) gear--;
    r = (kmh * 1000) / G[gear];
    // first gear at walking pace: clutch slips, so rpm never falls under idle
    return clamp(Math.max(r, E.idle * (1 + 0.4 * thr)), E.idle, E.max);
  }
  function tick(dt, s) {
    const ac = api.ac();
    const running = ac && api.sfx() && !s.paused && (s.st === "count" || s.st === "play" || s.st === "dying");
    if (!running) {
      if (V) {
        fadeOut(V, s.paused ? 0.12 : 0.35);
        V = null;
      }
      prevSpeed = s.speed;
      return;
    }
    const id = s.car;
    if (V && vid !== id) {
      fadeOut(V, 0.1);
      V = null;
    }
    if (!V) {
      const E = fallback(id, s.bike);
      V = voice(E, 1);
      vid = id;
      gear = 0;
      rpmS = E.idle;
      cruise = 0;
      dieT = 0;
      acc = 0;
      prevSpeed = s.speed;
      V.out.gain.setTargetAtTime(0.055 * E.vol * modeLevel(), ac.currentTime, 0.15);
    }
    const E = V.E,
      t = ac.currentTime;
    if (dt <= 0) return;
    // throttle from the acceleration (smoothed): accelerating = open, braking = closed (overrun)
    const a = (s.speed - prevSpeed) / dt;
    prevSpeed = s.speed;
    acc += (a - acc) * Math.min(1, dt * 6);
    let thr = clamp(0.38 + acc / 70, 0, 1);
    if (s.turbo) thr = Math.max(thr, 0.95);
    // countdown: neutral, with a blip of the throttle now and then (ready... set...)
    if (s.st === "count") {
      blipT -= dt;
      if (blipT <= 0) blipT = 0.55 + Math.random() * 0.5;
      thr = blipT > 0.4 ? 1 : 0.3;
    }
    const kmh = speedToKmh(s.speed) * (s.turbo ? 1.08 : 1);
    let rpm = targetRpm(E, kmh, thr, s.st, s.stopped);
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
        return;
      }
    }
    const tc = shiftT > 0 ? 0.06 : s.st === "count" ? 0.07 : 0.12;
    rpmS = rpm;
    drive(V, rpm, thr, tc, t, s.turbo ? 1 : 0);
    // gear change: a short dip as the throttle closes and the clutch goes in
    if (shiftT > 0) {
      shiftT -= dt;
      V.gain.gain.setTargetAtTime(0.35, t, 0.02);
      if (lifted) {
        pops(V, 2 + ((Math.random() * 3) | 0));
        lifted = 0;
      }
    }
    // lifting off hard (braking for a light, turbo ending): the sporty ones crackle
    if (E.pops && acc < -60) {
      if (Math.random() < E.pops * dt * 3) pops(V, 1 + ((Math.random() * 3) | 0));
    }
    if (wasTurbo && !s.turbo) blowOff(V);
    wasTurbo = s.turbo;
    // cruising at a steady speed for a while: settle a little quieter so the engine never drones
    cruise = Math.abs(acc) < 8 && s.st === "play" ? cruise + dt : 0;
    const settle = cruise > 3 ? lerp(1, 0.68, clamp((cruise - 3) / 5, 0, 1)) : 1;
    V.out.gain.setTargetAtTime(0.055 * E.vol * modeLevel() * settle * (s.turbo ? 1.25 : 1), t, cruise > 3 ? 0.8 : 0.15);
  }
  function blowOff(v) {
    const ac = v.ac,
      t = ac.currentTime,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    f.type = "bandpass";
    f.frequency.setValueAtTime(3500, t);
    f.frequency.exponentialRampToValueAtTime(1200, t + 0.35);
    f.Q.value = 1.2;
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    s.buffer = api.noise();
    s.connect(f).connect(g).connect(v.out);
    started(s);
    s.start(t);
    s.stop(t + 0.45);
  }

  // ---- previews: start the engine, let it idle, blip it (and in the long demo, pull through the gears)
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
        // pull away through three gears, with the dips of each shift
        for (let g = 0; g < 3; g++) {
          drive(v, E.max * 0.35, 1, 0.08, at);
          drive(v, E.max * (0.75 + g * 0.04), 1, 0.45, at + 0.05);
          v.gain.gain.setTargetAtTime(0.3, at + 0.95, 0.02);
          at += 1.0;
        }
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
