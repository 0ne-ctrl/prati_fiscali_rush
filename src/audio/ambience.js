import { engine } from "./engine-setup.js";
import { audio, sfxOn } from "./synth.js";
import { game } from "../game/state.js";

let rainSrc = null,
  rainGain = null;
export function rainSound(k) {
  if (!audio.ctx) return;
  if (!rainSrc && k > 0.01) {
    rainSrc = audio.ctx.createBufferSource();
    rainSrc.buffer = audio.noise;
    rainSrc.loop = true;
    const hp = audio.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 900;
    const lp = audio.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 7000;
    rainGain = audio.ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(hp).connect(lp).connect(rainGain).connect(audio.sfxBus);
    rainSrc.start();
  }
  if (rainGain) rainGain.gain.setTargetAtTime(sfxOn() && !game.paused ? 0.07 * k : 0, audio.ctx.currentTime, 0.2);
}
// the turbo's engine roar: a low buzz that follows the speed while the turbo lasts
let humOsc = null,
  humGain = null;
export function turboSound(on) {
  if (!audio.ctx) return;
  if (!humOsc && on) {
    humOsc = audio.ctx.createOscillator();
    humOsc.type = "sawtooth";
    const lp = audio.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    humGain = audio.ctx.createGain();
    humGain.gain.value = 0;
    humOsc.connect(lp).connect(humGain).connect(audio.sfxBus);
    humOsc.start();
  }
  if (!humOsc) return;
  humOsc.frequency.setTargetAtTime(50 + game.speed * 0.35, audio.ctx.currentTime, 0.1);
  humGain.gain.setTargetAtTime(on && sfxOn() && !game.paused && !engine.on() ? 0.035 : 0, audio.ctx.currentTime, 0.08);
}
