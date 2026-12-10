// The event alerts (data/alerts.js, game/alerts.js): every one has its words and its icon, and its pill fits between
// the pause button and the right edge of the 240-pixel frame in both languages, with the longest distance or boss
// name it can carry, in the Christmas and festival wordings too.
import assert from "node:assert/strict";
import { test } from "node:test";
import { textWidth } from "../third_party/pixelfx/src/core/font.js";
import { ALERTS, ICONS, ICON_COLOURS, alertLabel } from "../src/data/alerts.js";
import { HINT_IDS } from "../src/data/hints.js";
import { STRINGS } from "../src/i18n/strings.js";
import { XMAS_STRINGS } from "../src/i18n/xmas-strings.js";
import { FEST_STRINGS } from "../src/i18n/fest-strings.js";

const W = 240,
  // the pause button covers the frame's first ~33 columns at the pills' height; the pill is centred
  MAX_PILL = W - 2 * 34,
  EVENTS = ["derby", "strike", "market", "works", "carfree"],
  BOSSES = ["monte", "tevere", "venezia", "fori"];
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
        const extras =
          id === "boss" ? BOSSES.map((b) => tr("b_" + b)) : EVENTS.includes(id) ? [tr("al_in") + " 990 M"] : [""];
        for (const more of extras) {
          const s = label + (more ? " " + more : ""),
            w = textWidth(s) + 15;
          assert.ok(w <= MAX_PILL, `${lang} "${s}" is ${w} px wide (at most ${MAX_PILL})`);
        }
      }
    }
});
