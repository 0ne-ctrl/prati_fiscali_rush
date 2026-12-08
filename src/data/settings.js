// The player's settings, remembered between visits: language, sound, difficulty and the Christmas version.
// (Vibration on/off is kept by device/device.js, next to the code that vibrates.)
import { KEYS, readText } from "../core/storage.js";
import { clamp } from "../core/util.js";
import { STRINGS } from "../i18n/strings.js";

export const settings = {
  lang: "it", // "it" or "en"
  audioMode: 0, // 0 = music + effects, 1 = effects only, 2 = off
  difficulty: "normal", // a key of DIFFICULTIES (game/difficulty.js)
  xmas: false, // the Christmas version: snow, lights, the tree in Piazza Venezia, pandoro, carols (xmas/)
};

// language: the one chosen last time, otherwise the phone's (Italian for Italian phones, English for the rest)
const phoneLang = (navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en";
settings.lang = readText(KEYS.lang) || phoneLang;
if (!STRINGS[settings.lang]) settings.lang = "it";

const storedAudio = readText(KEYS.audio);
if (storedAudio !== null) settings.audioMode = clamp(+storedAudio | 0, 0, 2);

settings.difficulty = readText(KEYS.difficulty) || "normal";

settings.xmas = readText(KEYS.xmas) === "1";
