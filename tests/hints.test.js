// First-time hints: every hint has its text in both languages, and saves from before hints existed still get the
// hints for everything except what the guided first drive already taught.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HINT_IDS, TAUGHT_BY_TUTORIAL, normaliseHints } from "../src/data/hints.js";
import { STRINGS } from "../src/i18n/strings.js";

test("every hint has a title and a text in Italian and in English", () => {
  for (const id of HINT_IDS)
    for (const lang of ["it", "en"]) {
      assert.ok(STRINGS[lang]["h_" + id + "T"], lang + " h_" + id + "T");
      assert.ok(STRINGS[lang]["h_" + id], lang + " h_" + id);
    }
  assert.equal(new Set(HINT_IDS).size, HINT_IDS.length, "no hint listed twice");
  for (const id of TAUGHT_BY_TUTORIAL) assert.ok(HINT_IDS.includes(id), id);
});

test("a new player has seen no hint", () => {
  assert.deepEqual(normaliseHints(null, false), { seen: [], off: false });
});

test("a save from before hints, tutorial done: only the basics it taught count as seen", () => {
  const h = normaliseHints(null, true);
  assert.deepEqual(h.seen.sort(), [...TAUGHT_BY_TUTORIAL].sort());
  assert.equal(h.off, false);
  assert.ok(!h.seen.includes("boss"));
});

test("a stored hint state keeps what it had and drops ids that no longer exist", () => {
  const h = normaliseHints({ seen: ["boss", "boss", "nonsense", "rain"], off: true }, true);
  assert.deepEqual(h.seen, ["boss", "rain"]);
  assert.equal(h.off, true);
  assert.deepEqual(normaliseHints({ seen: "broken" }, false), { seen: [], off: false });
});
