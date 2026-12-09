// Two things the phone does around a run: the Android back button / gesture and the Screen Wake Lock.
//
// Back: in an installed app, "back" with no history leaves the app, which is a poor reward for a swipe from the
// screen edge while steering. So while something is open (a run, the pause screen, the game-over panel, a sheet
// such as the shop) there is one extra history entry. Back then pops it and is answered in the game's own way:
// on the road it pauses; on a sheet it closes it (the same as its Back button); on the game-over panel it goes to
// the home screen; on the pause screen it does nothing (the run stays paused). The entry is put back while
// something is still open, and taken away again once everything is closed, so on the home screen with nothing open
// "back" behaves as usual (leaves the app).
//
// Wake lock: the screen stays on during the 3-2-1 and the run (guide cards included) and is let go on pause, game
// over and when the app goes to the background; it is asked for again when the run goes on. Where the browser has
// no Screen Wake Lock the game simply does without.
import { $ } from "../core/dom.js";
import { game } from "../game/state.js";
import { setPause } from "../game/loop.js";

// sheets and their Back buttons, in the order they are looked for
const SHEETS = [
  ["dbg", "#dbg-close"],
  ["share", ".big"],
  ["recs", ".big"],
  ["cust", ".big"],
  ["prog", "#p-back"],
  ["shop", "#s-back"],
  ["opts", "#opt-back"],
];
const onRoad = () => game.screen === "play" || game.screen === "count" || game.screen === "dying";
const openSheet = () => SHEETS.find(([id]) => !$(id).hidden);
const isOpen = () => onRoad() || game.paused || !$("pause").hidden || !$("over").hidden || !!openSheet();

let depth = 0, // history entries added by the game (0 or 1)
  removing = false; // a history.back() of ours is under way
function syncHistory() {
  if (removing) return;
  const need = isOpen();
  if (need && depth === 0) {
    history.pushState({ pfr: 1 }, "");
    depth = 1;
  } else if (!need && depth === 1) {
    removing = true;
    history.back();
  }
}
function onBack() {
  if (removing) {
    removing = false;
    depth = 0;
    return;
  }
  depth = 0; // the entry has been used up
  const sheet = openSheet();
  if (sheet) $(sheet[0]).querySelector(sheet[1]).click();
  else if (game.paused || !$("pause").hidden) {
    // already paused: stay there
  } else if (game.screen === "play" || game.screen === "count") setPause(true);
  else if (!$("over").hidden && game.screen === "over") $("menubtn").click();
  syncHistory();
}

let lock = null,
  asking = false;
const canLock =
  typeof navigator !== "undefined" && navigator.wakeLock && typeof navigator.wakeLock.request === "function";
const wantLock = () =>
  (game.screen === "play" || game.screen === "count" || game.screen === "dying") && !game.paused && !document.hidden;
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
  setInterval(() => {
    syncHistory();
    syncLock();
  }, 150);
  document.addEventListener("visibilitychange", syncLock);
}
