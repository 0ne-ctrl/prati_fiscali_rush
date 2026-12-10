// The menus around the game (they are HTML over the canvas, see shell.html): the home screen, the
// options sheet and the buttons of the game-over and pause screens; and applyLang(), which writes every label in
// the current language.
import { KEYS, writeText } from "../core/storage.js";
import { deviceLang } from "../device/device.js";
import { music } from "../audio/music.js";
import { syncMenuMusic } from "../audio/menu-music.js";
import { sfx } from "../audio/sfx.js";
import { initAudio, musicOn } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { save, storeSave } from "../data/save.js";
import { setAlertsOn, settings, setReduceMotion } from "../data/settings.js";
import { renderDebugMenu } from "../debug/debug-menu.js";
import { goToTitle, overJustOpened, quitToMenu, startRun } from "../game/flow.js";
import { setPause } from "../game/loop.js";
import { progress } from "../game/progress-setup.js";
import { game, run, tutorial, zone } from "../game/state.js";
import { forgetHints, hintCount, hintsOn, setHintsOn } from "../game/hints.js";
import { showTutorialStep, startTutorial } from "../game/tutorial.js";
import { tr } from "../i18n/index.js";
import { closeShop, openShop, renderShop } from "./shop.js";
import { showPrepButton } from "./prep-sheet.js";
import { extrasLangB } from "../game/extras-b.js";
import { showFestivalSwitch, toggleFestivalSwitch } from "./festival-switch.js";
import { rebuildScenery } from "../world/scenery.js";
import { startZone, zoneIndexAt, zoneStart } from "../world/zones.js";

export function applyLang() {
  document.documentElement.lang = settings.lang;
  for (const el of document.querySelectorAll("[data-t]")) el.innerHTML = tr(el.dataset.t);
  for (const el of document.querySelectorAll("[data-ta]")) el.setAttribute("aria-label", tr(el.dataset.ta));
  for (const el of document.querySelectorAll("[data-l]")) el.classList.toggle("on", el.dataset.l === settings.lang);
  // (the Tutorial button shares the .mute look but is not an audio button)
  for (const m of document.querySelectorAll(".mute:not(.tutb)")) m.textContent = tr("a" + settings.audioMode);
  showTutorialStep({ quiet: true });
  showHintOptions();
  showMotion();
  $("t-best").textContent = game.best ? tr("best") + game.best : "";
  showXmas();
  $("t-card").hidden = tutorial.seen; // the rules card only until the first tutorial; afterwards the home screen stays compact
  if (game.screen === "over") $("o-best").textContent = game.newBest ? tr("newBest") : tr("best") + game.best;
  showWallet();
  showStartZone();
  extrasLangB();
  deviceLang(settings.lang);
  showDifficulty();
  if (!$("shop").hidden) renderShop();
  if (!$("dbg").hidden) renderDebugMenu();
  progress.lang();
}
// the Christmas switch on the home screen, and what it changes around the canvas (the title's colours, the
// line under it); everything in the picture reads settings.xmas as it draws (render/xmas.js)
function showXmas() {
  if (showFestivalSwitch()) return; // in a festival's season the switch is that festival's (ui/festival-switch.js)
  const b = $("xmasbtn");
  b.setAttribute("aria-checked", String(settings.xmas));
  $("cab").classList.toggle("xmas", settings.xmas);
  $("t-where").innerHTML = tr(settings.xmas ? "xWhere" : "where");
}
function toggleXmas() {
  if (toggleFestivalSwitch()) return applyLang();
  settings.xmas = !settings.xmas;
  writeText(KEYS.xmas, settings.xmas ? "1" : "0");
  initAudio();
  if (settings.xmas) sfx.jingle();
  else sfx.click();
  applyLang(); // the pandoro, the snow and the rest have their own wording
}
// the options' guide row: start the whole guide again, hints on/off, and how many of its cards have come up so far
function showHintOptions() {
  $("hintbtn").textContent = tr("hints") + (hintsOn() ? tr("hintsOn") : tr("hintsOff"));
  const [seen, all] = hintCount();
  $("guidecount").textContent = tr("guideCount") + seen + "/" + all;
  // the event alerts, the small pills that say what is coming (game/alerts.js)
  const a = $("alertbtn");
  a.textContent = tr("al_opt") + (settings.alerts ? tr("hintsOn") : tr("hintsOff"));
  a.setAttribute("aria-checked", String(settings.alerts));
}
// the options' reduce-motion switch (data/settings.js keeps the setting; the game reads settings.reduceMotion)
function showMotion() {
  const b = $("motionbtn");
  b.textContent = tr(settings.reduceMotion ? "mo1" : "mo0");
  b.setAttribute("aria-checked", String(settings.reduceMotion));
}
export function showWallet() {
  $("t-wallet").textContent = tr("wallet") + save.coins;
  $("s-coins").textContent = save.coins;
}
// the start-zone button on the title screen: shown once a zone beyond home has been reached; it cycles through them
export function showStartZone() {
  const b = $("zonebtn");
  b.hidden = !(save.zone | 0);
  b.textContent = tr("zStart") + tr("zn" + startZone());
}
function cycleStartZone() {
  save.start = (startZone() + 1) % ((save.zone | 0) + 1);
  storeSave();
  zone.offset = zoneStart(save.start);
  zone.current = zoneIndexAt(run.meters);
  rebuildScenery();
  initAudio();
  sfx.click();
  showStartZone();
}
/** The difficulty on the game-over screen and in the summary of the home screen's "Before you start" button. */
export function showDifficulty() {
  const o = $("o-diff");
  if (o) o.textContent = tr("df") + tr("df_" + settings.difficulty);
  showPrepButton(); // (ui/prep-sheet.js: the difficulty is picked on its sheet)
}
export function initButtons() {
  // pause by itself when the app goes to the background (home, app switcher, screen off, a call)
  const autoPause = () => {
    if ((game.screen === "play" || game.screen === "count") && !game.paused) setPause(true);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) autoPause();
  });
  addEventListener("pagehide", autoPause);
  // a phone turned sideways shows the "turn it upright" notice (shell.html, #rot): the run waits behind it
  addEventListener("resize", () => {
    if (getComputedStyle($("rot")).display !== "none") autoPause();
  });
  addEventListener("blur", autoPause);
  // the pause button on the game picture; pointerdown stops here so it never starts a steering drag
  $("pausebtn").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("pausebtn").addEventListener("click", () => {
    if (game.screen !== "play" && game.screen !== "count") return;
    sfx.click();
    setPause(true);
  });
  $("pause").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("quitbtn").addEventListener("click", () => {
    sfx.click();
    setPause(false);
    quitToMenu();
  });
  $("go").addEventListener("click", startRun);
  // the whole guide from the start: every hint forgotten, then the guided first drive (each lesson marks what it
  // teaches; skipped, the hints explain it all as it comes up)
  $("guidebtn").addEventListener("click", () => {
    forgetHints();
    startTutorial();
  });
  $("hintbtn").addEventListener("click", () => {
    sfx.click();
    setHintsOn(!hintsOn());
    showHintOptions();
  });
  $("alertbtn").addEventListener("click", () => {
    sfx.click();
    setAlertsOn(!settings.alerts);
    showHintOptions();
  });
  $("motionbtn").addEventListener("click", () => {
    setReduceMotion(!settings.reduceMotion);
    sfx.click();
    showMotion();
  });
  $("zonebtn").addEventListener("click", cycleStartZone);
  $("xmasbtn").addEventListener("click", toggleXmas);
  $("shopbtn").addEventListener("click", () => openShop("title"));
  // options sheet (sound, vibration, language, tutorial, install) and the way back to the menu from game over
  $("optbtn").addEventListener("click", () => {
    initAudio();
    sfx.click();
    $("title").hidden = true;
    showHintOptions();
    $("opts").hidden = false;
    $("opt-back").focus({ preventScroll: true });
  });
  $("opt-back").addEventListener("click", () => {
    sfx.click();
    $("opts").hidden = true;
    $("title").hidden = false;
  });
  $("opts").addEventListener("pointerdown", (e) => e.stopPropagation());
  // (capture phase: runs before the buttons' own handlers, and a stray tap in the first moments does nothing. Only
  // real taps: the Android back button's click on "Menu", device/session.js, goes through)
  $("over").addEventListener(
    "click",
    (e) => {
      if (e.isTrusted && overJustOpened()) e.stopPropagation();
    },
    true,
  );
  $("menubtn").addEventListener("click", () => {
    sfx.click();
    goToTitle();
  });
  $("shopbtn2").addEventListener("click", () => openShop("over"));
  $("s-back").addEventListener("click", closeShop);
  $("again").addEventListener("click", startRun);
  $("resume").addEventListener("click", () => setPause(false));
  for (const b of document.querySelectorAll(".mute:not(.tutb)"))
    b.addEventListener("click", () => {
      settings.audioMode = (settings.audioMode + 1) % 3;
      writeText(KEYS.audio, settings.audioMode);
      initAudio();
      if (musicOn() && (game.screen === "play" || game.screen === "count")) music.start();
      else {
        music.stop(0.1);
        syncMenuMusic(); // the home loop or the shop's theme, if music is on and the screen has one
      }
      sfx.click();
      applyLang();
    });
  for (const b of document.querySelectorAll(".lang"))
    b.addEventListener("click", () => {
      settings.lang = settings.lang === "it" ? "en" : "it";
      writeText(KEYS.lang, settings.lang);
      applyLang();
    });
}
