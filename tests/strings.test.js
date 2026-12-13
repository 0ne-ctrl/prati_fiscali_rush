// The game is complete in Italian and in English: both languages must have exactly the same strings.
import assert from "node:assert/strict";
import { test } from "node:test";
import { STRINGS } from "../src/i18n/strings.js";
import { XMAS_STRINGS } from "../src/i18n/xmas-strings.js";
import { TXP, TXP_XMAS } from "../src/progress/strings.js";
import { STORY_STRINGS } from "../src/story/strings.js";

const placeholders = (text) => (String(text).match(/\{\w+\}/g) || []).sort();

for (const [name, table] of [
  ["game", STRINGS],
  ["progress screen", TXP],
  ["Christmas wording", XMAS_STRINGS],
  ["Christmas progress wording", TXP_XMAS],
  ["story mode", STORY_STRINGS],
]) {
  test(`${name}: Italian and English have the same keys`, () => {
    assert.deepEqual(Object.keys(table.it).sort(), Object.keys(table.en).sort());
  });

  test(`${name}: no empty text, and the same {placeholders} in both languages`, () => {
    for (const key of Object.keys(table.it)) {
      const it = table.it[key],
        en = table.en[key];
      assert.equal(typeof it, typeof en, key);
      if (typeof it !== "string") continue;
      assert.ok(it.trim() && en.trim(), key);
      assert.deepEqual(placeholders(it), placeholders(en), key);
    }
  });
}

// the Christmas wording only re-words strings that exist: a typo in a key would silently show the normal text
for (const [name, xmas, base] of [
  ["game", XMAS_STRINGS, STRINGS],
  ["progress screen", TXP_XMAS, TXP],
]) {
  test(`${name}: every Christmas string replaces an existing one, with the same {placeholders}`, () => {
    for (const lang of ["it", "en"])
      for (const key of Object.keys(xmas[lang])) {
        assert.ok(key in base[lang], lang + " " + key);
        assert.deepEqual(placeholders(xmas[lang][key]), placeholders(base[lang][key]), lang + " " + key);
      }
  });
}
