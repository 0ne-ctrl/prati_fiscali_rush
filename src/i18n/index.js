// The text in the player's language. Every string the player reads goes through tr(key); the tables are in
// strings.js (the feature modules progress/, workshop/, audio/engine.js and device/ keep their own next to their code).
import { settings } from "../data/settings.js";
import { STRINGS } from "./strings.js";
import { XMAS_STRINGS } from "./xmas-strings.js";
import { FEST_STRINGS } from "./fest-strings.js";
import { STORY_STRINGS } from "../story/strings.js";

/** The string for `key` in the current language (Italian or English, never mixed), in its Christmas wording
 *  while the Christmas version is on, or its festival wording while a festival is on (world/festivals.js). The story
 *  mode's text has its own table (story/strings.js). */
export const tr = (key) =>
  (settings.xmas && XMAS_STRINGS[settings.lang][key]) ||
  (settings.fest && FEST_STRINGS[settings.fest][settings.lang][key]) ||
  (STRINGS[settings.lang][key] ?? STORY_STRINGS[settings.lang][key]);

/** tr(key) with its {x} placeholders filled in from `values`, for example format("cu_recTop", { n: 3 }). */
export const format = (key, values) => tr(key).replace(/\{(\w)\}/g, (_, name) => values[name]);

/** The locale numbers and dates are written in, for the current language. */
export const locale = () => (settings.lang === "it" ? "it-IT" : "en-GB");

/** A whole number as the player reads it ("1.250" in Italian, "1,250" in English). */
export const formatNumber = (n) => Math.floor(n).toLocaleString(locale());

/** A distance in metres as the player reads it: "850 m", and in km (one decimal, rounded down) from 1 km up. */
export const formatDistance = (m) =>
  m >= 1000 ? (Math.floor(m / 100) / 10).toLocaleString(locale()) + " km" : Math.floor(m) + " m";
