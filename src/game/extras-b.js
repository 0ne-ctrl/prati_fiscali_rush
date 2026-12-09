// Feature group B: the extras around the run, wired in through this one module so the rest of the game needs only a hook or two:
// the thieving gull (encounters/gull-thief.js), the dares (game/dares.js), the Rome stickers (progress/sticker-run.js)
// and the festivals (world/festivals.js, drawn by render/festivals.js). The two extra road events, roadworks and
// the car-free Sunday, run inside the road-events system (encounters/city-events.js).
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { W } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { closeDebugMenu, debugEnsureRun, renderDebugMenu } from "../debug/debug-menu.js";
import { debugGullThief, drawGullThief, resetGullThief, updateGullThief } from "../encounters/gull-thief.js";
import { startEvent } from "../encounters/road-events.js";
import { format, tr } from "../i18n/index.js";
import { stickerCount, STICKERS, album, storeAlbum } from "../progress/stickers.js";
import { resetStickerRun, spawnStickerPacket, stickersThisRun } from "../progress/sticker-run.js";
import { drawFestivalAir, drawFestivalBack, drawFestivalStreet } from "../render/festivals.js";
import { initAlbum, showAlbumButton } from "../ui/album.js";
import { applyLang } from "../ui/screens.js";
import { cityNewsBanner } from "../ui/city-news.js";
import { FESTIVAL_IDS, romeAge } from "../world/festival-dates.js";
import { activeFestival, forceFestival, forcedFestival } from "../world/festivals.js";
import { rebuildScenery } from "../world/scenery.js";
import { armDares, dareCoinTerms, darePercent, daresArmed, drawDareOverlay } from "./dares.js";
import { setPause } from "./loop.js";
import { progress } from "./progress-setup.js";
import { game, player, run, tutorial, world } from "./state.js";

export function initExtrasB() {
  initAlbum();
}
/** The labels of the extras' buttons, in the current language (called from applyLang). The dares are picked on the
 *  home screen's "Before you start" sheet (ui/prep-sheet.js), whose button screens.js labels. */
export function extrasLangB() {
  showAlbumButton();
}

// the run's own counters: banners shown at the start, metres not yet passed on to the missions
const extra = { banner: false, lastM: 0, dareM: 0, festM: 0 };

/** A new run (flow.js resetRun). */
export function resetExtrasB() {
  armDares();
  resetGullThief();
  resetStickerRun();
  extra.banner = false;
  extra.lastM = 0;
  extra.dareM = 0;
  extra.festM = 0;
}

/** Back to the home screen (game/flow.js goToTitle): a gull still about from the last run goes. */
export const clearExtrasB = resetGullThief;

/** Every step of the game (update.js). */
export function updateExtrasB(dt, playing) {
  updateGullThief(dt, playing);
  spawnStickerPacket(playing);
  if (!playing || tutorial.step >= 0) return;
  if (!extra.banner) {
    extra.banner = true;
    startBanners();
  }
  // metres driven with dares on, and during a festival, for the missions and trophies (in steps of 10 m)
  const dm = Math.max(0, run.meters - extra.lastM);
  extra.lastM = run.meters;
  if (daresArmed().length) extra.dareM += dm;
  if (activeFestival()) extra.festM += dm;
  if (extra.dareM >= 10) {
    progress.ev("dareM", Math.floor(extra.dareM));
    extra.dareM -= Math.floor(extra.dareM);
  }
  if (extra.festM >= 10) {
    progress.ev("fm_" + activeFestival(), Math.floor(extra.festM));
    extra.festM -= Math.floor(extra.festM);
  }
}
// as the run gets going: what is new in town (ui/city-news.js), the dares it is played with, and Rome's birthday
function startBanners() {
  cityNewsBanner();
  const n = darePercent(daresArmed());
  // (queued: shown one after the other, with the bet's lines, progress/bet.js, rather than on top of each other)
  if (n)
    world.popups.push({ x: W / 2, y: 122, s: format("dr_banner", { n }), t: 2.2, c: hex("#ffb0c0"), queue: "dares" });
  if (activeFestival() === "nataleRoma")
    world.popups.push({
      x: W / 2,
      y: 122,
      s: format("fs_birthday", { n: romeAge(new Date().getFullYear()) }),
      t: 2.4,
      c: COL.gold,
      queue: "fest",
    });
}

/** The extra terms for the end-of-run coin multiplier (economy.js coinsEarned bonuses). */
export const extrasCoinTermsB = () => dareCoinTerms();

/** The game-over screen's line about the extras: the dares' bonus and the stickers found. */
export function showExtrasOverB() {
  const el = $("o-extra");
  if (!el) return;
  const parts = [],
    n = darePercent(daresArmed()),
    st = stickersThisRun();
  if (n) parts.push(format("dr_over", { n }));
  if (st.found.length) parts.push(format("fg_over", { n: st.found.length }));
  if (st.dups) parts.push(format("fg_overDup", { n: st.dups, c: st.dupCoins }));
  el.textContent = parts.join(" · ");
  el.hidden = !parts.length;
  showAlbumButton(); // the count on the Progress screen's Album button
}

// ---- drawing hooks (render/frame.js) ----
export const drawSkyB = drawFestivalBack;
export const drawStreetB = drawFestivalStreet;
export const drawFlyingB = drawGullThief;
export function drawAirB() {
  drawFestivalAir();
  drawDareOverlay();
}

// ---- debug menu ----
function debugRun(fn) {
  initAudio();
  closeDebugMenu();
  if (game.paused) setPause(false);
  debugEnsureRun();
  fn();
}
export function extrasDebugGridB(grid) {
  const forced = forcedFestival();
  grid(
    tr("dgFest"),
    [[tr("dgFestAuto"), null], [tr("dgFestNone"), "none"], ...FESTIVAL_IDS.map((id) => [tr("dgFest_" + id), id])].map(
      ([label, id]) => [
        label,
        () => {
          forceFestival(id);
          rebuildScenery();
          applyLang();
          sfx.click();
          renderDebugMenu();
        },
        forced === id,
      ],
    ),
    tr("dgFestHint"),
    3,
  );
  grid(
    tr("dgExtras") + " · " + stickerCount(album) + "/" + STICKERS.length,
    [
      [tr("db_gull"), () => debugRun(debugGullThief)],
      [tr("db_works"), () => debugRun(() => startEvent("works"))],
      [tr("db_carfree"), () => debugRun(() => startEvent("carfree"))],
      [
        tr("db_sticker"),
        () => debugRun(() => world.items.push({ x: game.scroll + W + 20, k: "sticker", ph: 0, lane: player.lane })),
      ],
      [
        tr("db_albumFill"),
        () => {
          for (const s of STICKERS) album.have[s.id] = Math.max(1, album.have[s.id] || 0);
          storeAlbum();
          showAlbumButton();
          sfx.buy();
          renderDebugMenu();
        },
      ],
      [
        tr("db_albumReset"),
        () => {
          album.have = {};
          album.packs = 0;
          album.fresh.length = 0;
          storeAlbum();
          showAlbumButton();
          sfx.click();
          renderDebugMenu();
        },
      ],
    ],
    tr("dgExtrasHint"),
    2,
  );
}
