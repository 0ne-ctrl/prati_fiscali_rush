// The music: original chiptune played by a small sequencer (pulse-wave lead and arpeggios, triangle bass, noise
// drums), all synthesised with Web Audio. It has four parts, all on one grid of eighth notes so that one can follow
// another without a gap or a stumble (the notes are in tunes.js):
//   "menu"   the home screen: the opening of the trailer's extended mix, looping (144 BPM, the run's tempo)
//   "shop"   the shop and the workshop: the same theme, light (120 BPM, mandolin tremolo, no drums)
//   "count"  the 3-2-1: six beats that carry the home loop into the run's tune (see countIn and game/flow.js)
//   "run"    the run's tune, a little faster the further you drive and during a turbo. In the Christmas version
//            it is Jingle Bells (James Lord Pierpont, 1857, public domain), with sleigh bells in place of the hi-hat.
//            Layers come and go on it: a heavier beat during a boss, more instruments as a close-call combo builds.
//   "over", "record"  stingers: the knock-out phrase and the new-record fanfare (played once, see stinger())
// Changing from one part to another waits for the next beat; the count-in goes into the run on the downbeat.
// While the game is paused the music carries on, muffled (setPaused).
import { audio, musicOn } from "./synth.js";
import { random } from "../core/util.js";
import { settings } from "../data/settings.js";
import { bossFight, game, nearMiss, run, turbo } from "../game/state.js";
import { ARP_PATTERN, CHORD_ROOT, CHORDS, COUNT_IN, LAYERS, MENU, SHOP, STINGERS, TUNES } from "./tunes.js";

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const noteMidi = (n) => 12 * (+n[n.length - 1] + 1) + NOTE[n[0]] + (n[1] === "#" ? 1 : 0);
const noteHz = (m) => 440 * 2 ** ((m - 69) / 12);
const hzOf = (n) => noteHz(noteMidi(n));
const MUSIC_VOLUME = 0.5;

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
function arpFilter() {
  if (!filter || filter.context !== audio.ctx) {
    filter = audio.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 4;
    filter.frequency.value = 800;
    filter.connect(audio.musicBus);
  }
  return filter;
}

/**
 * One note. `type` is an oscillator type or a pulse width (0.25 = a quarter-wide pulse). A held note keeps its level for most of
 * its length; a plucked one starts dying at once.
 */
function playVoice(f, t, dur, type, vol, { dest = audio.musicBus, pluck = false } = {}) {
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
function noiseHit(t, { type, freq, q = 1, vol, dur }) {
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
function playDrum(k, t, gain = 1) {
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
  if (k === "bells") {
    // sleigh bells: a burst of bright noise that shimmers as it dies away
    const s = audio.ctx.createBufferSource(),
      f = audio.ctx.createBiquadFilter(),
      g = audio.ctx.createGain();
    f.type = "bandpass";
    f.frequency.value = 7200;
    f.Q.value = 2.5;
    g.gain.setValueAtTime(0.001, t);
    for (let i = 0; i < 4; i++) {
      g.gain.linearRampToValueAtTime(0.11 * gain * (1 - i * 0.22), t + i * 0.028 + 0.004);
      g.gain.linearRampToValueAtTime(0.03 * gain * (1 - i * 0.22), t + i * 0.028 + 0.02);
    }
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.buffer = audio.noise;
    s.connect(f).connect(g).connect(audio.musicBus);
    s.start(t, random() * 0.5);
    s.stop(t + 0.18);
    return;
  }
  if (k === "crash") return noiseHit(t, { type: "highpass", freq: 5000, vol: 0.13 * gain, dur: 1.1 });
  if (k === "snare") return noiseHit(t, { type: "bandpass", freq: 1800, vol: 0.18 * gain, dur: 0.12 });
  noiseHit(t, { type: "highpass", freq: 7000, vol: 0.06 * gain, dur: 0.04 }); // hat
}
// a rising sweep of noise, the build-up before a drop
function riser(t, dur) {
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
function playBoom(f, t, dur, pan) {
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
// two sixteenths of an arpeggio over a chord, the `i`-th eighth of the pattern
function arp(chord, i, t, eighth, vol) {
  for (let k = 0; k < 2; k++)
    playVoice(hzOf(chord[ARP_PATTERN[(i * 2 + k) % 8]]), t + (k * eighth) / 2, (eighth / 2) * 0.95, 0.25, vol, {
      dest: arpFilter(),
    });
}
const xmas = () => settings.xmas;

// The run's extra layers, latched on the beat by the player (layers.boss, layers.combo).
function runLayers(layers, { j, bar, beat, root, t, eighth, tune }) {
  if (layers.boss) {
    // the boss: kick on every eighth of the second half of each bar, a low growling square under the bass,
    // and a tom fill at the end of every second bar
    if (beat >= 4) playDrum("kick", t, 0.7);
    if (beat % 2 === 0) playVoice(noteHz(root - 12), t, eighth * 1.8, "square", 0.045);
    if (bar % 2 === 1 && beat >= 6)
      for (let k = 0; k < 2; k++) playTom(t + (k * eighth) / 2, 180 - (beat - 6) * 40 - k * 20);
  }
  const combo = layers.combo;
  if (combo < LAYERS.arpFrom) return;
  const BASS = tune.bass,
    roots = BASS[bar].split(" "),
    letter = roots[beat < 4 ? 0 : roots.length - 1][0],
    chord = CHORDS[tune === TUNES.natale && letter === "D" ? "Dmaj" : letter];
  if (beat === 0 && j % 8 === 0) {
    arpFilter().frequency.cancelScheduledValues(t);
    arpFilter().frequency.setValueAtTime(3200, t);
  }
  arp(chord, beat, t, eighth, 0.09);
  // the counter-melody: the chord's top notes, an octave up, a half bar each
  if (combo >= LAYERS.counterFrom && beat % 4 === 0)
    playVoice(hzOf(chord[beat ? 2 : 3]) * 2, t, eighth * 3.8, "triangle", 0.07);
  if (combo >= LAYERS.fullFrom) {
    playDrum("hat", t + eighth / 2, 0.7);
    if (beat === 0) playDrum("crash", t, 0.6);
  }
}
function playTom(t, f) {
  const o = audio.ctx.createOscillator(),
    g = audio.ctx.createGain();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.12);
  g.gain.setValueAtTime(0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(g).connect(audio.musicBus);
  o.start(t);
  o.stop(t + 0.16);
}
// A stinger as a part: a lead (and maybe a harmony) over a bass line, kicks, snare rolls and crashes on the
// eighths listed, played once.
function stingerPart(def) {
  return {
    eighth: () => 60 / def.bpm / 2,
    length: def.lead.length,
    once: true,
    play(i, t, eighth) {
      const held = (line) => {
        let n = 1;
        while (line[i + n] === "-") n++;
        return n;
      };
      for (const [line, vol, type] of [
        [def.lead, 0.07, "square"],
        [def.harm, 0.035, 0.25],
      ])
        if (line && line[i] !== "." && line[i] !== "-")
          playVoice(hzOf(line[i]), t, eighth * held(line) * 0.95, type, vol);
      if (def.bass[i] !== "." && def.bass[i] !== "-")
        playVoice(hzOf(def.bass[i]), t, eighth * held(def.bass) * 0.9, "triangle", 0.17);
      if (def.kicks?.includes(i)) playDrum("kick", t);
      if (def.rolls?.includes(i)) for (let k = 0; k < 2; k++) playDrum("snare", t + (k * eighth) / 2, 0.5 + i * 0.06);
      if (def.crash?.includes(i)) playDrum("crash", t);
      if (xmas() && i % 2 === 1) playDrum("bells", t, 0.6);
    },
  };
}

// ------------------------------------------------------------------ the parts
// Each part plays its i-th eighth note at audio time t; `eighth` is the length of an eighth in seconds. A part
// with a length loops round it, or goes on to `next` once it has played it.
const PARTS = {
  over: stingerPart(STINGERS.over),
  record: stingerPart(STINGERS.record),
  menu: {
    eighth: () => 60 / MENU.bpm / 2,
    length: MENU.chords.length * 8,
    play(i, t, eighth) {
      const bar = i >> 3,
        b8 = i % 8,
        f = arpFilter();
      if (b8 === 0) {
        const to = bar + 1 < MENU.cutoff.length ? MENU.cutoff[bar + 1] : 4000;
        f.frequency.cancelScheduledValues(t);
        f.frequency.setValueAtTime(MENU.cutoff[bar], t);
        f.frequency.linearRampToValueAtTime(to, t + eighth * 8);
        playVoice(hzOf(MENU.bass[bar]), t, eighth * 8 * 0.95, "triangle", bar >= MENU.bassUp ? 0.17 : 0.11);
      }
      arp(CHORDS[MENU.chords[bar]], b8, t, eighth, 0.15);
      if (bar >= MENU.beatFrom) {
        if (b8 % 2 === 0) playDrum("kick", t, 0.8);
        if (b8 === 1 || b8 === 5) playDrum("hat", t, 0.9);
      }
      if (xmas() && bar >= MENU.beatFrom && b8 % 2 === 1) playDrum("bells", t, 0.6);
    },
  },
  count: {
    eighth: () => 60 / MENU.bpm / 2,
    length: COUNT_IN.beats * 2,
    next: "run",
    play(i, t, eighth) {
      const f = arpFilter(),
        n = COUNT_IN.beats * 2;
      if (i === 0) {
        f.frequency.cancelScheduledValues(t);
        f.frequency.setValueAtTime(1500, t);
        f.frequency.exponentialRampToValueAtTime(7000, t + eighth * n);
        riser(t, eighth * n);
      }
      arp(CHORDS[COUNT_IN.chord], i, t, eighth, 0.12);
      const root = noteMidi(COUNT_IN.bass);
      playVoice(noteHz(i % 2 ? root + 12 : root), t, eighth * 0.9, "triangle", 0.15);
      if (i % 2 === 0) playDrum("kick", t, 0.8 + (0.2 * i) / n);
      // the last two beats: a snare roll in sixteenths, getting louder
      if (i >= n - 4)
        for (let k = 0; k < 2; k++) playDrum("snare", t + (k * eighth) / 2, 0.45 + (0.55 * (i - n + 4 + k / 2)) / 4);
      if (xmas() && i % 2 === 1) playDrum("bells", t, 0.6);
    },
  },
  run: {
    // a little faster the further you drive, and during a turbo
    eighth: () => 60 / (144 + Math.min(36, run.meters / 120)) / 2 / (turbo.t > 0 ? 1.2 : 1),
    play(i, t, eighth, tune, layers) {
      const { lead: LEAD, bass: BASS } = tune,
        bells = tune === TUNES.natale,
        j = i % LEAD.length,
        bar = (j / 8) | 0,
        beat = j % 8;
      if (i === 0) playDrum("crash", t);
      const note = LEAD[j];
      if (note !== "." && note !== "-") {
        let held = 1;
        while (LEAD[(j + held) % LEAD.length] === "-") held++;
        playVoice(hzOf(note), t, eighth * held * 0.92, "square", 0.05);
      }
      // bass: root and octave, with a fifth to lead into the next bar; a bar may change chord half-way
      const roots = BASS[bar].split(" "),
        root = noteMidi(roots[beat < 4 ? 0 : roots.length - 1]);
      const bassNote = [root, null, root + 12, null, root, null, root + 12, root + 7][beat];
      if (bassNote !== null) playVoice(noteHz(bassNote), t, eighth * 0.9, "triangle", 0.16);
      if (music.boom && beat % 2 === 0) {
        playBoom(noteHz(root - 12), t, eighth * 1.8, beat % 4 ? 0.6 : -0.6);
        if (beat % 4) playDrum("kick", t);
      }
      if (beat % 4 === 0) playDrum("kick", t);
      if (beat % 4 === 2) playDrum("snare", t);
      if (bells) {
        if (beat % 2 === 1 || bar % 4 === 3) playDrum("bells", t);
      } else if (beat % 2 === 1 || (bar % 4 === 3 && beat >= 6)) playDrum("hat", t);
      runLayers(layers, { j, bar, beat, root, t, eighth, tune });
    },
  },
  shop: {
    eighth: () => 60 / SHOP.bpm / 2,
    length: SHOP.chords.length * 8,
    play(i, t, eighth) {
      const LEAD = TUNES.roma.lead,
        bar = i >> 3,
        b8 = i % 8,
        names = SHOP.chords[bar].split(" "),
        name = names[b8 < 4 ? 0 : names.length - 1],
        chord = CHORDS[name],
        root = noteMidi(CHORD_ROOT[name]),
        f = arpFilter();
      if (b8 === 0) {
        f.frequency.cancelScheduledValues(t);
        f.frequency.setValueAtTime(2800, t);
        // a glockenspiel touch on each bar: the chord's top note, an octave up, ringing
        playVoice(hzOf(chord[3]) * 2, t, eighth * 4, "triangle", 0.035, { pluck: true });
      }
      // the melody as a mandolin tremolo: two plucks every eighth for as long as the note lasts
      let k = i;
      while (k > 0 && LEAD[k] === "-") k--;
      const note = LEAD[k];
      if (note !== "." && note !== "-")
        for (let p = 0; p < 2; p++)
          playVoice(hzOf(note), t + (p * eighth) / 2, (eighth / 2) * 0.95, 0.25, p ? 0.22 : 0.3, {
            dest: f,
            pluck: true,
          });
      // oom-pa: the root on beat 1, the fifth on beat 3, a soft chord on 2 and 4
      if (b8 === 0 || b8 === 4) playVoice(noteHz(b8 ? root + 7 : root), t, eighth * 1.6, "triangle", 0.1);
      if (b8 === 2 || b8 === 6)
        for (const n of [chord[1], chord[2]]) playVoice(hzOf(n), t, eighth * 0.8, "triangle", 0.05, { pluck: true });
      if (b8 % 2 === 1) playDrum(xmas() ? "bells" : "hat", t, 0.45);
    },
  },
};

/** The sequencer: schedules the current part a fraction of a second ahead of the audio clock, an eighth at a time. */
class MusicPlayer {
  playing = false;
  part = null; // the key of the part playing, in PARTS
  boom = false; // Coatto mode's bass layer (powerups/coatto.js)
  #queued = null; // the part to change to on the next beat
  #step = 0; // position in the part, in eighth notes
  #nextAt = 0; // audio time of the next eighth note
  #timer = 0;
  #tune = TUNES.roma;
  #then = null; // the stinger to play when the one playing ends
  #layers = { boss: false, combo: 0 }; // the run's extra layers, updated on each beat
  #countEnd = -1; // audio time at which the last count-in went into the run's tune

  /** Plays a part ("menu" or "shop"): straight away if nothing is playing, otherwise from the next beat. */
  play(name) {
    if (!audio.ctx || !musicOn()) return;
    if (!this.playing) return this.#begin(name);
    this.#queued = this.part === name ? null : name;
  }

  /** Starts the run's tune from the top, now (or carries on if it is playing, or the count-in is leading into it). */
  start() {
    if (!audio.ctx || !musicOn()) return;
    if (this.playing && (this.part === "run" || this.part === "count" || this.#queued === "count")) {
      this.#restoreVolume();
      return;
    }
    this.#begin("run");
  }

  /**
   * The 3-2-1, in time with the home loop: from the next beat the count-in plays for six beats, then the run's
   * tune comes in on the downbeat. Returns the seconds until that next beat (when the countdown should start), or
   * -1 when no loop is playing to keep time with (then the caller counts on its own and calls start()).
   */
  countIn() {
    if (!audio.ctx || !musicOn() || !this.playing || (this.part !== "menu" && this.part !== "shop")) return -1;
    this.#queued = "count";
    const at = this.#step % 2 === 0 ? this.#nextAt : this.#nextAt + PARTS[this.part].eighth();
    return Math.max(0, at - audio.ctx.currentTime);
  }

  /**
   * While the count-in is coming (queued on the home loop), playing or has just gone into the run's tune: the audio
   * time of the downbeat on which the run's tune comes in, else -1. The countdown's beeps are put on its beats
   * (game/flow.js, countdownCues).
   */
  get downbeatAt() {
    if (!audio.ctx || !this.playing) return -1;
    const count = PARTS.count,
      n = count.length;
    if (this.part === "count") return this.#nextAt + (n - this.#step) * count.eighth();
    if (this.#queued === "count")
      return (this.#step % 2 === 0 ? this.#nextAt : this.#nextAt + PARTS[this.part].eighth()) + n * count.eighth();
    if (this.part === "run" && this.#countEnd > audio.ctx.currentTime - 0.5) return this.#countEnd;
    return -1;
  }

  /**
   * Plays a stinger ("over", "record") in time: on the run's next beat if the run's tune is playing, after the
   * stinger playing if there is one, otherwise at once. Returns false when music is off (the caller then uses
   * a sound effect instead).
   */
  stinger(name) {
    if (!audio.ctx || !musicOn()) return false;
    if (!this.playing) this.#begin(name);
    else if (PARTS[this.part].once) this.#then = name;
    else this.#queued = name;
    return true;
  }

  /** True while a stinger is playing (or about to): the home loop waits for it. */
  get busy() {
    return this.playing && (!!PARTS[this.part]?.once || (!!this.#queued && !!PARTS[this.#queued]?.once));
  }

  /** Stops the music, fading out over `fade` seconds. */
  stop(fade = 0.4) {
    this.playing = false;
    this.part = this.#queued = this.#then = null;
    audio.keepAwake = false;
    clearInterval(this.#timer);
    this.#timer = 0;
    if (audio.ctx) {
      const g = audio.musicBus.gain,
        n = audio.ctx.currentTime;
      g.cancelScheduledValues(n);
      g.setValueAtTime(g.value, n);
      g.linearRampToValueAtTime(0, n + fade);
    }
  }

  /** Muffles the music while the game is paused (low-pass and quieter), and opens it up again on resume. */
  setPaused(paused) {
    if (!audio.ctx) return;
    const n = audio.ctx.currentTime;
    audio.musicTone.frequency.cancelScheduledValues(n);
    audio.musicTone.frequency.setTargetAtTime(paused ? 550 : 20000, n, paused ? 0.06 : 0.12);
    if (this.playing) audio.musicBus.gain.setTargetAtTime(paused ? MUSIC_VOLUME * 0.55 : MUSIC_VOLUME, n, 0.08);
  }

  #begin(name) {
    this.playing = true;
    this.#then = null;
    this.#countEnd = -1;
    audio.keepAwake = true;
    this.#switchTo(name);
    this.#nextAt = audio.ctx.currentTime + 0.05;
    this.#restoreVolume();
    if (!this.#timer) this.#timer = setInterval(() => this.#schedule(), 40);
    this.#schedule();
  }
  #switchTo(name) {
    this.part = name;
    this.#queued = null;
    this.#step = 0;
    if (name === "run") this.#tune = settings.xmas ? TUNES.natale : TUNES.roma;
  }
  #restoreVolume() {
    const g = audio.musicBus.gain,
      n = audio.ctx.currentTime;
    g.cancelScheduledValues(n);
    g.setValueAtTime(game.paused ? MUSIC_VOLUME * 0.55 : MUSIC_VOLUME, n);
    audio.musicTone.frequency.cancelScheduledValues(n);
    audio.musicTone.frequency.setValueAtTime(game.paused ? 550 : 20000, n);
  }
  // a stinger has played to its end: the next one, or silence (its last notes ring on)
  #finish() {
    if (this.#then) return (this.#switchTo(this.#then), (this.#then = null), true);
    this.playing = false;
    this.part = this.#queued = null;
    audio.keepAwake = false;
    clearInterval(this.#timer);
    this.#timer = 0;
    return false;
  }

  #schedule() {
    if (!audio.ctx || !this.playing) return;
    while (this.#nextAt < audio.ctx.currentTime + 0.2) {
      // a change waits for a beat (an even eighth: every part starts on a beat); a finished part loops or moves on
      if (this.#queued && this.#step % 2 === 0) this.#switchTo(this.#queued);
      let part = PARTS[this.part];
      if (part.length && this.#step >= part.length) {
        if (part.once && !this.#finish()) return;
        else if (part.next) {
          if (this.part === "count") this.#countEnd = this.#nextAt;
          this.#switchTo(part.next);
        } else if (!part.once) this.#step = 0;
        part = PARTS[this.part];
      }
      const eighth = part.eighth();
      // the run's layers change on the beat
      if (this.part === "run" && this.#step % 2 === 0)
        this.#layers = { boss: !!bossFight.boss, combo: game.paused ? 0 : nearMiss.combo };
      // a paused count-in stands still (the 3-2-1 on screen waits too); everything else plays on, muffled
      if (!(game.paused && this.part === "count")) {
        part.play(this.#step, this.#nextAt, eighth, this.#tune, this.#layers);
        this.#step++;
      }
      this.#nextAt += eighth;
    }
  }
}

export const music = new MusicPlayer();
