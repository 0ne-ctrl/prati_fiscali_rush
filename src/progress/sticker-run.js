// The sticker packets on the road (the album is progress/stickers.js). A packet turns up rarely, about once a
// kilometre; driving over it opens it: a new sticker for the album (a banner with its name) or a duplicate, which
// turns into coins on the spot. What this run found is listed on the game-over
// screen. (The packet is drawn in sticker-art.js.)
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { music } from "../audio/music.js";
import { audio, tone } from "../audio/synth.js";
import { W } from "../core/screen.js";
import { random, rnd, randomLane } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { buzz } from "../device/device.js";
import { Y } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, game, player, run, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { addSticker, album, drawSticker, stickerRarity, storeAlbum } from "./stickers.js";
import { unlocked } from "./unlocks.js";
import { placeItem } from "../entities/pickups.js";

const packets = { at: 0, found: [], dups: 0, dupCoins: 0 };
/** What this run found: new stickers (ids), and duplicates with the coins they paid. */
export const stickersThisRun = () => packets;

export function resetStickerRun() {
  packets.at = rnd(350, 750);
  packets.found.length = 0;
  packets.dups = 0;
  packets.dupCoins = 0;
}

/** Every step of a run: lays a packet on the road now and then. */
export function spawnStickerPacket(playing) {
  if (!playing || tutorial.step >= 0 || run.meters < packets.at || !unlocked("stickers")) return;
  packets.at = run.meters + rnd(850, 1450);
  placeItem("sticker", { ph: rnd(0, 6), lane: randomLane() });
}

// a little shimmer of notes as the packet opens
function openSound(dup) {
  if (!audio.ctx) return;
  const notes = dup ? [784, 659] : [659, 880, 1175, 1568];
  notes.forEach((f, i) => tone(f, f, 0.09, "triangle", 0.05, i * 0.07));
  if (!dup) music.cue("sticker"); // (and the music answers, in time)
}

/** Driving over a packet: the sticker inside goes in the album, or pays out as a duplicate. */
export function collectSticker(it) {
  const id = drawSticker(album, random),
    { dup, coins } = addSticker(album, id);
  storeAlbum();
  const name = tr("fg_" + id).toUpperCase();
  if (dup) {
    run.coins += coins;
    packets.dups++;
    packets.dupCoins += coins;
    world.popups.push({ x: player.x, y: Y.carTop - 34, s: tr("fg_dup") + " +" + coins, t: 1.4, c: COL.gold });
  } else {
    packets.found.push(id);
    world.popups.push(
      { x: W / 2, y: 74, s: tr("fg_new"), t: 2, c: hex(RARITY_COL[stickerRarity(id).id]), big: 1 },
      { x: W / 2, y: 96, s: name, t: 2, c: COL.cream },
    );
  }
  addFx(BURST, { x: Math.round(it.x - game.scroll), y: Y.carTop, palette: PAL.gold, seed: 50 });
  openSound(dup);
  buzz("pick");
  progress.ev("sticker");
}
const RARITY_COL = { common: "#8ac8ff", uncommon: "#8ae09a", rare: "#d8a0ff", legend: "#ffd860" };
