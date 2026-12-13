// The sounds of the extras (Coatto mode, Er Vigile, the nasone, the cousin's bet, the story mode), made like every other
// effect from the building blocks in synth.js: tone(from Hz, to Hz, seconds, wave, volume, delay), noise and honk.
// The whistle and the fine duck the music for a moment; the bet's outcome gets a cue in time if music is playing.
import { music } from "./music.js";
import { duckMusic, honk, noise, tone } from "./synth.js";
import { rnd } from "../core/util.js";

export const sfxExtras = {
  // Coatto mode starts: a sub drop and a bass "wub" from a car stereo turned all the way up
  coatto: () => {
    tone(160, 38, 0.5, "sine", 0.3);
    tone(80, 40, 0.45, "square", 0.05, 0.02);
    [0, 0.16, 0.32].forEach((w, i) => tone(110 - i * 10, 55, 0.14, "sawtooth", 0.05, 0.12 + w));
    noise(0.25, 0.12, 180, 0.02);
    [523, 659, 784].forEach((f, i) => tone(f, f, 0.08, "square", 0.035, 0.55 + i * 0.06));
  },
  // ... and the stereo is turned down again
  coattoEnd: () => {
    tone(220, 50, 0.4, "sawtooth", 0.035);
    noise(0.15, 0.08, 400, 0, "bandpass");
  },
  // Er Vigile's whistle: two sharp trills with a pea rattling inside
  vigile: () => {
    duckMusic(0.55, 0.7);
    for (let i = 0; i < 2; i++) {
      const at = i * 0.32,
        len = i ? 0.42 : 0.2;
      for (let k = 0; k < len / 0.035; k++) tone(rnd(2950, 3250), 2900, 0.03, "square", 0.022, at + k * 0.035);
      noise(len, 0.04, 3200, at, "bandpass");
    }
  },
  // the fine: a stamp on the ticket and coins leaving
  fine: () => {
    duckMusic(0.5, 0.35, 0.75);
    noise(0.08, 0.3, 500, 0.75);
    tone(140, 70, 0.12, "square", 0.06, 0.75);
    [880, 740, 587].forEach((f, i) => tone(f, f * 0.98, 0.1, "square", 0.035, 0.9 + i * 0.09));
  },
  // "it's an emergency!": the vigile waves you through
  emergency: () => {
    honk(440, 0.12, 0.035);
    [659, 880, 659, 880].forEach((f, i) => tone(f, f, 0.1, "triangle", 0.04, 0.1 + i * 0.11));
  },
  // the nasone: running water and a splash over the windscreen
  nasone: () => {
    noise(0.6, 0.14, 1600, 0, "bandpass");
    noise(0.4, 0.07, 5200, 0.05, "highpass");
    for (let i = 0; i < 6; i++) tone(rnd(900, 1500), rnd(1800, 2800), 0.05, "sine", 0.035, 0.08 + i * 0.08);
  },
  // the cousin's bet: placed, won (on the end screen) and lost
  bet: () => {
    tone(1319, 1319, 0.05, "square", 0.035);
    tone(988, 988, 0.08, "square", 0.035, 0.07);
    noise(0.1, 0.06, 6000, 0.05, "highpass");
  },
  betWon: () => {
    music.cue("won");
    [659, 784, 988, 1319].forEach((f, i) => tone(f, f, 0.1, "square", 0.04, i * 0.08));
    for (let i = 0; i < 6; i++) tone(988 + i * 110, 1319 + i * 110, 0.05, "square", 0.025, 0.4 + i * 0.05);
  },
  betLost: () => {
    music.cue("lost");
    [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, i === 2 ? 0.4 : 0.14, "triangle", 0.05, i * 0.16));
  },
  // the story mode (story/): one syllable of a speaker's voice as their line is typed (a pitch a little off each
  // time, so it sounds like talking), and the pigeons cooing on the roofs, "roo-roo", low and cross
  voice: ([hz, wave, vol]) => tone(hz * rnd(0.9, 1.12), hz * rnd(0.8, 0.95), 0.06, wave, vol),
  coo: () => {
    for (let i = 0; i < 2; i++) {
      const at = i * 0.42;
      tone(520, 380, 0.12, "sine", 0.06, at);
      tone(400, 300, 0.24, "sine", 0.07, at + 0.12);
      tone(200, 150, 0.3, "triangle", 0.03, at + 0.1);
    }
  },
};
