// "Figurine di Roma": the Rome stickers album. Now and then a sticker packet lies on the road; driving over it
// sticks a new sticker in the album, or, if it is one already there, a duplicate that turns into coins. Some are
// rarer than others. This module is the album itself (what there is, what has been found, the draw), with no DOM
// and no game rules, so the tests can load it. The packets on the road are in sticker-run.js, the pictures in
// sticker-art.js and the album screen in ui/album.js. Saved under KEYS.album; an old save simply has none yet.
import { KEYS, readJson, writeJson } from "../core/storage.js";

/** Rarities: how likely each is in a packet (relative weight), and what a duplicate pays. */
export const RARITY = [
  { id: "common", w: 10, dup: 5 },
  { id: "uncommon", w: 6, dup: 10 },
  { id: "rare", w: 3, dup: 20 },
  { id: "legend", w: 1.5, dup: 40 },
];

/** Every sticker, in album order, with its rarity (index into RARITY). Names: "fg_<id>" in i18n/strings.js. */
export const STICKERS = [
  { id: "colosseo", r: 0 },
  { id: "vittoriano", r: 0 },
  { id: "sinagoga", r: 0 },
  { id: "centurione", r: 0 },
  { id: "nonna", r: 0 },
  { id: "nasone", r: 0 },
  { id: "sanpietro", r: 1 },
  { id: "trevi", r: 1 },
  { id: "bocca", r: 1 },
  { id: "vigile", r: 1 },
  { id: "maritozzo", r: 1 },
  { id: "motorino", r: 1 },
  { id: "pantera", r: 2 },
  { id: "lupa", r: 2 },
  { id: "pasquino", r: 2 },
  { id: "spqr", r: 3 },
];
const BY_ID = Object.fromEntries(STICKERS.map((s) => [s.id, s]));
export const stickerRarity = (id) => RARITY[BY_ID[id].r];

// a packet tries for a sticker still missing this often (on top of the plain draw), so the album can be finished
const PITY = 0.35;

/**
 * The stored album made usable: { have: { id: copies found }, packs: packets opened, fresh: ids found but not yet
 * looked at in the album }. Unknown ids and impossible counts are dropped; nothing stored is an empty album.
 */
export function normaliseAlbum(raw) {
  const album = { have: {}, packs: 0, fresh: [] };
  if (!raw || typeof raw !== "object") return album;
  if (raw.have && typeof raw.have === "object")
    for (const s of STICKERS) {
      const n = Math.floor(Number(raw.have[s.id]));
      if (Number.isFinite(n) && n > 0) album.have[s.id] = n;
    }
  const packs = Math.floor(Number(raw.packs));
  album.packs = Number.isFinite(packs) && packs > 0 ? packs : 0;
  if (Array.isArray(raw.fresh)) album.fresh = [...new Set(raw.fresh.filter((id) => album.have[id]))];
  return album;
}

/** How many different stickers the album holds. */
export const stickerCount = (album) => STICKERS.filter((s) => album.have[s.id]).length;

/** The sticker in a new packet: by rarity, with a fair chance of one still missing. `rand` returns 0-1. */
export function drawSticker(album, rand) {
  const missing = STICKERS.filter((s) => !album.have[s.id]);
  const pool = missing.length && rand() < PITY ? missing : STICKERS;
  let total = 0;
  for (const s of pool) total += RARITY[s.r].w;
  let x = rand() * total;
  for (const s of pool) {
    x -= RARITY[s.r].w;
    if (x < 0) return s.id;
  }
  return pool[pool.length - 1].id;
}

/** Sticks `id` in the album. Returns { dup, coins }: a duplicate pays its rarity's coins instead. */
export function addSticker(album, id) {
  const dup = !!album.have[id];
  album.have[id] = (album.have[id] || 0) + 1;
  album.packs++;
  if (!dup && !album.fresh.includes(id)) album.fresh.push(id);
  return { dup, coins: dup ? stickerRarity(id).dup : 0 };
}

/** The player's album (loaded once). */
export const album = normaliseAlbum(readJson(KEYS.album));
export const storeAlbum = () => writeJson(KEYS.album, album);
