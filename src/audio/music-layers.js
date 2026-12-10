// The run's music listens to the road. audio/music.js plays the tune; this module reads what is happening, once a
// beat, and says how the tune should be dressed (the "mood"), then plays the extra layers on top of it, and the
// short musical cues that answer the player's moments in time with the beat. The ideas come from the usual
// adaptive-music practice: layers that come and go with an intensity parameter, changes made on the bar line,
// stingers in the tune's key landing on the next beat, a low-health heartbeat with the sound closing in.
//
//   intensity  droppings falling right over the car, a shower of them close by, a boss: it climbs at once and
//              settles in a bar or two, and above a high threshold a shaker plays the sixteenths and the bass fills
//              in its gaps; below a lower one they go again (hysteresis, so they never flicker). Birds and droppings
//              are always about, more so further on: only a real peak counts, so the layer is rare and means
//              something (about an eighth of a veteran's run, less early on)
//   last life  for a few bars after the last windscreen is left, and again at each peak of danger while it lasts,
//              the kick turns into a heartbeat, two a bar, and the music is a little muffled
//   zones      each zone dresses the lead its own way: home as it is; the Lungotevere a thinner lead with an echo
//              over the water; Piazza Venezia a nasal lead and a tambourine; the Fori a brass-like low double and
//              a marching tom
//   night      the lead echoes; rain: a soft pad of the chord and the music heard as through a wet windscreen
//   turbo      (already faster) the lead doubled an octave up and the shaker
//   passenger  a light "pa" of the chord on the off-beats, like a taxi's radio
//   events     the market's accordion, the roadworks' anvil and jackhammer, the car-free Sunday's birdsong over a
//              lighter beat, the derby's handclaps from the terraces
//   festivals  Carnevale claps, the Natale di Roma marches, Ferragosto drives lazily (kick on the one only)
// Everything goes through the music bus, so it follows the audio setting and the pause like the tune itself.
import { accordion, anvil, chirp, heartbeat, hzOf, jackhammer, playDrum, playTom, playVoice } from "./instruments.js";
import { random } from "../core/util.js";
import { settings } from "../data/settings.js";
import { Y, playerLane } from "../game/layout.js";
import { bossFight, game, player, roadEvent, run, sky, taxi, turbo, world, zone } from "../game/state.js";
import { ZONES } from "../world/zone-map.js";

// ------------------------------------------------------------------ the mood

const TENSE_ON = 0.75,
  TENSE_OFF = 0.45,
  SETTLE = 0.1, // how much the intensity may fall in a beat
  OVER_CAR = 34, // a dropping this close to the car's middle, in its lane and still above its roof, is coming for it
  HEART_BARS = 8; // bars of heartbeat once on the last windscreen (then only at the peaks of danger)

let level = 0,
  heartBars = 0;

/** The mood the run's tune is dressed in: the flags change on the bar line, the intensity on every beat. */
export const mood = {
  level: 0, // 0-1, the danger on the road (smoothed)
  tense: false,
  lastLife: false, // on the last windscreen (of more than one)
  heart: false, // ... and the heartbeat is playing: for a few bars from then, and while the danger peaks
  zone: "monte",
  zoneChanged: false, // the zone changed on this bar (a cue marks it)
  night: false,
  rain: 0,
  turbo: false,
  pax: false,
  event: null, // the road event's kind
  fest: null,
};

/** Back to calm, at the start of a run's tune. */
export function resetMood() {
  level = heartBars = 0;
  Object.assign(mood, { level: 0, tense: false, lastLife: false, heart: false, zoneChanged: false, zone: zoneNow() });
}
const zoneNow = () => ZONES[zone.current]?.id || "monte";

/** Reads the road, once a beat (`bar` true on the first beat of a bar, where the layers may change). */
export function readMood(bar) {
  // birds and droppings are always about, the more the further you go: what counts is what is coming for the car
  // (falling in its lane, right over it) and a shower close by; a boss raises the stakes
  const lane = playerLane();
  let over = 0,
    near = 0;
  for (const d of world.droppings)
    if (!d.dead && Math.abs(d.x - player.x) < 40) {
      near++;
      if (d.lane === lane && d.y < Y.carTop && Math.abs(d.x - player.x) < OVER_CAR) over++;
    }
  let danger = 0.2 * over + 0.06 * Math.max(0, near - 1);
  if (bossFight.boss) danger += 0.25;
  const lastLife = run.lives === 1 && run.maxLives > 1 && game.screen === "play";
  const target = Math.min(1, danger);
  level = target > level ? target : Math.max(target, level - SETTLE);
  mood.level = level;
  if (!bar) return mood;
  mood.tense = mood.tense ? level > TENSE_OFF : level >= TENSE_ON;
  heartBars = lastLife && !mood.lastLife ? HEART_BARS : Math.max(0, heartBars - 1);
  mood.lastLife = lastLife;
  mood.heart = lastLife && (heartBars > 0 || mood.tense);
  const z = zoneNow();
  mood.zoneChanged = z !== mood.zone;
  mood.zone = z;
  mood.night = sky.night > 0.6;
  mood.rain = sky.rain;
  mood.turbo = turbo.t > 0;
  mood.pax = taxi.pax.st === "ride";
  mood.event = roadEvent.current?.k || null;
  mood.fest = settings.fest;
  return mood;
}

/** The music bus's low-pass when not paused: closing a little in the rain and with the last windscreen's heartbeat. */
export function openCutoff() {
  if (game.screen !== "play" && game.screen !== "dying") return 20000;
  let hz = 20000 * 0.25 ** mood.rain; // 20 kHz dry, about 5 kHz in a downpour
  if (mood.heart) hz = Math.min(hz, 6500);
  return hz;
}

// ------------------------------------------------------------------ dressing the tune

// the lead's wave in each zone (a number is a pulse width): the Christmas tune keeps its music-box square
const ZONE_LEAD = { monte: "square", tevere: 0.25, venezia: 0.125, fori: "square" };
export const leadWave = () => (settings.xmas ? "square" : ZONE_LEAD[mood.zone] || "square");

/** Extra voices for one note of the lead: the echo, the octave up in a turbo, the Fori's low brass. */
export function leadExtras(f, t, dur, eighth) {
  if (mood.night || mood.zone === "tevere")
    playVoice(f, t + eighth * 1.5, Math.min(dur, eighth * 2), 0.25, mood.night ? 0.02 : 0.016);
  if (mood.turbo) playVoice(f * 2, t, dur * 0.9, 0.25, 0.018);
  if (mood.zone === "fori" && !settings.xmas) playVoice(f / 2, t, dur, "triangle", 0.045);
}

/** Whether the kick on the third beat of a bar sits out (the car-free Sunday and Ferragosto drive lighter). */
export const lightBeat = () => mood.event === "carfree" || mood.fest === "ferragosto";
/** On the last windscreen the kick turns into a heartbeat ("lub-dub", two a bar), for a while: plays it and says so. */
export function heartKick(t, eighth) {
  if (!mood.heart) return false;
  heartbeat(t, eighth * 0.55);
  return true;
}
/** Whether the bass fills the gaps in its line with the root (the tense layer). */
export const bassDrives = () => mood.tense;

/**
 * The layers for the eighth `beat` (0-7) of bar `bar`, at audio time `t`, over `chord` (its notes, from the
 * root up). `combo` is the close-call combo's layer level, whose sixteenth hi-hats the shaker gives way to.
 */
export function moodLayers({ bar, beat, t, eighth, chord, comboHats }) {
  // the tense layer and the turbo: a shaker on the sixteenths in between
  if ((mood.tense || mood.turbo) && !comboHats) playDrum("shaker", t + eighth / 2, mood.tense ? 1 : 0.7);
  // rain: a soft pad of the chord's third and fifth, an octave down, a bar long
  if (mood.rain > 0.35 && beat === 0)
    for (const n of [chord[1], chord[2]]) playVoice(hzOf(n) / 2, t, eighth * 7.6, "triangle", 0.028);
  zoneColour(bar, beat, t, eighth);
  const ev = mood.event;
  if (ev === "market") {
    if (beat === 2 || beat === 6)
      accordion(
        chord.slice(0, 3).map((n) => hzOf(n)),
        t,
        eighth * 1.4,
        0.022,
      );
    // a little run up the chord on the bar's last eighth, every other bar
    if (bar % 2 === 1 && beat === 7) accordion([hzOf(chord[3])], t, eighth * 0.9, 0.03);
  } else if (mood.pax && (beat === 2 || beat === 6))
    for (const n of [chord[1], chord[2]]) playVoice(hzOf(n), t, eighth * 0.8, "triangle", 0.035, { pluck: true });
  if (ev === "works") {
    if (beat === 3) anvil(t, 0.6);
    if (beat === 7) anvil(t);
    if (bar % 4 === 3 && beat === 4) jackhammer(t, eighth * 2);
  } else if (ev === "carfree") {
    if (beat % 2 === 1 && random() < 0.4) {
      const f = hzOf(chord[(random() * 4) | 0]) * 4;
      chirp(f, t);
      if (random() < 0.5) chirp(f * 1.12, t + eighth / 2, 0.022);
    }
  } else if (ev === "derby") {
    // the terraces: claps on two and four, and every other bar the "clap clap clap-clap-clap"
    if (bar % 2 ? [0, 2, 4, 5, 6].includes(beat) : beat === 2 || beat === 6) playDrum("clap", t);
  }
  if (mood.fest === "carnevale" && ev !== "derby" && (beat === 2 || beat === 6)) playDrum("clap", t, 0.8);
  if (mood.fest === "nataleRoma" && bar % 2 === 1 && beat >= 6) march(t, eighth, beat);
}
function zoneColour(bar, beat, t, eighth) {
  if (settings.xmas) return;
  if (mood.zone === "venezia" && beat === 7) playDrum("bells", t, 0.45); // a tambourine's shake
  if (mood.zone === "fori" && bar % 2 === 1 && beat >= 6) march(t, eighth, beat);
}
// a marching side-drum roll into the next bar
function march(t, eighth, beat) {
  for (let k = 0; k < 2; k++) playTom(t + (k * eighth) / 2, 220 - (beat - 6) * 30 - k * 15, 0.16);
}

// ------------------------------------------------------------------ cues
// Short phrases that answer a moment of play, built on the chord playing now (so they are always in key) and
// played on the next eighth (quick ones) or the next beat. The sound effect is still there at once; the cue is the
// music's reply, a moment later, on the beat. Each takes the chord's notes `c` (root up), the time and the eighth.
// They are kept for the moments that matter and have no sound of their own saying the same thing (a pickup, a
// power-up, a fare, a passenger calling already have theirs): a cue every few seconds would turn the tune into a
// string of interruptions. `pri` decides when two come close together (music.js, cue: one at a time, a few seconds
// apart, unless the new one matters more).
const up = (c, k) => hzOf(c[k % 4]) * 2 ** (1 + (k >> 2));
export const CUES = {
  // a big close-call combo (x5, x10, x25...: audio/sfx.js): a pluck high up the chord
  near: { pri: 1, quant: 1, play: (c, t, e) => playVoice(up(c, 4), t, e * 1.4, 0.25, 0.045, { pluck: true }) },
  // a new zone, on the bar line: a crash and a climb over two octaves
  zone: {
    pri: 4,
    quant: 8,
    play(c, t, e) {
      playDrum("crash", t, 0.8);
      run4(c, t, e, 0, 0.25, 0.045);
      run4(c, t + e * 2, e, 4, 0.25, 0.04);
      playVoice(up(c, 8), t + e * 4, e * 3.5, "triangle", 0.05);
    },
  },
  // a boss beaten: a three-note call and a held top note over a kick and a crash
  bossWin: {
    pri: 5,
    quant: 2,
    play(c, t, e) {
      for (let k = 0; k < 3; k++) playVoice(up(c, k), t + k * e, e * 0.9, "square", 0.05);
      playVoice(up(c, 3), t + 3 * e, e * 4, "square", 0.05);
      playVoice(up(c, 2), t + 3 * e, e * 4, 0.25, 0.03);
      playDrum("kick", t + 3 * e);
      playDrum("crash", t + 3 * e, 0.8);
    },
  },
  // a road event got through clean
  eventOk: {
    pri: 3,
    quant: 2,
    play(c, t, e) {
      playVoice(up(c, 2), t, e * 0.9, "triangle", 0.07);
      playVoice(up(c, 3), t + e, e * 3, "triangle", 0.07);
    },
  },
  // a sticker packet: a glockenspiel run
  sticker: { pri: 3, quant: 2, play: (c, t, e) => run4(c, t, e, 4, "triangle", 0.04, true) },
  // a dangerous alert pill coming up (game/alerts.js: a boss, a road event, the gull, the vigile; audio/sfx.js)
  warn: {
    pri: 2,
    quant: 2,
    play(c, t, e) {
      playVoice(up(c, 2), t, e * 0.45, 0.25, 0.04);
      playVoice(up(c, 2) * 0.944, t + e / 2, e * 0.45, 0.25, 0.04); // down a semitone: a warning
      playVoice(up(c, 2), t + e, e * 0.9, 0.25, 0.035);
    },
  },
  // the cousin's bet, won or lost (on a screen with the home loop playing)
  won: { pri: 5, quant: 2, play: (c, t, e) => run4(c, t, e, 0, "square", 0.04) },
  lost: {
    pri: 5,
    quant: 2,
    play(c, t, e) {
      playVoice(up(c, 2), t, e * 0.9, "triangle", 0.06);
      playVoice(up(c, 0) * 0.944, t + e, e * 3, "triangle", 0.06); // a semitone under the root
    },
  },
};
// four sixteenths up the chord from its k-th note, the last one held
function run4(c, t, e, k, type, vol, pluck = false) {
  for (let i = 0; i < 4; i++) playVoice(up(c, k + i), t + (i * e) / 2, i === 3 ? e * 2 : e / 2, type, vol, { pluck });
}
