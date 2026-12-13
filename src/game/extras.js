// The extras: the later features that hang on a run without being part of its core, wired in from this one module
// so the core (flow.js, update.js, near-miss.js, the horn) needs a line each and no more:
//   Coatto mode (powerups/coatto.js), Er Vigile (encounters/vigile.js), the nasone (world/nasone.js), the quirky
//   passengers (passengers/quirks.js), the cousin's bet (progress/bet.js), the thieving gull
//   (encounters/gull-thief.js), the dares (game/dares.js), the Rome stickers (progress/sticker-run.js) and the
//   festivals (world/festivals.js).
// Where they are called from:
//   flow.js       resetExtras() for a new run, clearExtras() back on the home screen, showExtrasOver() at game over
//   update.js     updateExtrasBeforeBirds() and updateExtrasAfterPickups(): two steps, because the order matters
//   near-miss.js  extrasCloseCall() on every close call
//   horn.js       extrasHonk() when the horn sounds
// Their pictures are drawn by render/frame.js straight from the modules above. (The two extra road events,
// roadworks and the car-free Sunday, run inside the road-events system: encounters/city-events.js.)
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { $ } from "../core/dom.js";
import { W } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { debugInRun, renderDebugMenu } from "../debug/debug-menu.js";
import { debugGullThief, resetGullThief, updateGullThief } from "../encounters/gull-thief.js";
import { startEvent } from "../encounters/road-events.js";
import { resetVigile, updateVigile, vigile, vigileHeardHorn } from "../encounters/vigile.js";
import { placeItem } from "../entities/pickups.js";
import { format, tr } from "../i18n/index.js";
import { PASSENGER_TYPES, paxEvent } from "../passengers/passengers.js";
import { coattoCloseCall, resetCoatto, updateCoatto } from "../powerups/coatto.js";
import { updateBet } from "../progress/bet.js";
import { resetStickerRun, spawnStickerPacket, stickersThisRun } from "../progress/sticker-run.js";
import { stickerCount, STICKERS, album, storeAlbum } from "../progress/stickers.js";
import { unlocked } from "../progress/unlocks.js";
import { showAlbumButton } from "../ui/album.js";
import { cityNewsBanner } from "../ui/city-news.js";
import { applyLang } from "../ui/screens.js";
import { FESTIVAL_IDS, romeAge } from "../world/festival-dates.js";
import { activeFestival, forceFestival, forcedFestival } from "../world/festivals.js";
import { nasone, resetNasone, updateNasone } from "../world/nasone.js";
import { rebuildScenery } from "../world/scenery.js";
import { armDares, darePercent, daresArmed } from "./dares.js";
import { Y } from "./layout.js";
import { progress } from "./progress-setup.js";
import { game, nearMiss, player, run, story, taxi, turbo, tutorial, world } from "./state.js";

// the run's own counters: banners shown at the start, metres not yet passed on to the missions
const extra = { banner: false, lastM: 0, dareM: 0, festM: 0 };

/** A new run (flow.js resetRun). */
export function resetExtras() {
  resetCoatto();
  resetVigile();
  resetNasone();
  armDares();
  resetGullThief();
  resetStickerRun();
  extra.banner = false;
  extra.lastM = 0;
  extra.dareM = 0;
  extra.festM = 0;
}

/** Back to the home screen (flow.js goToTitle): the warden, the fountain and the gull of the last run go. */
export function clearExtras() {
  resetVigile();
  resetNasone();
  resetGullThief();
}

/** A step of the game, before the horn and the birds: the gull, the sticker packets, and the metres driven with
 *  dares on or during a festival. */
export function updateExtrasBeforeBirds(dt, playing) {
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

/** A step of the game, after the pickups: Coatto mode, Er Vigile, the nasone and the cousin's bet. */
export function updateExtrasAfterPickups(dt, playing) {
  updateCoatto(dt, playing);
  updateVigile(dt, playing);
  updateNasone(dt, playing);
  if (!story.chapter) updateBet(playing); // (the bet waits for a run of the usual kind)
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

const LIKE_COL = hex("#ff9ad8");

/** The quirks of the passenger on board, if one is riding (passengers/passengers.js PASSENGER_TYPES). */
const ridingPassenger = () => taxi.pax.st === "ride" && PASSENGER_TYPES[taxi.pax.type];

/** A close call (game/near-miss.js): Coatto mode on every fifth in a row, a like for the influencer. */
export function extrasCloseCall() {
  if (unlocked("coatto")) coattoCloseCall(nearMiss.combo); // (once on the city's ladder, progress/unlocks.js)
  const T = ridingPassenger();
  if (T && T.like) {
    taxi.pax.likes = (taxi.pax.likes || 0) + 1;
    world.popups.push({
      x: clamp(player.x - 10, 30, W - 30),
      y: Y.carTop - 54,
      s: tr("px_like") + " +" + T.like,
      t: 1,
      c: LIKE_COL,
    });
  }
}

/** The horn has sounded (powerups/horn.js): Er Vigile hears it, and the pilgrim does not like it. */
export function extrasHonk() {
  vigileHeardHorn();
  const T = ridingPassenger();
  if (T && T.horn) {
    taxi.pax.honked = 1;
    paxEvent("horn");
  }
}

/** The game-over screen's line about the extras: the dares' bonus and the stickers found. */
export function showExtrasOver() {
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

// ---- debug menu (debug/debug-menu.js) ----

/** The debug menu's buttons for the extras. */
export function extrasDebugGrid(grid) {
  streetExtrasGrid(grid);
  festivalAndStickerGrid(grid);
}
// Coatto mode, Er Vigile and the nasone
function streetExtrasGrid(grid) {
  grid(
    tr("dgExtrasA"),
    [
      [
        tr("db_coatto"),
        () =>
          debugInRun(() => {
            nearMiss.combo = 4;
            nearMiss.t = 3;
            coattoCloseCall(5);
          }),
      ],
      [
        tr("db_vigile"),
        () =>
          debugInRun(() => {
            vigile.cur = { x: W - 20, done: false, pose: "idle", poseT: 0, shown: false };
          }),
      ],
      [
        tr("db_vigileTurbo"),
        () =>
          debugInRun(() => {
            vigile.cur = { x: W + 10, done: false, pose: "idle", poseT: 0, shown: false };
            turbo.t = Math.max(turbo.t, 3);
          }),
      ],
      [
        tr("db_nasone"),
        () =>
          debugInRun(() => {
            nasone.cur = { wx: game.scroll + W + 16, used: false };
            if (!player.splats.length && run.lives > 1) {
              run.lives--;
              player.splats.push({ dx: -4, dy: -14, big: false });
            }
          }),
      ],
    ],
    tr("dgExtrasAHint"),
    2,
  );
}
// the festivals, then the gull, the two extra road events and the stickers
function festivalAndStickerGrid(grid) {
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
      [tr("db_gull"), () => debugInRun(debugGullThief)],
      [tr("db_works"), () => debugInRun(() => startEvent("works"))],
      [tr("db_carfree"), () => debugInRun(() => startEvent("carfree"))],
      [tr("db_sticker"), () => debugInRun(() => placeItem("sticker", { lane: player.lane }))],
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
