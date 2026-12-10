// Rome's festivals, on by themselves when their days come round (world/festival-dates.js works the days out from
// the date, offline): Carnevale (confetti, frappe instead of the maritozzo), the Natale di Roma (centurions on every
// pavement, laurel and SPQR banners) and Ferragosto (an empty, sun-baked city, heat haze, grattachecca instead of
// the maritozzo). While one is in season the home screen's Christmas switch becomes its switch, so the player can
// turn it off; the choice lasts until that festival ends. The debug menu can force any of them.
//
// settings.fest holds the festival on now (or null): the drawing (render/festivals.js), the wording (tr() in
// i18n/index.js, from i18n/fest-strings.js) and the rules below read it. A festival and the Christmas version never
// show together: while a festival is in season, Christmas is off (the saved Christmas choice is kept for after).
import { KEYS, readJson, readText, writeJson } from "../core/storage.js";
import { random } from "../core/util.js";
import { settings } from "../data/settings.js";
import { FESTIVAL_IDS, festivalOn, occurrence } from "./festival-dates.js";
import { unlocked } from "../progress/unlocks.js";

/**
 * season  the festival whose days these are (or the one forced by the debug menu), null out of season
 * occ     which occurrence of it ("ferragosto-2027"), for the player's choice
 * stored  { occ, on } the player's switch for one occurrence; force: a festival id or "none" from the debug menu
 */
export const festival = { season: null, occ: "" };
let stored = normaliseFestStore(readJson(KEYS.fest));

/** The stored festival switch made whole: { occ, on, force }. */
export function normaliseFestStore(raw) {
  const s = { occ: "", on: true, force: null };
  if (!raw || typeof raw !== "object") return s;
  if (typeof raw.occ === "string") s.occ = raw.occ;
  if (typeof raw.on === "boolean") s.on = raw.on;
  if (raw.force === "none" || FESTIVAL_IDS.includes(raw.force)) s.force = raw.force;
  return s;
}

/** Works out the season for today (or the forced one) and switches the festival on or off to match. */
export function refreshFestival(now = new Date()) {
  const forced = stored.force;
  // (out of the calendar until the festivals have joined the game on the city's ladder, progress/unlocks.js; the
  // debug menu's forced one comes anyway)
  festival.season = forced === "none" ? null : forced || (unlocked("festivals") ? festivalOn(now) : null);
  festival.occ = festival.season ? (forced ? "force-" : "") + occurrence(festival.season, now) : "";
  // on unless the player switched this very occurrence off
  const on = !!festival.season && !(stored.occ === festival.occ && stored.on === false);
  applyFestival(on ? festival.season : null);
}
function applyFestival(id) {
  settings.fest = id;
  // Christmas steps aside for the whole of a festival's season, also with the festival switched off (the home
  // screen's switch is the festival's then, so Christmas could not be turned off), and comes back as the player
  // left it once the season is over
  settings.xmas = festival.season ? false : readText(KEYS.xmas) === "1";
}

/** The festival on now, or null. */
export const activeFestival = () => settings.fest;
/** Whether a festival is in season (its switch replaces the Christmas one on the home screen). */
export const festivalInSeason = () => !!festival.season;

/** The home screen switch, in season: on or off for the rest of this festival. */
export function setFestivalOn(on) {
  if (!festival.season) return;
  stored.occ = festival.occ;
  stored.on = !!on;
  writeJson(KEYS.fest, stored);
  applyFestival(on ? festival.season : null);
}

/** Debug: force a festival (an id), none at all ("none"), or go back to the calendar (null). */
export function forceFestival(id) {
  stored.force = id;
  stored.occ = "";
  stored.on = true;
  writeJson(KEYS.fest, stored);
  refreshFestival();
}
export const forcedFestival = () => stored.force;

// ---- what a festival changes on the road ----

/** Factor on the gap between pieces of traffic: on Ferragosto the city is empty. */
export const festivalTrafficGap = () => (settings.fest === "ferragosto" ? 1.9 : 1);

/** The weather a festival wants: no rain on Ferragosto (null = leave it to the weather). */
export const festivalWeather = () => (settings.fest === "ferragosto" ? false : null);

/** What stands on the pavement: on the Natale di Roma centurions turn up everywhere. */
export function festivalProp(k) {
  if (settings.fest !== "nataleRoma") return k;
  if (k === "tourists") return "centurion";
  if ((k === "bin" || k === "scooter" || k === "parked") && random() < 0.3) return "centurion";
  return k;
}

refreshFestival();
