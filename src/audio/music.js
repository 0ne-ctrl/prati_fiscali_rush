import { audio, musicOn } from "./synth.js";
import { random } from "../core/util.js";
import { game, run, turbo } from "../game/state.js";

export const music = {
  playing: false,
  step: 0,
  nextAt: 0,
  timer: 0,
};

// ---------- music: original chiptune in A minor, tarantella-flavoured. Lead square, triangle bass, noise drums.
// "." = rest, "-" = hold the previous note. 8 eighth notes per bar, 16 bars: A (minor) then B (relative major).
const LEAD = (
  "A4 - C5 E5 A5 - E5 C5 | D5 - F5 A5 G5 F5 E5 D5 | E5 - G#4 B4 E5 - D5 C5 | B4 C5 D5 B4 E5 - - . |" +
  "A4 - C5 E5 A5 - B5 C6 | B5 A5 G5 F5 E5 - D5 E5 | F5 E5 D5 C5 B4 - E5 G#5 | A5 - E5 - A4 - . . |" +
  "C5 E5 G5 E5 C6 - G5 E5 | F5 A5 C6 A5 F5 - E5 D5 | G4 B4 D5 G5 F5 E5 D5 B4 | C5 - E5 - G5 - - . |" +
  "A4 C5 E5 A5 G5 F5 E5 D5 | D5 F5 A5 F5 D5 - C5 B4 | E5 - B4 E5 G#5 - B5 G#5 | A5 - - - E5 - . ."
)
  .replace(/\|/g, " ")
  .trim()
  .split(/\s+/);
const BASS = ["A2", "D3", "E2", "E2", "A2", "C3", "D3 E2", "A2", "C3", "F2", "G2", "C3", "A2", "D3", "E2", "A2"];
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const noteMidi = (n) => 12 * (+n[n.length - 1] + 1) + NOTE[n[0]] + (n[1] === "#" ? 1 : 0);
const noteHz = (m) => 440 * 2 ** ((m - 69) / 12);
function playVoice(f, t, dur, type, vol) {
  const o = audio.ctx.createOscillator(),
    g = audio.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.setValueAtTime(vol, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.musicBus);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function playDrum(k, t) {
  if (k === "kick") {
    const o = audio.ctx.createOscillator(),
      g = audio.ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(audio.musicBus);
    o.start(t);
    o.stop(t + 0.17);
    return;
  }
  const s = audio.ctx.createBufferSource(),
    f = audio.ctx.createBiquadFilter(),
    g = audio.ctx.createGain(),
    d = k === "snare" ? 0.12 : 0.04;
  f.type = k === "snare" ? "bandpass" : "highpass";
  f.frequency.value = k === "snare" ? 1800 : 7000;
  g.gain.setValueAtTime(k === "snare" ? 0.18 : 0.06, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.buffer = audio.noise;
  s.connect(f).connect(g).connect(audio.musicBus);
  s.start(t, random() * 0.5);
  s.stop(t + d + 0.02);
}
function scheduleMusic() {
  if (!audio.ctx || !music.playing) return;
  // a little faster the further you drive
  const sp = 60 / (144 + Math.min(36, run.meters / 120)) / 2 / (turbo.t > 0 ? 1.2 : 1);
  while (music.nextAt < audio.ctx.currentTime + 0.2) {
    const t = music.nextAt,
      i = music.step % LEAD.length,
      bar = (i / 8) | 0,
      st8 = i % 8;
    if (!game.paused) {
      const n = LEAD[i];
      if (n !== "." && n !== "-") {
        let len = 1;
        while (LEAD[(i + len) % LEAD.length] === "-") len++;
        playVoice(noteHz(noteMidi(n)), t, sp * len * 0.92, "square", 0.05);
      }
      const roots = BASS[bar].split(" "),
        r = noteMidi(roots[st8 < 4 ? 0 : roots.length - 1]);
      const bn = [r, null, r + 12, null, r, null, r + 12, r + 7][st8];
      if (bn !== null) playVoice(noteHz(bn), t, sp * 0.9, "triangle", 0.16);
      if (st8 % 4 === 0) playDrum("kick", t);
      if (st8 % 4 === 2) playDrum("snare", t);
      if (st8 % 2 === 1 || (bar % 4 === 3 && st8 >= 6)) playDrum("hat", t);
      music.step++;
    }
    music.nextAt += sp;
  }
}
export function startMusic() {
  if (!audio.ctx || !musicOn()) return;
  if (!music.playing) {
    music.playing = true;
    music.step = 0;
    music.nextAt = audio.ctx.currentTime + 0.05;
  }
  audio.musicBus.gain.cancelScheduledValues(audio.ctx.currentTime);
  audio.musicBus.gain.setValueAtTime(0.5, audio.ctx.currentTime);
  if (!music.timer) music.timer = setInterval(scheduleMusic, 40);
  scheduleMusic();
}
export function stopMusic(fade = 0.4) {
  music.playing = false;
  clearInterval(music.timer);
  music.timer = 0;
  if (audio.ctx) {
    const g = audio.musicBus.gain,
      n = audio.ctx.currentTime;
    g.cancelScheduledValues(n);
    g.setValueAtTime(g.value, n);
    g.linearRampToValueAtTime(0, n + fade);
  }
}
