import { clamp } from "../core/util.js";
import { DIFFICULTIES } from "../game/difficulty.js";
import { STRINGS } from "../i18n/strings.js";

export const settings = {
  lang: "it",
  audioMode: 0,
  difficulty: "normal",
};

try {
  const m = localStorage.getItem("piccioni-audio");
  if (m !== null) settings.audioMode = clamp(+m | 0, 0, 2);
} catch (e) {}
try {
  settings.lang =
    localStorage.getItem("piccioni-lang") ||
    ((navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en");
} catch (e) {}
if (!STRINGS[settings.lang]) settings.lang = "it";
try {
  const d = localStorage.getItem("piccioni-diff");
  if (DIFFICULTIES[d]) settings.difficulty = d;
} catch (e) {}
