// The guide: every lesson of the first drive and every hint has its text in both languages, and saves from before
// hints existed still get the hints for everything except what the guided first drive already taught.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HINT_IDS, LESSONS, LESSON_END, TAUGHT_BY_TUTORIAL, normaliseHints } from "../src/data/hints.js";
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

test("every lesson of the first drive has a title and a text in Italian and in English", () => {
  const ids = [...LESSONS.map((l) => l.id), LESSON_END];
  for (const id of ids)
    for (const lang of ["it", "en"]) {
      assert.ok(STRINGS[lang]["l_" + id + "T"], lang + " l_" + id + "T");
      assert.ok(STRINGS[lang]["l_" + id], lang + " l_" + id);
    }
  for (const lang of ["it", "en"]) assert.ok(STRINGS[lang].l_glassB, lang + " l_glassB (the bike's helmet)");
  assert.equal(new Set(ids).size, ids.length, "no lesson listed twice");
});

test("what a lesson teaches is a real hint, taught by one lesson only", () => {
  for (const id of TAUGHT_BY_TUTORIAL) assert.ok(HINT_IDS.includes(id), id);
  assert.equal(new Set(TAUGHT_BY_TUTORIAL).size, TAUGHT_BY_TUTORIAL.length);
  assert.deepEqual(
    [...TAUGHT_BY_TUTORIAL].sort(),
    ["car", "coin", "hole", "sponge"],
    "the basics old saves count as seen",
  );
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
