// Event alerts: a small pill under the HUD's lines (icon + a few words) each time something is coming: an encounter
// ahead ("LAVORI TRA 60 M", "BOSS: ER PICCIONE IMPERATORE"), Er Vigile, the thieving gull, a passenger waiting, a
// power-up coming on screen, the rain... The first time, the hint card explains the thing (game/hints.js) and the
// pill keeps quiet; afterwards the pill is the heads-up. The catalogue (words, icons, priorities) is data/alerts.js;
// most alerts are noticed by game/alert-watch.js, a few are announced by their own module at the moment it knows.
//
// announce(id, opts) is the one way in, and every alert that actually goes on screen is also told to the rest of the
// game as a "pfr:alert" event (core/events.js, detail { id, pri, danger }), for a sound or a vibration to hang on.
//
// At most two pills at once, one under the other; more wait their turn by priority and are dropped when stale (an
// alert that comes too late is noise). A higher-priority alert makes the lowest one showing bow out. A pill never
// shares its place with the big banners in the middle of the screen (game/update.js): while one rises through it,
// the pill waits, its clock stopped. The Options can turn alerts off (settings.alerts).
import { hex, textWidth } from "../../third_party/pixelfx/src/core/index.js";
import { emitGameEvent } from "../core/events.js";
import { W, fill } from "../core/screen.js";
import { ALERTS, ALERT_TTL, ICONS, ICON_COLOURS, alertLabel } from "../data/alerts.js";
import { COL } from "../data/palettes.js";
import { settings } from "../data/settings.js";
import { tr } from "../i18n/index.js";
import { coatto } from "../powerups/coatto.js";
import { hintPending } from "./hints.js";
import { game, hint, tutorial, world } from "./state.js";

const SLOTS = 2;
// seconds an alert may wait for a place (or behind a big banner) before it is dropped as stale
const MAX_WAIT = 2.2;
// pill height (with its outline) and the step between the two slots
const PILL_H = 11,
  STEP = 13;
// seconds of the entrance (a short drop into place) and of the exit (folded up to the icon)
const IN_T = 0.16,
  OUT_T = 0.2;

/** The alerts waiting and showing: { id, a, text, tw (its width), t, wait, seq, slot (-1 waiting), age, held }. */
const alerts = [];
// what has been announced this run, by id:key, so a thing is announced once (the same boss, the same item...)
const said = new Set();
let seq = 0;
// where the first slot was drawn last (render/hud.js puts it under the HUD's lines)
let baseY = 40;

const iconCols = Object.fromEntries(Object.entries(ICON_COLOURS).map(([k, c]) => [k, hex(c)]));
const tileCols = Object.fromEntries(Object.entries(ALERTS).map(([id, a]) => [id, hex(a.col)]));
const BODY = hex("#2b1410"),
  BODY_L = hex("#5a2a1a");

/**
 * Announces alert `id` (a key of data/alerts.js). opts: { key } names the thing, so it is announced only once a run
 * (an item, a boss visit...); { more } adds words after the label ("TRA 60 M", a boss's name); { ttl } seconds.
 * Returns whether the alert system took it on (queued, showing, or already said): false while alerts are off, the
 * hint card for the thing has still to come, or no run is being played. Modules that used to put up a banner of their
 * own put it up when this answers false, so nothing is lost with alerts off.
 */
export function announce(id, opts = {}) {
  const a = ALERTS[id];
  if (!a || game.screen !== "play" || tutorial.step >= 0) return false;
  // (a named thing is considered once: not announced again after its hint card, nor once alerts come back on)
  const key = opts.key !== undefined ? id + ":" + opts.key : null;
  if (key && said.has(key)) return settings.alerts;
  if (key) said.add(key);
  if (!settings.alerts || hint.id) return false;
  if (a.hint && hintPending(a.hint)) return false; // the card will say it, with an arrow
  const text = alertLabel(tr, id) + (opts.more ? " " + opts.more : "");
  const same = alerts.find((q) => q.id === id);
  if (same) {
    // the same kind already up or waiting: it says the newest words and starts its time again
    same.text = text;
    same.tw = textWidth(text);
    same.t = Math.max(same.t, opts.ttl ?? a.ttl ?? ALERT_TTL);
    same.wait = 0;
    return true;
  }
  const t = opts.ttl ?? a.ttl ?? ALERT_TTL;
  alerts.push({ id, a, text, tw: textWidth(text), t, wait: 0, seq: ++seq, slot: -1, age: 0, held: false });
  return true;
}

/** Takes alerts off the screen at once (their thing has started, with its own big banner). */
export function dismiss(...ids) {
  for (const q of alerts) if (ids.includes(q.id)) q.t = Math.min(q.t, q.slot >= 0 && !q.held ? OUT_T : 0);
}

export const alertsShowing = () => alerts.filter((q) => q.slot >= 0).map((q) => q.id);

/** Every step of the game (game/update.js). */
export function updateAlerts(dt) {
  if (game.screen !== "play" || tutorial.step >= 0 || !settings.alerts) {
    alerts.length = 0;
    if (game.screen !== "play" && game.screen !== "dying") said.clear(); // a new run announces everything again
    return;
  }
  if (!alerts.length) return;
  // a pill whose hint card has just come up (the card says it all) goes
  for (const q of alerts) if (hint.id && q.a.hint === hint.id) q.t = 0;
  // the waiting ones, best first, take the free slots; the best of the rest makes the weakest showing bow out
  const waiting = alerts.filter((q) => q.slot < 0).sort((x, y) => y.a.pri - x.a.pri || x.seq - y.seq);
  for (const q of waiting) {
    const used = alerts.filter((s) => s.slot >= 0).map((s) => s.slot);
    if (used.length >= SLOTS) {
      const weakest = alerts.filter((s) => s.slot >= 0).sort((x, y) => x.a.pri - y.a.pri || x.seq - y.seq)[0];
      if (weakest.a.pri < q.a.pri) weakest.t = Math.min(weakest.t, OUT_T);
      break;
    }
    q.slot = used.includes(0) ? 1 : 0;
  }
  for (const q of alerts) q.held = q.slot >= 0 && underBanner(slotY(q));
  // a more important pill held behind a banner swaps places with a lesser one in the clear
  for (const q of alerts) {
    const r = q.held && alerts.find((o) => o.slot >= 0 && !o.held && o.a.pri < q.a.pri);
    if (!r) continue;
    [q.slot, r.slot] = [r.slot, q.slot];
    q.held = false;
    r.held = true;
  }
  for (const q of alerts) {
    if (q.slot < 0 || q.held) q.wait += dt;
    else {
      // (told to the rest of the game the moment it is first seen, for a sound to go with it)
      if (!q.age) emitGameEvent("alert", { id: q.id, pri: q.a.pri, danger: !!q.a.danger });
      q.t -= dt;
      q.age += dt;
    }
    if (q.wait > MAX_WAIT) q.t = 0; // stale: what it announced is already here
  }
  for (let i = alerts.length - 1; i >= 0; i--) if (alerts[i].t <= 0) alerts.splice(i, 1);
}

const slotY = (q) => baseY + q.slot * STEP;
// whether a big banner in the middle of the screen (or a line under it) is passing through a pill at y
function underBanner(y) {
  for (const p of world.popups) {
    if (p.hold || p.x !== W / 2) continue;
    const top = p.y - 1,
      bottom = p.y + (p.big ? 15 : 6);
    if ((p.big || p.banner) && bottom >= y - 1 && top <= y + PILL_H) return true;
  }
  return false;
}

/**
 * Draws the pills, the first at y (render/hud.js: under the street plaque's lines, below Coatto mode's timer when it
 * is running), and returns the y under the last slot in use.
 */
export function drawAlerts(p, y) {
  if (coatto.t > 0) y += 14; // (the stereo's timer is drawn at the old y by powerups/coatto.js)
  y = Math.max(y, 43); // (clear of the fare panel at the top right, passengers/draw.js, which ends at 42)
  baseY = y;
  if (hint.id || !alerts.length) return y;
  let bottom = y;
  for (const q of alerts) {
    if (q.slot < 0 || q.held) continue;
    const yy = slotY(q);
    drawPill(p, q, yy);
    bottom = Math.max(bottom, yy + STEP);
  }
  return bottom;
}

// Opaque, like the rest of the pixel art (a see-through pill only muddles the scenery behind it): it drops into place
// in a few frames, a danger's tile flashes white as it arrives, and in its last moments it folds up to its icon.
// With reduced motion it simply appears and goes.
function drawPill(p, q, y) {
  const calm = settings.reduceMotion,
    folding = q.t < OUT_T,
    w = folding ? 11 : q.tw + 15,
    x = Math.round(W / 2 - (q.tw + 15) / 2),
    k = calm ? 1 : Math.min(1, q.age / IN_T);
  if (calm && folding) return;
  y -= Math.round(3 * (1 - k)); // (a short drop into place)
  fill(x, y, w, PILL_H, COL.ink);
  fill(x + 1, y + 1, w - 2, PILL_H - 2, BODY);
  const tile = tileCols[q.id];
  fill(x + 1, y + 1, 9, 9, !calm && q.a.danger && q.age < 0.12 ? COL.white : tile);
  const rows = ICONS[q.a.icon];
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 7; c++) {
      const ch = rows[r][c];
      if (ch !== ".") fill(x + 2 + c, y + 2 + r, 1, 1, iconCols[ch]);
    }
  if (folding) return;
  fill(x + 10, y + 1, w - 11, 1, BODY_L);
  p.text(q.text, x + 12, y + 3, q.a.danger ? tile : COL.cream);
}

/** Debug and tests: everything forgotten. */
export function resetAlerts() {
  alerts.length = 0;
  said.clear();
}
