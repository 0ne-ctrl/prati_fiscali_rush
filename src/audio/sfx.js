// The sound effects, by name: sfx.coin(), sfx.splat()... Each is a few tones and noise bursts from
// synth.js, written out like a tiny score: tone(from Hz, to Hz, seconds, wave, volume, delay).
// The ones heard over and over change a little each time (pitch varied by a few per cent, so the ear does not tire
// of them); the coins climb a scale when picked up in a quick row; what the player's vehicle does sounds from where
// it is on the screen; the music ducks under the sounds that matter (a hit, a crash, the horn); and the same effect
// asked for twice within a few milliseconds plays once. A few moments also ask the music for a cue in time
// (music.cue): a big close-call combo, a dangerous alert pill (a short alert sound instead when music is off).
import { music } from "./music.js";
import { audio, duckMusic, honk, noise, panned, sfxOn, squelch, tone } from "./synth.js";
import { W } from "../core/screen.js";
import { clamp, random, rnd } from "../core/util.js";
import { nearMiss, player } from "../game/state.js";

const vary = () => rnd(0.95, 1.05); // about a semitone's worth either way
const playerPan = () => clamp((player.x - W / 2) / (W / 2), -1, 1);
const atPlayer = (fn) => panned(playerPan(), fn);
// the coins: each one picked up soon after the last climbs a step of the scale (up to an octave), then it starts over
const COIN_STEPS = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 2];
let coinStep = 0,
  lastCoin = -1;
// the close-call combos the music answers with a cue
const NEAR_CUES = [5, 10, 25, 50, 100, 200, 400];

export const sfx = {
  // a dropping on the windscreen / helmet: a loud wet "SPLAT", different every time. The old one was mostly below
  // 700 Hz, which a phone speaker barely plays, so on a phone it vanished under the engine; this one lives in the
  // 400 Hz - 4 kHz band phones play well, with a small low thump on top for headphones.
  splat: (big) => {
    const k = big ? 1.25 : 1,
      p = rnd(0.85, 1.18); // pitch of this splat
    duckMusic(0.45, 0.25);
    squelch(0.2 * k, 0.7, 2600 * p, 420 * p, 1.1); // the hit
    squelch(0.12 * k, 0.35, 5200 * p, 1800 * p, 2.5, 0.004); // the wet spray
    tone(820 * p, 190 * p, 0.13 * k, "triangle", 0.11, 0.01); // the squish
    tone(150, 55, 0.18, "sine", 0.18); // the thump
    // a few drips running down
    const drips = 2 + ((random() * 3) | 0);
    for (let i = 0; i < drips; i++) {
      const f = rnd(1400, 2600);
      tone(f, f * 0.55, 0.035, "sine", 0.05, 0.14 + i * rnd(0.06, 0.11));
    }
  },
  // a dropping landing on the road: a softer "splut", quieter the further from the vehicle (near 0..1), panned to
  // where it fell (pan -1..1). Rate-limited, so a whole flock unloading doesn't turn into noise.
  roadSplat: (near = 0.5, pan = 0, big = false) => {
    if (!audio.ctx) return;
    const now = audio.ctx.currentTime;
    if (now - lastRoadSplat < 0.06) return;
    lastRoadSplat = now;
    const v = 0.22 + 0.5 * near,
      p = rnd(0.8, 1.25),
      d = big ? 0.13 : 0.09;
    squelch(d, v, 1900 * p, 520 * p, 1.4, 0, pan * 0.7);
    squelch(d * 0.6, v * 0.35, 4200 * p, 1600 * p, 2.5, 0.003, pan * 0.7);
    tone(560 * p, 200 * p, 0.05, "triangle", v * 0.18, 0.004);
  },
  // a splat being washed off the windscreen by the rain
  plop: () => noise(0.1, 0.1, 1400 * vary()),
  horn: (when = 0) => {
    honk(392, 0.14, 0.05, when);
    honk(392, 0.22, 0.05, 0.18 + when);
  },
  coin: () => {
    const now = audio.ctx?.currentTime ?? 0;
    coinStep = now - lastCoin < 0.7 ? Math.min(coinStep + 1, COIN_STEPS.length - 1) : 0;
    lastCoin = now;
    const k = COIN_STEPS[coinStep];
    atPlayer(() => {
      tone(988 * k, 988 * k, 0.06, "square", 0.035);
      tone(1319 * k, 1319 * k, 0.16, "square", 0.035, 0.06);
    });
  },
  pick: () => {
    atPlayer(() => {
      tone(660, 990, 0.09, "square", 0.05);
      tone(990, 1320, 0.12, "square", 0.05, 0.08);
    });
  },
  sponge: () => {
    atPlayer(() => {
      tone(900, 1700, 0.07, "sine", 0.07);
      tone(1100, 2000, 0.08, "sine", 0.06, 0.09);
      noise(0.15, 0.08, 3000, 0.02, "highpass");
    });
  },
  cornetto: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.1, "square", 0.045, i * 0.07));
  },
  combo: () => {
    tone(523, 523, 0.08, "square", 0.05);
    tone(659, 659, 0.08, "square", 0.05, 0.08);
    tone(784, 784, 0.14, "square", 0.05, 0.16);
  },
  // a close call: a swish past the car and a blip that climbs with the combo (level 1-5); the music answers the
  // big combos only (x5, x10, x25, x50, x100...: its layers already follow the combo as it builds)
  near: (level = 1) => {
    atPlayer(() => {
      noise(0.12, 0.09, 2600 * vary(), 0, "bandpass");
      const f = 620 * Math.pow(1.122, level - 1);
      tone(f, f * 1.5, 0.07, "triangle", 0.05);
      if (level >= 3) tone(f * 1.5, f * 2, 0.08, "square", 0.03, 0.06);
    });
    if (NEAR_CUES.includes(nearMiss.combo)) music.cue("near");
  },
  beep: (hi, when = 0) => tone(hi ? 880 : 440, hi ? 880 : 440, hi ? 0.3 : 0.12, "square", 0.05, when),
  crash: () => {
    duckMusic(0.5, 0.2);
    noise(0.35, 0.45, 320);
    noise(0.12, 0.2, 4000, 0.03, "highpass");
    tone(140, 50, 0.3, "square", 0.06);
  },
  hole: () => {
    tone(120, 45, 0.25, "sine", 0.18);
    noise(0.18, 0.3, 250);
    tone(300, 200, 0.06, "square", 0.03, 0.12);
  },
  lane: () => {
    const v = vary();
    atPlayer(() => tone(300 * v, 600 * v, 0.08, "triangle", 0.04));
  },
  coo: () => {
    for (let i = 0; i < 3; i++) {
      tone(430, 330, 0.18, "sine", 0.06, i * 0.24);
      tone(350, 300, 0.12, "sine", 0.04, i * 0.24 + 0.12);
    }
  },
  whistle: () => tone(2000, 700, 0.35, "sine", 0.012),
  carHonk: () => {
    honk(rnd(380, 470), 0.12, 0.035);
    if (random() < 0.6) honk(rnd(380, 470), 0.2, 0.035, 0.16);
  },
  busHonk: () => {
    honk(175, 0.5, 0.045);
    noise(0.4, 0.06, 5000, 0.55, "highpass");
  },
  shield: () => {
    tone(1200, 600, 0.12, "triangle", 0.05);
    noise(0.06, 0.08, 3000, 0, "highpass");
  },
  buy: () => {
    tone(1568, 1568, 0.05, "square", 0.04);
    tone(2093, 2093, 0.05, "square", 0.04, 0.06);
    noise(0.15, 0.1, 6000, 0.1, "highpass");
    [988, 1319].forEach((f, i) => tone(f, f, 0.12, "square", 0.04, 0.12 + i * 0.08));
  },
  over: () => {
    [392, 370, 349, 330].forEach((f, i) =>
      tone(f, f * (i === 3 ? 0.5 : 1), i === 3 ? 0.8 : 0.22, "square", 0.05, i * 0.26),
    );
  },
  fanfare: () => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      tone(f, f, i === 5 ? 0.5 : 0.12, "square", 0.05, 0.3 + i * (i < 4 ? 0.1 : 0.15)),
    );
  },
  click: () => tone(1200, 1200, 0.03, "square", 0.03),
  brake: () => {
    noise(0.5, 0.12, 3500, 0, "bandpass");
    tone(1500, 1100, 0.45, "sawtooth", 0.012);
  },
  moto: () => {
    honk(640, 0.07, 0.03);
    honk(640, 0.07, 0.03, 0.1);
  },
  ding: () => {
    tone(1319, 1319, 0.35, "sine", 0.06);
    tone(1047, 1047, 0.5, "sine", 0.06, 0.28);
  },
  wash: () => {
    noise(1.1, 0.16, 1100, 0, "bandpass");
    noise(0.9, 0.08, 5000, 0.1, "highpass");
    for (let i = 0; i < 7; i++) tone(rnd(700, 1400), rnd(1500, 2600), 0.06, "sine", 0.035, 0.12 + i * 0.11);
  },
  shine: () => {
    [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, f, 0.12, "triangle", 0.035, i * 0.06));
  },
  scudo: () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.01, 0.12, "triangle", 0.06, i * 0.06));
    tone(262, 523, 0.5, "square", 0.03, 0.05);
    noise(0.5, 0.06, 6000, 0.1, "highpass");
  },
  ting: () => {
    const v = vary();
    atPlayer(() => {
      tone(2400 * v, 1800 * v, 0.18, "triangle", 0.05);
      tone(3200 * v, 2600 * v, 0.1, "sine", 0.03, 0.02);
    });
  },
  bonk: () => {
    const v = vary();
    atPlayer(() => {
      tone(1600 * v, 900 * v, 0.15, "triangle", 0.06);
      noise(0.18, 0.18, 900);
      tone(200, 120, 0.15, "square", 0.04);
    });
  },
  scudoTick: () => tone(1760, 1760, 0.04, "triangle", 0.035),
  turbo: () => {
    tone(110, 880, 0.55, "sawtooth", 0.035);
    tone(220, 1760, 0.5, "square", 0.02, 0.05);
    noise(0.6, 0.12, 2500, 0, "bandpass");
    [784, 1047, 1568].forEach((f, i) => tone(f, f, 0.08, "square", 0.035, 0.45 + i * 0.06));
  },
  turboTick: () => tone(1175, 1175, 0.04, "square", 0.03),
  turboEnd: () => {
    tone(700, 140, 0.45, "sawtooth", 0.03);
    noise(0.3, 0.08, 1200, 0, "bandpass");
  },
  whoosh: () => atPlayer(() => noise(0.18, 0.1, 1800 * vary(), 0, "bandpass")),
  scudoEnd: () => {
    [1047, 784, 523].forEach((f, i) => tone(f, f * 0.98, 0.12, "triangle", 0.05, i * 0.08));
  },
  // a chattering of starlings, and a seagull's laugh
  chirp: () => {
    for (let i = 0; i < 9; i++) {
      const f = rnd(2600, 4200);
      tone(f, f * rnd(0.7, 1.3), 0.05, "sine", 0.02, i * 0.06 + rnd(0, 0.03));
    }
  },
  gull: () => {
    for (let i = 0; i < 4; i++) tone(1300 - i * 60, 700, 0.16, "sawtooth", 0.018, i * 0.19);
  },
  kick: () => {
    noise(0.2, 0.3, 1800, 0, "bandpass");
    [900, 700, 1100].forEach((f, i) => tone(f, f * 0.8, 0.05, "square", 0.03, i * 0.05));
  },
  bossIn: () => {
    duckMusic(0.55, 0.7);
    [196, 185, 175, 147].forEach((f, i) =>
      tone(f, f * (i === 3 ? 0.7 : 1), i === 3 ? 0.6 : 0.18, "square", 0.05, i * 0.2),
    );
    noise(0.7, 0.22, 220, 0.6);
  },
  warn: () => {
    tone(880, 880, 0.07, "square", 0.035);
    tone(660, 660, 0.09, "square", 0.035, 0.1);
  },
  // a dangerous alert pill with the music off (the music plays a cue in time instead): two quick high pips
  alertPip: () => {
    tone(1760, 1760, 0.045, "triangle", 0.045);
    tone(1760, 1760, 0.06, "triangle", 0.04, 0.09);
  },
  // the horn button: each vehicle has its own voice (see HORN_VOICES below)
  playerHorn: (car) => {
    const v = HORN_VOICES[car] || HORN_VOICES.red,
      last = v.beeps[v.beeps.length - 1];
    duckMusic(0.55, last[0] + last[1]);
    atPlayer(() => v.beeps.forEach(([at, len]) => honk(v.f, len, v.vol, at, v.ratio, v.bright)));
  },
  // pressed while still recharging: a dry click, so the finger knows it was heard
  hornEmpty: () => tone(180, 120, 0.05, "square", 0.025),
  // recharged: a quiet ping
  hornReady: () => {
    tone(988, 988, 0.05, "triangle", 0.03);
    tone(1480, 1480, 0.09, "triangle", 0.025, 0.05);
  },
  bigHorn: () => {
    duckMusic(0.5, 0.6);
    honk(330, 0.22, 0.07);
    honk(440, 0.4, 0.07, 0.25);
  },
  roof: () => {
    tone(500, 1000, 0.12, "triangle", 0.05);
    noise(0.12, 0.12, 2200, 0.03, "bandpass");
    tone(1200, 1200, 0.06, "square", 0.03, 0.14);
  },
  thump: () => {
    const v = vary();
    atPlayer(() => {
      tone(260 * v, 160 * v, 0.09, "triangle", 0.07);
      noise(0.06, 0.1, 1200);
    });
  },
  magnet: () => {
    tone(200, 1200, 0.45, "sine", 0.05);
    tone(400, 2400, 0.4, "sine", 0.02, 0.05);
    [1319, 1568].forEach((f, i) => tone(f, f, 0.08, "square", 0.03, 0.42 + i * 0.07));
  },
  strike: () => {
    for (let i = 0; i < 3; i++) tone(2700, 2500, i === 2 ? 0.45 : 0.15, "square", 0.025, i * 0.22);
  },
  espresso: () => {
    noise(0.7, 0.12, 2400, 0, "bandpass");
    noise(0.5, 0.06, 600, 0.15);
    tone(2093, 2093, 0.12, "sine", 0.05, 0.75);
    tone(2637, 2637, 0.2, "sine", 0.04, 0.82);
  },
  derby: () => {
    [0, 0.2, 0.4, 0.55, 0.7].forEach((w, i) => honk(i < 2 ? 392 : 466, i < 2 ? 0.16 : 0.1, 0.045, w));
  },
  paxCall: () => {
    tone(880, 880, 0.08, "square", 0.04);
    tone(660, 660, 0.12, "square", 0.04, 0.1);
  },
  paxOn: () => {
    honk(520, 0.06, 0.03);
    [659, 784, 988].forEach((f, i) => tone(f, f, 0.08, "triangle", 0.05, 0.08 + i * 0.07));
  },
  paxPay: () => {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.09, "square", 0.04, i * 0.07));
    [1319, 1760].forEach((f, i) => tone(f, f, 0.12, "triangle", 0.035, 0.32 + i * 0.08));
  },
  paxOff: () => {
    tone(440, 220, 0.3, "square", 0.04);
    tone(330, 165, 0.35, "square", 0.03, 0.15);
  },
  // the Christmas switch turned on: "jin-gle bells" and a shake of sleigh bells
  jingle: () => {
    [988, 988, 988].forEach((f, i) => tone(f, f, i === 2 ? 0.26 : 0.1, "square", 0.045, i * 0.14));
    for (let i = 0; i < 5; i++) noise(0.05, 0.08, 7200, 0.02 + i * 0.09, "bandpass");
  },
};

let lastRoadSplat = -1;

// The same effect asked for again within RETRIGGER seconds plays once (two coins of a magnet in the same frame,
// two hits at once): stacked copies of one sound only come out louder and phasey. The effects given a delay
// (the countdown's beeps, the horn) are scheduled ahead on purpose and are left alone.
const RETRIGGER = 0.035,
  SCHEDULED = new Set(["beep", "horn", "roadSplat"]);
for (const name of Object.keys(sfx)) {
  if (SCHEDULED.has(name)) continue;
  const play = sfx[name];
  let last = -1;
  sfx[name] = (...args) => {
    const now = audio.ctx?.currentTime;
    if (now !== undefined && now - last < RETRIGGER && now > 0) return;
    last = now ?? -1;
    return play(...args);
  };
}

// The horn of each vehicle: pitch (Hz), the two-tone interval, how bright, how loud, and the beeps as
// [start, length] in seconds. Big and low for the 4x4, a quick nasal "meep meep" for the small ones, a thin
// buzzer for the scooters, a single long blast for the enduro bike.
const HORN_VOICES = {
  red: {
    f: 415,
    ratio: 1.26,
    bright: 4,
    vol: 0.055,
    beeps: [
      [0, 0.13],
      [0.17, 0.3],
    ],
  },
  jeep: { f: 262, ratio: 1.19, bright: 3.2, vol: 0.07, beeps: [[0, 0.5]] },
  micro: {
    f: 560,
    ratio: 1.12,
    bright: 4.5,
    vol: 0.05,
    beeps: [
      [0, 0.09],
      [0.13, 0.09],
    ],
  },
  cabrio: { f: 370, ratio: 1.335, bright: 3.5, vol: 0.055, beeps: [[0, 0.38]] },
  scoot: {
    f: 660,
    ratio: 1.03,
    bright: 5,
    vol: 0.04,
    beeps: [
      [0, 0.1],
      [0.14, 0.18],
    ],
  },
  maxi: { f: 600, ratio: 1.06, bright: 5, vol: 0.045, beeps: [[0, 0.24]] },
  guzzi: { f: 470, ratio: 1.2, bright: 4.2, vol: 0.055, beeps: [[0, 0.42]] },
};

// A dangerous alert pill has just come on screen (game/alerts.js, through core/events.js): a boss or a road event
// ahead, the gull, the vigile. With music, a cue in time; without it (effects only), the pips, so the danger is
// still heard. Never closer than ALERT_GAP seconds, so a cluster of them is one call. The other pills stay silent:
// what they announce is in sight, or has a sound of its own (the passenger's call, the car wash's ding).
const ALERT_GAP = 6;
let lastAlert = -99;
if (typeof document !== "undefined")
  document.addEventListener("pfr:alert", (e) => {
    if (!e.detail?.danger || !audio.ctx || audio.ctx.currentTime - lastAlert < ALERT_GAP) return;
    if (music.canCue ? music.cue("warn") : sfxOn() && (sfx.alertPip(), true)) lastAlert = audio.ctx.currentTime;
  });

/** The call of the birds that rule a zone: starlings on the Lungotevere, gulls at the Fori, pigeons elsewhere. */
export function zoneBirdCall(zoneId) {
  if (zoneId === "tevere") sfx.chirp();
  else if (zoneId === "fori") sfx.gull();
  else sfx.coo();
}
