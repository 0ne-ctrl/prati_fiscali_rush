// The instruments the music is played on (audio/music.js plays the parts, audio/music-layers.js the layers that
// come and go with what happens on the road): pulse-wave and triangle voices, noise drums, and a few colours of
// the city (an accordion, an anvil, handclaps, birdsong, a heartbeat). Each note is a couple of short-lived
// Web Audio nodes that stop and are freed by themselves; the filters they share are made once per audio context.
import { audio } from "./synth.js";
import { random } from "../core/util.js";
import { ARP_PATTERN } from "./tunes.js";

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const noteMidi = (n) => 12 * (+n[n.length - 1] + 1) + NOTE[n[0]] + (n[1] === "#" ? 1 : 0);
export const noteHz = (m) => 440 * 2 ** ((m - 69) / 12);
export const hzOf = (n) => noteHz(noteMidi(n));

// Pulse waves narrower than a square (25 %), the thin "NES" timbre of the arpeggios and the mandolin,
// built once per audio context from their Fourier series.
const waves = new Map();
function pulseWave(duty) {
  if (waves.ctx !== audio.ctx) {
    waves.clear();
    waves.ctx = audio.ctx;
  }
  if (!waves.has(duty)) {
    const n = 32,
      re = new Float32Array(n),
      im = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      re[k] = (2 * Math.sin(2 * Math.PI * k * duty)) / (Math.PI * k);
      im[k] = (2 * (1 - Math.cos(2 * Math.PI * k * duty))) / (Math.PI * k);
    }
    waves.set(duty, audio.ctx.createPeriodicWave(re, im));
  }
  return waves.get(duty);
}

// The low-pass filter the arpeggios and the shop's mandolin go through (the home loop opens it bar by bar).
let filter = null;
export function arpFilter() {
  if (!filter || filter.context !== audio.ctx) {
    filter = audio.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 4;
    filter.frequency.value = 800;
    filter.connect(audio.musicBus);
  }
  return filter;
}
// the accordion's reedy tone: a fixed low-pass, shared by all its notes
let reeds = null;
function reedFilter() {
  if (!reeds || reeds.context !== audio.ctx) {
    reeds = audio.ctx.createBiquadFilter();
    reeds.type = "lowpass";
    reeds.frequency.value = 2400;
    reeds.Q.value = 0.8;
    reeds.connect(audio.musicBus);
  }
  return reeds;
}

/**
 * One note. `type` is an oscillator type or a pulse width (0.25 = a quarter-wide pulse). A held note keeps its level for most of
 * its length; a plucked one starts dying at once.
 */
export function playVoice(f, t, dur, type, vol, { dest = audio.musicBus, pluck = false } = {}) {
  const o = audio.ctx.createOscillator(),
    g = audio.ctx.createGain();
  if (typeof type === "number") o.setPeriodicWave(pulseWave(type));
  else o.type = type;
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t);
  if (!pluck) g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export function noiseHit(t, { type, freq, q = 1, vol, dur }) {
  const s = audio.ctx.createBufferSource(),
    f = audio.ctx.createBiquadFilter(),
    g = audio.ctx.createGain();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.buffer = audio.noise;
  s.connect(f).connect(g).connect(audio.musicBus);
  s.start(t, random() * 0.5);
  s.stop(t + dur + 0.02);
}
// a burst of band-passed noise with a few quick flutters in it: sleigh bells, a tambourine, handclaps
function flutter(t, freq, q, vol, n, gap, dur) {
  const s = audio.ctx.createBufferSource(),
    f = audio.ctx.createBiquadFilter(),
    g = audio.ctx.createGain();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.001, t);
  for (let i = 0; i < n; i++) {
    g.gain.linearRampToValueAtTime(vol * (1 - i * 0.22), t + i * gap + 0.004);
    g.gain.linearRampToValueAtTime(vol * 0.27 * (1 - i * 0.22), t + i * gap + gap * 0.7);
  }
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.buffer = audio.noise;
  s.connect(f).connect(g).connect(audio.musicBus);
  s.start(t, random() * 0.5);
  s.stop(t + dur + 0.02);
}
export function playDrum(k, t, gain = 1) {
  if (k === "kick") {
    const o = audio.ctx.createOscillator(),
      g = audio.ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.35 * gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(audio.musicBus);
    o.start(t);
    o.stop(t + 0.17);
    return;
  }
  // sleigh bells: a burst of bright noise that shimmers as it dies away
  if (k === "bells") return flutter(t, 7200, 2.5, 0.11 * gain, 4, 0.028, 0.16);
  // handclaps: three quick slaps of mid noise, a crowd's worth
  if (k === "clap") return flutter(t, 1400, 1.4, 0.16 * gain, 3, 0.011, 0.11);
  if (k === "crash") return noiseHit(t, { type: "highpass", freq: 5000, vol: 0.13 * gain, dur: 1.1 });
  if (k === "snare") return noiseHit(t, { type: "bandpass", freq: 1800, vol: 0.18 * gain, dur: 0.12 });
  // a shaker: softer and shorter than the hi-hat, for the sixteenths in between
  if (k === "shaker") return noiseHit(t, { type: "bandpass", freq: 5200, q: 1.5, vol: 0.05 * gain, dur: 0.035 });
  noiseHit(t, { type: "highpass", freq: 7000, vol: 0.06 * gain, dur: 0.04 }); // hat
}
// a rising sweep of noise, the build-up before a drop
export function riser(t, dur) {
  const s = audio.ctx.createBufferSource(),
    f = audio.ctx.createBiquadFilter(),
    g = audio.ctx.createGain();
  s.buffer = audio.noise;
  s.loop = true;
  f.type = "bandpass";
  f.Q.value = 3;
  f.frequency.setValueAtTime(400, t);
  f.frequency.exponentialRampToValueAtTime(6000, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.1, t + dur * 0.95);
  g.gain.linearRampToValueAtTime(0, t + dur + 0.03);
  s.connect(f).connect(g).connect(audio.musicBus);
  s.start(t);
  s.stop(t + dur + 0.05);
}
// Coatto mode (powerups/coatto.js): a booming sub-bass and a kick on every beat on top of the run's tune, the sub
// swinging from one speaker to the other like a car stereo with the windows down
export function playBoom(f, t, dur, pan) {
  const ac = audio.ctx,
    o = ac.createOscillator(),
    lp = ac.createBiquadFilter(),
    g = ac.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f, t);
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(420, t);
  lp.frequency.exponentialRampToValueAtTime(120, t + dur);
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  let out = o.connect(lp).connect(g);
  if (ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.setValueAtTime(pan, t);
    out = out.connect(p);
  }
  out.connect(audio.musicBus);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export function playTom(t, f, vol = 0.3) {
  const o = audio.ctx.createOscillator(),
    g = audio.ctx.createGain();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.12);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(g).connect(audio.musicBus);
  o.start(t);
  o.stop(t + 0.16);
}
// two sixteenths of an arpeggio over a chord, the `i`-th eighth of the pattern
export function arp(chord, i, t, eighth, vol) {
  for (let k = 0; k < 2; k++)
    playVoice(hzOf(chord[ARP_PATTERN[(i * 2 + k) % 8]]), t + (k * eighth) / 2, (eighth / 2) * 0.95, 0.25, vol, {
      dest: arpFilter(),
    });
}

// ------------------------------------------------------------------ the city's colours (music-layers.js)

/** The market's accordion: a chord pushed out of the bellows, each reed a pair of slightly detuned saws. */
export function accordion(freqs, t, dur, vol) {
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.025);
  g.gain.setValueAtTime(vol, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  g.connect(reedFilter());
  for (const f of freqs)
    for (const d of [-7, 7]) {
      const o = audio.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f, t);
      o.detune.setValueAtTime(d, t);
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
}
/** The roadworks: a hammer on an iron plate (two inharmonic rings and a click). */
export function anvil(t, vol = 1) {
  playVoice(1180, t, 0.16, "square", 0.022 * vol, { pluck: true });
  playVoice(2950, t, 0.22, "triangle", 0.03 * vol, { pluck: true });
  noiseHit(t, { type: "highpass", freq: 3000, vol: 0.05 * vol, dur: 0.02 });
}
/** A jackhammer: a rattle of short low-mid knocks over `dur` seconds. */
export function jackhammer(t, dur) {
  const n = Math.max(2, Math.round(dur / 0.045));
  for (let i = 0; i < n; i++)
    noiseHit(t + i * (dur / n), { type: "bandpass", freq: 900, q: 2, vol: 0.06 * (1 - i / (n * 1.6)), dur: 0.03 });
}
/** A bird's chirp, a quick glide up from `f` (the car-free Sunday's birdsong). */
export function chirp(f, t, vol = 0.03) {
  const o = audio.ctx.createOscillator(),
    g = audio.ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.05);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  o.connect(g).connect(audio.musicBus);
  o.start(t);
  o.stop(t + 0.08);
}
/**
 * One beat of a heart, "lub" and a softer "dub". The low thump alone would vanish on a phone's speaker (it plays
 * little below 200-400 Hz), so each beat also has a muffled knock in the band phones do play.
 */
export function heartbeat(t, gap, vol = 1) {
  for (const [at, v] of [
    [0, 1],
    [gap, 0.65],
  ]) {
    const o = audio.ctx.createOscillator(),
      g = audio.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(120, t + at);
    o.frequency.exponentialRampToValueAtTime(48, t + at + 0.1);
    g.gain.setValueAtTime(0.28 * v * vol, t + at);
    g.gain.exponentialRampToValueAtTime(0.001, t + at + 0.13);
    o.connect(g).connect(audio.musicBus);
    o.start(t + at);
    o.stop(t + at + 0.15);
    noiseHit(t + at, { type: "bandpass", freq: 520, q: 1.2, vol: 0.2 * v * vol, dur: 0.06 });
  }
}
