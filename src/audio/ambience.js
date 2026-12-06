// Sounds that last: the rain, and the turbo's roar. Each is created the first time it is needed and then only
// turned up and down.
import { engine } from "./engine-setup.js";
import { audio, sfxOn } from "./synth.js";
import { game } from "../game/state.js";

/**
 * A sound that keeps playing under the effects. `build(ctx)` makes its source and filters once and returns
 * { source, filters } (the node that makes the sound and the filters it goes through, in order); the volume is
 * then set with setLevel().
 */
class LoopingSound {
  #build;
  #gain = null;
  source = null;

  constructor(build) {
    this.#build = build;
  }

  get started() {
    return !!this.source;
  }

  /** Creates the sound, silent, if it does not exist yet. */
  ensure() {
    if (this.source) return;
    const { source, filters } = this.#build(audio.ctx);
    this.source = source;
    this.#gain = audio.ctx.createGain();
    this.#gain.gain.value = 0;
    [...filters, this.#gain, audio.sfxBus].reduce((from, to) => from.connect(to), source);
    source.start();
  }

  /** Glides the volume to `level` (0 when sound is off or the game is paused). */
  setLevel(level, glide) {
    this.#gain.gain.setTargetAtTime(sfxOn() && !game.paused ? level : 0, audio.ctx.currentTime, glide);
  }
}

// rain: looped noise between a highpass and a lowpass
const rainLoop = new LoopingSound((ctx) => {
  const source = ctx.createBufferSource();
  source.buffer = audio.noise;
  source.loop = true;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 900;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 7000;
  return { source, filters: [hp, lp] };
});

/** Sets the sound of the rain to how hard it is raining (0-1). */
export function rainSound(amount) {
  if (!audio.ctx) return;
  if (amount > 0.01) rainLoop.ensure();
  if (rainLoop.started) rainLoop.setLevel(0.07 * amount, 0.2);
}

// the turbo: a low sawtooth buzz whose pitch follows the speed
const turboLoop = new LoopingSound((ctx) => {
  const source = ctx.createOscillator();
  source.type = "sawtooth";
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 700;
  return { source, filters: [lp] };
});

/** Turns the turbo's roar on or off. (Silent when the vehicle's own engine sound is playing: that one revs up instead.) */
export function turboSound(on) {
  if (!audio.ctx) return;
  if (on) turboLoop.ensure();
  if (!turboLoop.started) return;
  turboLoop.source.frequency.setTargetAtTime(50 + game.speed * 0.35, audio.ctx.currentTime, 0.1);
  turboLoop.setLevel(on && !engine.on() ? 0.035 : 0, 0.08);
}
