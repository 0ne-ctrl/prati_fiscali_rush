// The text in the player's language. Every string the player reads goes through tr(key); the tables are in
// strings.js (the feature modules progress/, workshop/, audio/engine.js and device/ keep their own next to their code).
import { settings } from "../data/settings.js";
import { STRINGS } from "./strings.js";
import { XMAS_STRINGS } from "./xmas-strings.js";

/** The string for `key` in the current language (Italian or English, never mixed), in its Christmas wording
 *  while the Christmas version is on. */
export const tr = (key) => (settings.xmas && XMAS_STRINGS[settings.lang][key]) || STRINGS[settings.lang][key];

/** tr(key) with its {x} placeholders filled in from `values`, for example format("cu_recTop", { n: 3 }). */
export const format = (key, values) => tr(key).replace(/\{(\w)\}/g, (_, name) => values[name]);
