// The event alerts (data/alerts.js, game/alerts.js): every one has its words and its icon, and its sign fits in the
// street plaque's row between the pause button and the fare panel in both languages, with the longest distance it
// can carry, in the Christmas and festival wordings too; and the words keep one rule for "!".
import assert from "node:assert/strict";
import { test } from "node:test";
import { textWidth } from "../third_party/pixelfx/src/core/font.js";
import { ALERTS, ICONS, ICON_COLOURS, alertLabel } from "../src/data/alerts.js";
import { HINT_IDS } from "../src/data/hints.js";
import { STRINGS } from "../src/i18n/strings.js";
import { XMAS_STRINGS } from "../src/i18n/xmas-strings.js";
import { FEST_STRINGS } from "../src/i18n/fest-strings.js";

const W = 240,
  // the pause button covers the frame's first ~33 columns at the plaque's height, the fare panel (while a passenger
  // rides) the last 58: the sign goes in the big font where it fits, else in the small one, which must always fit
  MAX_PILL = W - 60 - 34,
  AHEAD = ["boss", "derby", "strike", "market", "works", "carfree"];
const wordings = (lang) => [
  STRINGS[lang],
  { ...STRINGS[lang], ...XMAS_STRINGS[lang] },
  ...Object.values(FEST_STRINGS).map((f) => ({ ...STRINGS[lang], ...f[lang] })),
];

test("every alert has its words in Italian and in English, an icon and a hint that exists", () => {
  for (const [id, a] of Object.entries(ALERTS)) {
    for (const lang of ["it", "en"]) assert.ok(STRINGS[lang][a.key], lang + " " + a.key);
    assert.ok(ICONS[a.icon], id + " icon");
    if (a.hint) assert.ok(HINT_IDS.includes(a.hint), id + " hint " + a.hint);
  }
  for (const lang of ["it", "en"]) for (const k of ["al_opt", "al_in"]) assert.ok(STRINGS[lang][k], lang + " " + k);
  for (const [name, rows] of Object.entries(ICONS)) {
    assert.equal(rows.length, 7, name);
    for (const r of rows) {
      assert.equal(r.length, 7, name + " " + r);
      for (const ch of r) assert.ok(ch === "." || ICON_COLOURS[ch], name + " colour " + ch);
    }
  }
});

test("every pill fits the frame in both languages", () => {
  for (const lang of ["it", "en"])
    for (const S of wordings(lang)) {
      const tr = (k) => S[k];
      for (const id of Object.keys(ALERTS)) {
        const label = alertLabel(tr, id);
        const s = label + (AHEAD.includes(id) ? " " + tr("al_in") + " 990 M" : ""),
          w = textWidth(s) + 15;
        assert.ok(w <= MAX_PILL, `${lang} "${s}" is ${w} px wide (at most ${MAX_PILL})`);
      }
    }
});

test("a sign ends with '!' only for a danger, and nothing announces a pickup already on the road", () => {
  for (const lang of ["it", "en"])
    for (const [id, a] of Object.entries(ALERTS)) {
      if (a.quiet) continue;
      const label = alertLabel((k) => STRINGS[lang][k], id);
      if (label.endsWith("!")) assert.ok(a.danger, `${lang} ${id} "${label}"`);
    }
  for (const id of ["scudo", "turbo", "horn", "roof", "magnet", "cornetto", "sticker", "sponge"])
    assert.ok(!ALERTS[id], id);
});
