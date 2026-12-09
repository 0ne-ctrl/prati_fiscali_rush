// The music: an original chiptune in A minor with a tarantella feel, played by a small sequencer
// (square-wave lead, triangle bass, noise drums). It speeds up a little as the run gets longer and during a turbo.
// In the Christmas version (xmas/) it plays Jingle Bells instead (James Lord Pierpont, 1857, public domain), with
// sleigh bells in place of the hi-hat.
import { audio, musicOn } from "./synth.js";
import { random } from "../core/util.js";
import { settings } from "../data/settings.js";
import { game, run, turbo } from "../game/state.js";

// "." = rest, "-" = hold the previous note. 8 eighth notes per bar; one bass root per bar (two if it changes
// chord half-way).
const notes = (text) => text.replace(/\|/g, " ").trim().split(/\s+/);
const TUNES = {
  // original chiptune in A minor, tarantella-flavoured: 16 bars, A (minor) then B (relative major)
  roma: {
    lead: notes(
      "A4 - C5 E5 A5 - E5 C5 | D5 - F5 A5 G5 F5 E5 D5 | E5 - G#4 B4 E5 - D5 C5 | B4 C5 D5 B4 E5 - - . |" +
        "A4 - C5 E5 A5 - B5 C6 | B5 A5 G5 F5 E5 - D5 E5 | F5 E5 D5 C5 B4 - E5 G#5 | A5 - E5 - A4 - . . |" +
        "C5 E5 G5 E5 C6 - G5 E5 | F5 A5 C6 A5 F5 - E5 D5 | G4 B4 D5 G5 F5 E5 D5 B4 | C5 - E5 - G5 - - . |" +
        "A4 C5 E5 A5 G5 F5 E5 D5 | D5 F5 A5 F5 D5 - C5 B4 | E5 - B4 E5 G#5 - B5 G#5 | A5 - - - E5 - . .",
    ),
    bass: ["A2", "D3", "E2", "E2", "A2", "C3", "D3 E2", "A2", "C3", "F2", "G2", "C3", "A2", "D3", "E2", "A2"],
  },
  // Jingle Bells in G, an octave up so the square wave rings like a music box: verse, then chorus twice
  natale: {
    lead: notes(
      "D5 - B5 - A5 - G5 - | D5 - - - - - D5 D5 | D5 - B5 - A5 - G5 - | E5 - - - - - - . |" +
        "E5 - C6 - B5 - A5 - | F#5 - - - - - - . | D6 - D6 - C6 - A5 - | B5 - - - - - - . |" +
        "D5 - B5 - A5 - G5 - | D5 - - - - - D5 D5 | D5 - B5 - A5 - G5 - | E5 - - - - - E5 - |" +
        "E5 - C6 - B5 - A5 - | D6 - D6 - D6 - D6 - | E6 - D6 - C6 - A5 - | G5 - - - D6 - - . |" +
        "B5 - B5 - B5 - - . | B5 - B5 - B5 - - . | B5 - D6 - G5 - - A5 | B5 - - - - - - . |" +
        "C6 - C6 - C6 - - C6 | C6 - B5 - B5 - B5 B5 | B5 - A5 - A5 - B5 - | A5 - - - D6 - - . |" +
        "B5 - B5 - B5 - - . | B5 - B5 - B5 - - . | B5 - D6 - G5 - - A5 | B5 - - - - - - . |" +
        "C6 - C6 - C6 - - C6 | C6 - B5 - B5 - B5 B5 | D6 - D6 - C6 - A5 - | G5 - - - - - . .",
    ),
    bass: [
      ...["G2", "G2", "G2", "C3", "C3", "D3", "D3", "G2", "G2", "G2", "G2", "C3", "C3", "D3", "D3", "G2 D3"],
      ...["G2", "G2", "G2", "G2", "C3", "G2", "A2", "D3", "G2", "G2", "G2", "G2", "C3", "G2", "D3", "G2"],
    ],
  },
};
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
      g.gain.linearRampToValueAtTime(0.11 * (1 - i * 0.22), t + i * 0.028 + 0.004);
      g.gain.linearRampToValueAtTime(0.03 * (1 - i * 0.22), t + i * 0.028 + 0.02);
    }
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.buffer = audio.noise;
    s.connect(f).connect(g).connect(audio.musicBus);
    s.start(t, random() * 0.5);
    s.stop(t + 0.18);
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
// Coatto mode (powerups/coatto.js): a booming sub-bass and a kick on every beat on top of the tune, the sub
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

/** The sequencer: schedules the tune a fraction of a second ahead of the audio clock, one eighth note at a time. */
class MusicPlayer {
  playing = false;
  boom = false; // Coatto mode's bass layer (powerups/coatto.js)
  #step = 0; // position in the tune, in eighth notes
  #nextAt = 0; // audio time of the next eighth note
  #timer = 0;
  #tune = TUNES.roma;

  /** Starts the tune from the top (or carries on if it is already playing). Does nothing if music is off. */
  start() {
    if (!audio.ctx || !musicOn()) return;
    if (!this.playing) {
      this.playing = true;
      this.#step = 0;
      this.#tune = settings.xmas ? TUNES.natale : TUNES.roma;
      this.#nextAt = audio.ctx.currentTime + 0.05;
    }
    audio.musicBus.gain.cancelScheduledValues(audio.ctx.currentTime);
    audio.musicBus.gain.setValueAtTime(0.5, audio.ctx.currentTime);
    if (!this.#timer) this.#timer = setInterval(() => this.#schedule(), 40);
    this.#schedule();
  }

  /** Stops the tune, fading out over `fade` seconds. */
  stop(fade = 0.4) {
    this.playing = false;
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

  /** Silences the tune while the game is paused; it picks up where it left off. */
  setPaused(paused) {
    if (audio.ctx && this.playing) audio.musicBus.gain.setTargetAtTime(paused ? 0 : 0.5, audio.ctx.currentTime, 0.05);
  }

  #schedule() {
    if (!audio.ctx || !this.playing) return;
    // a little faster the further you drive, and during a turbo
    const eighth = 60 / (144 + Math.min(36, run.meters / 120)) / 2 / (turbo.t > 0 ? 1.2 : 1);
    const { lead: LEAD, bass: BASS } = this.#tune,
      bells = this.#tune === TUNES.natale;
    while (this.#nextAt < audio.ctx.currentTime + 0.2) {
      const t = this.#nextAt,
        i = this.#step % LEAD.length,
        bar = (i / 8) | 0,
        beat = i % 8;
      if (!game.paused) {
        const note = LEAD[i];
        if (note !== "." && note !== "-") {
          let held = 1;
          while (LEAD[(i + held) % LEAD.length] === "-") held++;
          playVoice(noteHz(noteMidi(note)), t, eighth * held * 0.92, "square", 0.05);
        }
        // bass: root and octave, with a fifth to lead into the next bar; a bar may change chord half-way
        const roots = BASS[bar].split(" "),
          root = noteMidi(roots[beat < 4 ? 0 : roots.length - 1]);
        const bassNote = [root, null, root + 12, null, root, null, root + 12, root + 7][beat];
        if (bassNote !== null) playVoice(noteHz(bassNote), t, eighth * 0.9, "triangle", 0.16);
        if (this.boom && beat % 2 === 0) {
          playBoom(noteHz(root - 12), t, eighth * 1.8, beat % 4 ? 0.6 : -0.6);
          if (beat % 4) playDrum("kick", t);
        }
        if (beat % 4 === 0) playDrum("kick", t);
        if (beat % 4 === 2) playDrum("snare", t);
        if (bells) {
          if (beat % 2 === 1 || bar % 4 === 3) playDrum("bells", t);
        } else if (beat % 2 === 1 || (bar % 4 === 3 && beat >= 6)) playDrum("hat", t);
        this.#step++;
      }
      this.#nextAt += eighth;
    }
  }
}

export const music = new MusicPlayer();
