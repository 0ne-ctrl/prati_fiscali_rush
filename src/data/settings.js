// The player's settings, remembered between visits: language, sound, difficulty and the Christmas version.
// (Vibration on/off is kept by device/device.js, next to the code that vibrates.)
import { KEYS, readText, writeText } from "../core/storage.js";
import { clamp } from "../core/util.js";
import { STRINGS } from "../i18n/strings.js";

export const settings = {
  lang: "it", // "it" or "en"
  audioMode: 0, // 0 = music + effects, 1 = effects only, 2 = off
  difficulty: "normal", // a key of DIFFICULTIES (game/difficulty.js)
  xmas: false, // the Christmas version: snow, lights, the tree in Piazza Venezia, pandoro, carols (xmas/)
  reduceMotion: false, // no screen shake, no strong flashes, no confetti: the phone's setting until the player picks
  alerts: true, // the event alerts, the small pills under the HUD saying what is coming (game/alerts.js)
  fest: null, // the festival on now ("carnevale", "nataleRoma", "ferragosto") or null: set by world/festivals.js
};

// language: the one chosen last time, otherwise the phone's (Italian for Italian phones, English for the rest)
const phoneLang = (navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en";
settings.lang = readText(KEYS.lang) || phoneLang;
if (!STRINGS[settings.lang]) settings.lang = "it";

const storedAudio = readText(KEYS.audio);
if (storedAudio !== null) settings.audioMode = clamp(+storedAudio | 0, 0, 2);

settings.difficulty = readText(KEYS.difficulty) || "normal";

settings.xmas = readText(KEYS.xmas) === "1";

// reduce motion: the Options toggle wins; with none saved, the phone's own "reduce motion" setting decides
const osMotion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
const storedMotion = readText(KEYS.motion);
settings.reduceMotion = storedMotion === null ? !!osMotion?.matches : storedMotion === "1";
const paintMotion = () =>
  typeof document !== "undefined" && document.documentElement.classList.toggle("calm", settings.reduceMotion);
paintMotion();
osMotion?.addEventListener?.("change", (e) => {
  if (readText(KEYS.motion) !== null) return;
  settings.reduceMotion = e.matches;
  paintMotion();
});
export function setReduceMotion(on) {
  settings.reduceMotion = !!on;
  writeText(KEYS.motion, on ? "1" : "0");
  paintMotion();
}

// the event alerts: on unless turned off in the Options
settings.alerts = readText(KEYS.alerts) !== "0";
export function setAlertsOn(on) {
  settings.alerts = !!on;
  writeText(KEYS.alerts, on ? "1" : "0");
}
