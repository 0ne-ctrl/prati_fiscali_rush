// Two things the phone does around a run: the Android back button / gesture and the Screen Wake Lock.
//
// Back: in an installed app, "back" with no history leaves the app, which is a poor reward for a swipe from the
// screen edge while steering. So while something is open (a run, the pause screen, the game-over panel, a sheet
// such as the shop) there is one extra history entry. Back then pops it and is answered in the game's own way:
// on the road it pauses; on a sheet it closes it (the same as its Back button); on the game-over panel it goes to
// the home screen; on the pause screen the first Back only says "press back again for the menu" and a second one
// within BACK_AGAIN_MS leaves the run, as the Menu button does. It never resumes (a stray swipe from the screen
// edge, thumb still on the steering, must not drop the player back into traffic). The entry is put back while
// something is still open, and taken away again once everything is closed, so on the home screen with nothing open
// "back" behaves as usual (leaves the app).
//
// Wake lock: the screen stays on during the 3-2-1 and the run (guide cards included) and is let go on pause, game
// over and when the app goes to the background; it is asked for again when the run goes on. Where the browser has
// no Screen Wake Lock the game simply does without.
import { $ } from "../core/dom.js";
import { game, driving } from "../game/state.js";
import { setPause } from "../game/loop.js";
import { dialogueLive } from "../story/dialogue.js";

// sheets and how Back closes them (their Back button, or a function), in the order they are looked for. The album
// comes before Progress (it hides Progress and goes back to it). "Before you start" (ui/prep-sheet.js) only closes:
// what was picked on it, a bet included, stays. The shop it opened ("Buy more vehicles") hides it while it is open, and
// the shop's Back (the phone's too) shows it again, so one more Back closes the sheet.
const SHEETS = [
  ["dbg", "#dbg-close"],
  ["share", ".big"],
  ["recs", ".big"],
  ["cust", ".big"],
  ["album", "#al-back"],
  ["prog", "#p-back"],
  ["shop", "#s-back"],
  ["opts", "#opt-back"],
  ["prep", "#pr-back"],
  ["story", "#st-back"],
  ["stend", "#st-menu"],
  // a story scene's dialogue: Back skips it (not the lines said while driving, which are no sheet: Back pauses)
  ["talk", "#tk-skip", () => !dialogueLive()],
];
const onRoad = () => driving() || game.screen === "dying";
const openSheet = () => SHEETS.find(([id, , when]) => $(id) && !$(id).hidden && (!when || when()));
// (a story scene counts too: Back there skips its dialogue, or does nothing while the car stops; it never leaves)
const isOpen = () =>
  onRoad() || game.screen === "scene" || game.paused || !$("pause").hidden || !$("over").hidden || !!openSheet();

// The entry is pushed as soon as something opens (on the next tick after a tap, or within 150 ms), but taken away
// only once nothing has been open for a moment (CLOSED_TICKS checks): a back pressed right after closing a sheet
// then lands on the entry (and does nothing) rather than leaving the app.
const CLOSED_TICKS = 3;
const BACK_AGAIN_MS = 2000;
let backAt = 0, // when Back was last pressed on the pause screen
  backTimer = 0;
// the pause screen's small notice (#p-toast), up for BACK_AGAIN_MS
function backOnPause() {
  const now = performance.now();
  clearTimeout(backTimer);
  if (backAt && now - backAt < BACK_AGAIN_MS) {
    backAt = 0;
    $("p-toast").hidden = true;
    $("quitbtn").click();
    return;
  }
  backAt = now;
  $("p-toast").hidden = false;
  backTimer = setTimeout(() => {
    backAt = 0;
    $("p-toast").hidden = true;
  }, BACK_AGAIN_MS);
}
let depth = 0, // history entries added by the game (0 or 1)
  removing = false, // a history.back() of ours is under way
  removingAt = 0,
  closedFor = 0; // checks in a row with nothing open
function syncHistory(tick = false) {
  // (a history.back() of ours whose popstate never came, as when the browser dropped it: given up after a second)
  if (removing && performance.now() - removingAt > 1000) removing = false;
  if (removing) return;
  const need = isOpen();
  closedFor = need ? 0 : closedFor + (tick ? 1 : 0);
  if (need && depth === 0) {
    history.pushState({ pfr: 1 }, "");
    depth = 1;
  } else if (!need && depth === 1 && closedFor >= CLOSED_TICKS) {
    removing = true;
    removingAt = performance.now();
    history.back();
  }
}
function onBack() {
  if (removing) {
    removing = false;
    depth = 0;
    // (something opened while our entry was being taken away: put it back at once)
    syncHistory();
    return;
  }
  depth = 0; // the entry has been used up
  closedFor = 0;
  const sheet = openSheet();
  if (sheet) {
    if (typeof sheet[1] === "function") sheet[1]();
    else $(sheet[0]).querySelector(sheet[1]).click();
  } else if (game.paused || !$("pause").hidden) {
    backOnPause(); // (paused: never resumes)
  } else if (driving()) setPause(true);
  else if (!$("over").hidden && game.screen === "over") $("menubtn").click();
  syncHistory();
}

let lock = null,
  asking = false;
const canLock =
  typeof navigator !== "undefined" && navigator.wakeLock && typeof navigator.wakeLock.request === "function";
const wantLock = () => onRoad() && !game.paused && !document.hidden;
function syncLock() {
  if (!canLock) return;
  if (!wantLock()) {
    if (lock) {
      lock.release().catch(() => {});
      lock = null;
    }
    return;
  }
  if (lock || asking) return;
  asking = true;
  navigator.wakeLock
    .request("screen")
    .then((l) => {
      lock = l;
      l.addEventListener("release", () => {
        if (lock === l) lock = null;
      });
      if (!wantLock()) syncLock(); // (the run paused while the answer was on its way)
    })
    .catch(() => {})
    .finally(() => {
      asking = false;
    });
}

export function initSession() {
  addEventListener("popstate", onBack);
  // a tap may have opened something (a sheet, a run): the entry goes in straight after it, not up to 150 ms later
  document.addEventListener("click", () => setTimeout(syncHistory, 0), true);
  setInterval(() => {
    if (backAt && $("pause").hidden) {
      backAt = 0; // (resumed: the next pause starts afresh)
      clearTimeout(backTimer);
      $("p-toast").hidden = true;
    }
    syncHistory(true);
    syncLock();
  }, 150);
  document.addEventListener("visibilitychange", syncLock);
}
