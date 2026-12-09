// Sound, made with the Web Audio API alone (there are no audio files). This module owns the audio
// context and its two buses (effects and music), and the three building blocks every effect is made from: a
// sliding tone, a burst of filtered noise and a car horn. Phones only allow sound after a touch, so the context is
// created on the first tap anywhere.
import { random } from "../core/util.js";
import { settings } from "../data/settings.js";
import { game } from "../game/state.js";

export const audio = {
  ctx: null,
  master: null,
  sfxBus: null,
  musicBus: null,
  musicTone: null,
  noise: null,
  keepAwake: false, // music is playing outside a run (audio/menu-music.js): wake the sound up again on return
};

export const sfxOn = () => settings.audioMode < 2,
  musicOn = () => settings.audioMode === 0;
export function initAudio() {
  try {
    if (!audio.ctx) {
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback";
      } catch {}
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = audio.ctx.createDynamicsCompressor();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.9;
      audio.master.connect(comp).connect(audio.ctx.destination);
      audio.sfxBus = audio.ctx.createGain();
      audio.sfxBus.connect(audio.master);
      audio.musicBus = audio.ctx.createGain();
      audio.musicBus.gain.value = 0.5;
      // the music goes through a low-pass that is wide open, except while paused (muffled, as from another room)
      audio.musicTone = audio.ctx.createBiquadFilter();
      audio.musicTone.type = "lowpass";
      audio.musicTone.frequency.value = 20000;
      audio.musicBus.connect(audio.musicTone).connect(audio.master);
      const n = audio.ctx.sampleRate;
      audio.noise = audio.ctx.createBuffer(1, n, n);
      const d = audio.noise.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audio.ctx.state !== "running") {
      audio.ctx.resume?.();
      const s = audio.ctx.createBufferSource();
      s.buffer = audio.ctx.createBuffer(1, 1, 22050);
      s.connect(audio.ctx.destination);
      s.start(0);
    }
  } catch {
    audio.ctx = null;
  }
}
export function tone(f0, f1, dur, type = "square", vol = 0.08, when = 0, bus) {
  if (!audio.ctx || !sfxOn()) return;
  const t0 = audio.ctx.currentTime + when,
    o = audio.ctx.createOscillator(),
    g = audio.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(bus || audio.sfxBus);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
export function noise(dur, vol = 0.25, freq = 900, when = 0, ftype = "lowpass") {
  if (!audio.ctx || !sfxOn()) return;
  const t0 = audio.ctx.currentTime + when,
    s = audio.ctx.createBufferSource(),
    f = audio.ctx.createBiquadFilter(),
    g = audio.ctx.createGain();
  f.type = ftype;
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.buffer = audio.noise;
  s.connect(f).connect(g).connect(audio.sfxBus);
  s.start(t0, random() * 0.5);
  s.stop(t0 + dur + 0.02);
}
// a wet splash: a burst of noise through a bandpass that slides from f0 down to f1 (the "splut" of something soft
// landing), with a quick attack so it cuts through the engine. `pan` places it left/right (-1..1) where supported.
export function squelch(dur, vol = 0.3, f0 = 2000, f1 = 500, q = 1.2, when = 0, pan = 0) {
  if (!audio.ctx || !sfxOn()) return;
  const ac = audio.ctx,
    t0 = ac.currentTime + when,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.buffer = audio.noise;
  let out = s.connect(f).connect(g);
  if (pan && ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    out = out.connect(p);
  }
  out.connect(audio.sfxBus);
  s.start(t0, random() * 0.5);
  s.stop(t0 + dur + 0.02);
}
// a car horn: two detuned square waves through a lowpass, so it sounds like a horn and not a beep.
// `ratio` is the second note over the first (1.26, a major third, is the usual two-tone car horn) and `bright`
// where the lowpass sits, in multiples of f (lower = more muffled).
export function honk(f, dur, vol = 0.05, when = 0, ratio = 1.26, bright = 4) {
  if (!audio.ctx || !sfxOn()) return;
  const t0 = audio.ctx.currentTime + when,
    f1 = audio.ctx.createBiquadFilter(),
    g = audio.ctx.createGain();
  f1.type = "lowpass";
  f1.frequency.value = f * bright;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.setValueAtTime(vol, t0 + dur - 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  f1.connect(g).connect(audio.sfxBus);
  for (const m of [1, ratio]) {
    const o = audio.ctx.createOscillator();
    o.type = "square";
    o.frequency.value = f * m;
    o.connect(f1);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
}
export function initAudioUnlock() {
  for (const ev of ["pointerdown", "touchend", "keydown"]) addEventListener(ev, initAudio, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (audio.ctx) {
      if (document.hidden) audio.ctx.suspend?.();
      else if (game.screen === "play" || game.screen === "count" || audio.keepAwake) audio.ctx.resume?.();
    }
  });
}
