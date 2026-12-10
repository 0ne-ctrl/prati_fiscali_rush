// Event alerts: a small sign (an icon and a few words) that flips up in the street plaque's place, just under the
// score bar, when something is coming that you cannot see yet or have to decide about: the boss or a road event
// ahead ("BOSS TRA 70 M"), Er Vigile, the thieving gull, a passenger waiting, the car wash, a nasone while the glass
// is dirty, a red you could run. Things already plain to see (a pickup on the road, the rain) get no sign. The first
// time, the hint card explains the thing (game/hints.js) and the sign keeps quiet, also while that card has still to
// come in a later run (but for a danger); afterwards the sign is the heads-up. The catalogue (words, icons, priorities) is data/alerts.js; most alerts are noticed by
// game/alert-watch.js, a few are announced by their own module at the moment it knows.
//
// announce(id, opts) is the one way in, and every alert that actually goes on screen is also told to the rest of the
// game as a "pfr:alert" event (core/events.js, detail { id, pri, danger }), for a sound or a vibration to hang on.
//
// One sign at a time, always in the same place: the middle of the screen, where the banners, the combo counter and
// the birds are, stays theirs. The others wait their turn by priority (a danger sends a lesser sign off at once);
// a lesser one that has waited too long is dropped (what it announced is already here), a danger waits while its
// thing is still coming and then shows for a shorter time. The Options can turn alerts off (settings.alerts).
import { hex, textWidth } from "../../third_party/pixelfx/src/core/index.js";
import { emitGameEvent } from "../core/events.js";
import { W, cv, fill, view } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { ALERTS, ALERT_TTL, ICONS, ICON_COLOURS, alertLabel } from "../data/alerts.js";
import { COL } from "../data/palettes.js";
import { settings } from "../data/settings.js";
import { tr } from "../i18n/index.js";
import { hintPending, hintUnseen } from "./hints.js";
import { game, hint, taxi, tutorial } from "./state.js";

// seconds an alert may wait for the sign before it is dropped as stale (long enough to sit out one danger's sign);
// one that can tell whether its thing is still coming (opts.live) is dropped as soon as it has come and gone, and
// waits longer until then: a danger as long as it takes, so it is never lost. Once up, it stays at least MIN_T.
const MAX_WAIT = 3.5,
  LIVE_WAIT = 6,
  MIN_T = 1.2;
const patience = (q) => (q.live ? (q.a.danger ? Infinity : LIVE_WAIT) : q.a.danger ? LIVE_WAIT : MAX_WAIT);
// a sign shown this long can be sent off early by a more important one
const MIN_SEEN = 0.8;
// the plaque shows again for a moment between two signs
const GAP = 0.3;
// the plaque's row (render/hud.js): the small sign sits on it exactly, the big one a pixel over it on each side
const ROW_Y = 25;
// seconds of the entrance (a short drop into place) and of the exit (folded up to the icon)
const IN_T = 0.16,
  OUT_T = 0.2;

/** The alerts waiting and showing: { id, a, text, tw / twb (its width in the small / big font), t, wait, seq, on, age, live }. */
const alerts = [];
// what has been announced this run, by id:key, so a thing is announced once (the same boss, the same light...);
// and how many times each kind has been shown this run (for the ones with a limit, data/alerts.js: perRun)
const said = new Set();
const shown = new Map();
let seq = 0,
  gapT = 0;

const iconCols = Object.fromEntries(Object.entries(ICON_COLOURS).map(([k, c]) => [k, hex(c)]));
const tileCols = Object.fromEntries(Object.entries(ALERTS).map(([id, a]) => [id, hex(a.col)]));
const BODY = hex("#2b1410"),
  BODY_L = hex("#5a2a1a");

/**
 * Announces alert `id` (a key of data/alerts.js). opts: { key } names the thing, so it is announced only once a run
 * (a boss visit, a light...); { more } adds words after the label ("TRA 60 M"); { ttl } seconds; { live } a function
 * saying whether the thing is still coming (a waiting alert whose thing has come and gone is dropped).
 * Returns whether the alert system took it on (queued, showing, already said, or one of the alerts that are taken
 * without a sign): false while alerts are off, the hint card for the thing is to come in this run, or no run is being
 * played. Modules that used to put up a banner of their own put it up when this answers false, so nothing is lost
 * with alerts off.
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
  // a card that will come in a later run: until it has explained the thing, no sign names it (and no banner either),
  // except for a danger, which is always worth a heads-up
  if (a.hint && !a.danger && hintUnseen(a.hint)) return true;
  if (a.quiet) return true; // plain to see: no sign, and no banner either
  const n = shown.get(id) || 0;
  if (n === Infinity || (a.perRun && n >= a.perRun)) return true;
  const text = alertLabel(tr, id) + (opts.more ? " " + opts.more : "");
  const same = alerts.find((q) => q.id === id);
  if (same) {
    // the same kind already up or waiting: it says the newest words and starts its time again
    Object.assign(same, measure(text), { live: opts.live || null, wait: 0 });
    same.t = Math.max(same.t, opts.ttl ?? a.ttl ?? ALERT_TTL);
    return true;
  }
  const t = opts.ttl ?? a.ttl ?? ALERT_TTL;
  alerts.push({ id, a, ...measure(text), t, wait: 0, seq: ++seq, on: false, age: 0, live: opts.live || null });
  return true;
}
const measure = (text) => ({ text, tw: textWidth(text), twb: textWidth(text, "big") });

/** Takes alerts off the screen at once (their thing has started, with its own big banner). */
export function dismiss(...ids) {
  for (const q of alerts) if (ids.includes(q.id)) q.t = Math.min(q.t, q.on ? OUT_T : 0);
}

/** No more `id` this run (the player has shown they know it: a red run, say). */
export function enough(id) {
  shown.set(id, Infinity);
  dismiss(id);
}

export const alertsShowing = () => alerts.filter((q) => q.on).map((q) => q.id);

/** Every step of the game (game/update.js). */
export function updateAlerts(dt) {
  if (game.screen !== "play" || tutorial.step >= 0 || !settings.alerts) {
    alerts.length = 0;
    if (game.screen !== "play" && game.screen !== "dying") {
      // a new run announces everything again
      said.clear();
      shown.clear();
    }
    return;
  }
  gapT = Math.max(0, gapT - dt);
  if (!alerts.length) return;
  for (const q of alerts) {
    // a sign whose hint card has just come up (the card says it all) goes; so does a waiting one whose thing is over
    if (hint.id && q.a.hint === hint.id) q.t = 0;
    if (!q.on && q.live && !q.live()) q.t = 0;
  }
  let up = alerts.find((q) => q.on && q.t > 0);
  const best = alerts.filter((q) => !q.on && q.t > 0).sort((x, y) => y.a.pri - x.a.pri || x.seq - y.seq)[0];
  // the best waiting one makes a lesser sign bow out: at once for a danger, else once it has been read
  if (up && best && best.a.pri > up.a.pri && (up.age >= MIN_SEEN || (best.a.danger && !up.a.danger)))
    up.t = Math.min(up.t, OUT_T);
  if (!up && best && !gapT) {
    up = best;
    up.on = true;
    // (one that has waited shows for less: its thing is that much nearer)
    up.t = Math.max(MIN_T, up.t - up.wait / 2);
    shown.set(up.id, (shown.get(up.id) || 0) + 1);
    // (told to the rest of the game the moment it is first seen, for a sound to go with it)
    emitGameEvent("alert", { id: up.id, pri: up.a.pri, danger: !!up.a.danger });
  }
  for (const q of alerts) {
    if (q.on) {
      q.t -= dt;
      q.age += dt;
      if (q.t <= 0) gapT = GAP;
    } else if ((q.wait += dt) > patience(q)) q.t = 0; // stale
  }
  for (let i = alerts.length - 1; i >= 0; i--) if (alerts[i].t <= 0) alerts.splice(i, 1);
}

// the free stretch of the plaque's row: right of the pause button (an HTML control at least 44 CSS pixels wide,
// ui: shell.html #pausebtn, so on a narrow phone it covers more of the frame's 240 columns) and left of the fare
// panel while a passenger rides (passengers/draw.js, the frame's last 58 columns)
let span = { no: -1, x0: 34 };
function rowSpan() {
  if (span.no !== view.sizeNo) {
    const u = cv.clientWidth / W;
    span = { no: view.sizeNo, x0: u > 0 ? Math.ceil(2 + Math.max(24, 44 / u)) + 2 : 34 };
  }
  return [span.x0, taxi.pax.st === "ride" ? W - 60 : W - 2];
}

/** Whether a sign covers the street plaque now (render/hud.js leaves the plaque out; it shows while one folds). */
export const alertOnPlaque = () => !hint.id && alerts.some((q) => q.on && q.t >= OUT_T);

/** Draws the sign up, in the street plaque's place (render/hud.js). */
export function drawAlerts(p) {
  if (hint.id) return;
  const q = alerts.find((s) => s.on && s.t > 0);
  if (q) drawPill(p, q);
}

// Opaque, like the rest of the pixel art (a see-through sign only muddles the scenery behind it): in the big font
// when it fits the free stretch of the row, else the small one. It drops into place in a few frames, a danger's
// tile flashes white as it arrives, and in its last moments it folds up to its icon over the plaque coming back.
// With reduced motion it simply appears and goes.
function drawPill(p, q) {
  const [x0, x1] = rowSpan(),
    big = q.twb + 17 <= x1 - x0,
    full = big ? q.twb + 17 : q.tw + 15,
    h = big ? 13 : 11,
    tile = big ? 11 : 9,
    calm = settings.reduceMotion,
    folding = q.t < OUT_T,
    w = folding ? tile + 2 : full,
    x = clamp(Math.round(W / 2 - full / 2), x0, Math.max(x0, x1 - full)),
    k = calm ? 1 : Math.min(1, q.age / IN_T);
  if (calm && folding) return;
  const y = (big ? ROW_Y - 1 : ROW_Y) - Math.round(3 * (1 - k)); // (a short drop into place)
  fill(x, y, w, h, COL.ink);
  fill(x + 1, y + 1, w - 2, h - 2, BODY);
  const col = tileCols[q.id];
  fill(x + 1, y + 1, tile, tile, !calm && q.a.danger && q.age < 0.12 ? COL.white : col);
  const rows = ICONS[q.a.icon],
    ix = x + 1 + (tile - 7) / 2,
    iy = y + 1 + (tile - 7) / 2;
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 7; c++) {
      const ch = rows[r][c];
      if (ch !== ".") fill(ix + c, iy + r, 1, 1, iconCols[ch]);
    }
  if (folding) return;
  fill(x + tile + 1, y + 1, w - tile - 2, 1, BODY_L);
  p.text(q.text, x + tile + 3, y + 3, q.a.danger ? col : COL.cream, big ? { font: "big", scale: 1 } : {});
}

/** Debug and tests: everything forgotten. */
export function resetAlerts() {
  alerts.length = 0;
  said.clear();
  shown.clear();
  gapT = 0;
}
