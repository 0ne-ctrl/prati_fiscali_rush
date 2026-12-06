import { makeEngine } from "../engine.js";
import { audio, musicOn, sfxOn } from "./synth.js";
import { settings } from "../data/settings.js";

// engine sounds per vehicle (src/engine.js): on the effects bus, ticked every frame from frame()
export let engine = null;
export function initEngine() {
  engine = makeEngine({
    ac: () => audio.ctx,
    out: () => audio.sfxBus,
    noise: () => audio.noise,
    sfx: sfxOn,
    music: musicOn,
    lang: () => settings.lang,
  });
}
