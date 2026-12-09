// Feature group B: the festivals' dates (Easter and Carnevale worked out offline), the festivals' wording, the
// Rome stickers album and its saves, and the dares' coin bonus.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DARES, dareBonus, normaliseDares } from "../src/data/dares.js";
import { coinMultiplier, coinsEarned } from "../src/game/economy.js";
import { FEST_STRINGS, FEST_TXP } from "../src/i18n/fest-strings.js";
import { STRINGS } from "../src/i18n/strings.js";
import { MISSIONS, TROPHIES } from "../src/progress/catalogue.js";
import { TXP } from "../src/progress/strings.js";
import { STICKERS, addSticker, drawSticker, normaliseAlbum, stickerCount } from "../src/progress/stickers.js";
import { FESTIVAL_IDS, carnevaleDates, easterSunday, festivalOn, romeAge } from "../src/world/festival-dates.js";
import { normaliseFestStore } from "../src/world/festivals.js";

test("Easter Sunday, by the Gregorian computus", () => {
  const known = {
    1818: [3, 22], // the earliest possible date
    1886: [4, 25], // and the latest
    2008: [3, 23],
    2019: [4, 21],
    2024: [3, 31],
    2025: [4, 20],
    2026: [4, 5],
    2027: [3, 28],
    2038: [4, 25],
    2285: [3, 22],
  };
  for (const [year, date] of Object.entries(known)) assert.deepEqual(easterSunday(+year), date, year);
});

test("Carnevale runs from Giovedì grasso to Martedì grasso", () => {
  assert.deepEqual(carnevaleDates(2025), ["2025-02-27", "2025-03-04"]);
  assert.deepEqual(carnevaleDates(2026), ["2026-02-12", "2026-02-17"]);
  assert.deepEqual(carnevaleDates(2027), ["2027-02-04", "2027-02-09"]);
  // a leap year: Easter 31 March 2024, so Martedì grasso is 13 February
  assert.deepEqual(carnevaleDates(2024), ["2024-02-08", "2024-02-13"]);
});

test("which festival a date falls in", () => {
  const on = (s) => festivalOn(new Date(s + "T12:00:00"));
  assert.equal(on("2026-02-11"), null);
  assert.equal(on("2026-02-12"), "carnevale");
  assert.equal(on("2026-02-17"), "carnevale");
  assert.equal(on("2026-02-18"), null); // Ash Wednesday
  assert.equal(on("2026-04-18"), null);
  assert.equal(on("2026-04-19"), "nataleRoma");
  assert.equal(on("2026-04-23"), "nataleRoma");
  assert.equal(on("2026-04-24"), null);
  assert.equal(on("2026-08-09"), null);
  assert.equal(on("2026-08-10"), "ferragosto");
  assert.equal(on("2026-08-20"), "ferragosto");
  assert.equal(on("2026-08-21"), null);
  assert.equal(on("2026-12-25"), null);
  assert.equal(romeAge(2024), 2777);
});

test("the stored festival switch: what cannot be right is dropped", () => {
  assert.deepEqual(normaliseFestStore(null), { occ: "", on: true, force: null });
  assert.deepEqual(normaliseFestStore({ occ: "ferragosto-2026", on: false, force: "nataleRoma" }), {
    occ: "ferragosto-2026",
    on: false,
    force: "nataleRoma",
  });
  assert.deepEqual(normaliseFestStore({ occ: 3, on: "yes", force: "easter" }), { occ: "", on: true, force: null });
  assert.equal(normaliseFestStore({ force: "none" }).force, "none");
});

const placeholders = (text) => (String(text).match(/\{\w+\}/g) || []).sort();
test("every festival's wording re-words an existing string, in both languages", () => {
  for (const [table, base] of [
    [FEST_STRINGS, STRINGS],
    [FEST_TXP, TXP],
  ])
    for (const id of FESTIVAL_IDS) {
      assert.deepEqual(Object.keys(table[id].it).sort(), Object.keys(table[id].en).sort(), id);
      for (const lang of ["it", "en"])
        for (const [key, text] of Object.entries(table[id][lang])) {
          assert.ok(key in base[lang], id + " " + lang + " " + key);
          assert.ok(text.trim(), id + " " + lang + " " + key);
          assert.deepEqual(placeholders(text), placeholders(base[lang][key]), id + " " + lang + " " + key);
        }
    }
});

test("every sticker, dare and festival has its words in both languages", () => {
  for (const lang of ["it", "en"]) {
    for (const s of STICKERS) assert.ok(STRINGS[lang]["fg_" + s.id], lang + " fg_" + s.id);
    for (const d of DARES) {
      assert.ok(STRINGS[lang]["dr_" + d.id], lang + " dr_" + d.id);
      assert.ok(STRINGS[lang]["drd_" + d.id], lang + " drd_" + d.id);
    }
    for (const id of FESTIVAL_IDS) assert.ok(STRINGS[lang]["fs_" + id] && STRINGS[lang]["fsAria_" + id], id);
    for (const k of ["works", "carfree"]) assert.ok(STRINGS[lang]["e_" + k] && STRINGS[lang]["et_" + k], k);
  }
  for (const id of ["gull", "sticker", "dare"]) {
    assert.ok(
      MISSIONS.some((m) => m.id === id),
      "mission " + id,
    );
    for (const lang of ["it", "en"]) assert.ok(TXP[lang]["m_" + id], lang + " m_" + id);
  }
  for (const id of ["gull", "album", "dare", "feste"]) {
    assert.ok(
      TROPHIES.some((t) => t.id === id),
      "trophy " + id,
    );
    for (const lang of ["it", "en"]) assert.ok(TXP[lang]["t_" + id] && TXP[lang]["td_" + id], lang + " t_" + id);
  }
});

test("an old save has an empty album, and a broken one keeps only what can be right", () => {
  assert.deepEqual(normaliseAlbum(null), { have: {}, packs: 0, fresh: [] });
  const a = normaliseAlbum({
    have: { colosseo: 2, pantera: "1", lupa: -3, nonsense: 4, spqr: 1.7 },
    packs: "x",
    fresh: ["pantera", "nonsense", "lupa", "pantera"],
  });
  assert.deepEqual(a.have, { colosseo: 2, pantera: 1, spqr: 1 });
  assert.equal(a.packs, 0);
  assert.deepEqual(a.fresh, ["pantera"]);
  assert.equal(stickerCount(a), 3);
});

test("stickers: duplicates pay coins, and the album can be finished", () => {
  const a = normaliseAlbum(null);
  assert.deepEqual(addSticker(a, "colosseo"), { dup: false, coins: 0 });
  assert.deepEqual(addSticker(a, "colosseo"), { dup: true, coins: 5 });
  assert.deepEqual(addSticker(a, "spqr"), { dup: false, coins: 0 });
  assert.equal(addSticker(a, "spqr").coins, 40);
  // a seeded draw finishes the album in a reasonable number of packets, and rarer ones come up less often
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const b = normaliseAlbum(null),
    seen = {};
  let packs = 0;
  while (stickerCount(b) < STICKERS.length && packs < 1000) {
    const id = drawSticker(b, rand);
    seen[id] = (seen[id] || 0) + 1;
    addSticker(b, id);
    packs++;
  }
  assert.equal(stickerCount(b), STICKERS.length);
  assert.ok(packs < 150, "packets to finish: " + packs);
});

test("dares: only known ones are kept, and their bonus adds to the coin multiplier", () => {
  assert.deepEqual(normaliseDares(null), []);
  assert.deepEqual(normaliseDares(["shadows", "rain", "rain", "flying"]), ["rain", "shadows"]);
  assert.equal(Math.round(dareBonus(["rain", "shadows"]) * 100), 45);
  // +45% next to a x1.5 piggy bank makes x1.95, not x2.175
  assert.equal(coinMultiplier([1.5, 1 + dareBonus(["rain", "shadows"])]), 1.95);
  const plain = { coins: 100, meters: 0, piggyLevel: 0, vehicleBonus: 1, difficultyBonus: 1 };
  assert.equal(coinsEarned(plain), 100);
  assert.equal(coinsEarned({ ...plain, bonuses: [1 + dareBonus(["rain", "shadows"])] }), 145);
});
