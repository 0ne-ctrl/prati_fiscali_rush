// The game is complete in Italian and in English: both languages must have exactly the same strings.
import assert from "node:assert/strict";
import { test } from "node:test";
import { STRINGS } from "../src/i18n/strings.js";
import { TXP } from "../src/progress/strings.js";

const placeholders = (text) => (String(text).match(/\{\w+\}/g) || []).sort();

for (const [name, table] of [
  ["game", STRINGS],
  ["progress screen", TXP],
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
