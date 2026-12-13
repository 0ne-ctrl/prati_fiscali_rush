// Which music goes with the screens outside a run: the home loop on the home screen and on the game-over screen
// (after a short silence and once the knock-out and record stingers have played out), the light theme in the shop and the
// workshop, and the story's theme (story.theme) on its chapter list, in a chapter's scenes and on its end panel. It follows the panels being shown and hidden, so the screens need not know about it. The runs start
// their own music (game/flow.js, game/tutorial.js).
import { audio, musicOn, onAudioRunning } from "./synth.js";
import { music } from "./music.js";
import { $ } from "../core/dom.js";
import { game, story } from "../game/state.js";

const GAME_OVER_SILENCE = 1800; // ms of quiet on the game-over screen before the home loop comes back
const SHOP_PANELS = ["shop", "cust"];
const STORY_PANELS = ["story", "stend"];
let lastScreen = "",
  overTimer = 0;

const wanted = () => story.theme || (SHOP_PANELS.some((id) => !$(id).hidden) ? "shop" : "menu");

// the quiet after a game over ends, once the stingers (knock-out, new record) have played out
function endSilence() {
  overTimer = music.busy ? setTimeout(endSilence, 400) : 0;
  if (!overTimer) syncMenuMusic();
}

/** Brings the music in line with the screen showing (call it whenever that may have changed). */
export function syncMenuMusic() {
  const screen = game.screen === "scene" ? "title" : game.screen; // (a story scene has the music of a menu)
  if (screen !== "title" && screen !== "over") {
    lastScreen = screen;
    clearTimeout(overTimer);
    overTimer = 0;
    return;
  }
  if (!audio.ctx || !musicOn()) {
    if (music.playing) music.stop(0.15);
    lastScreen = screen;
    return;
  }
  // the sound is not allowed yet (no touch so far): the loop starts when it is (onAudioRunning, below)
  if (audio.ctx.state !== "running" && !music.playing) return;
  if (screen === "over" && lastScreen !== "over") {
    lastScreen = screen;
    clearTimeout(overTimer);
    overTimer = setTimeout(endSilence, GAME_OVER_SILENCE);
    return;
  }
  lastScreen = screen;
  if (overTimer) return; // still in the silence after a game over
  music.play(wanted());
}

export function initMenuMusic() {
  // the home loop needs the sound unlocked by a first touch (audio/synth.js): it starts as soon as the sound runs,
  // whatever touch it was (a button, the empty background, a panel that keeps its touches to itself), at load if the
  // browser allows sound then, and when the page comes back from the background
  onAudioRunning(syncMenuMusic);
  for (const ev of ["pointerdown", "pointerup", "touchend", "click", "keydown"])
    addEventListener(ev, () => setTimeout(syncMenuMusic, 0), { capture: true, passive: true });
  syncMenuMusic();
  const watch = new MutationObserver(syncMenuMusic);
  for (const id of ["title", "over", ...SHOP_PANELS, ...STORY_PANELS])
    watch.observe($(id), { attributes: true, attributeFilter: ["hidden"] });
}
