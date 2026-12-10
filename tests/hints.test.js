// The guide: every lesson of the first drive and every hint has its text in both languages, and saves from before
// hints existed still get the hints for everything except what the guided first drive already taught.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HINT_FROM_RUN,
  HINT_IDS,
  LESSONS,
  LESSON_END,
  TAUGHT_BY_TUTORIAL,
  URGENT_HINTS,
  hintDue,
  hintsPerRun,
  normaliseHints,
} from "../src/data/hints.js";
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

test("the first runs have a small quota of cards, and the scenery waits for later runs", () => {
  for (let runs = 0; runs < 6; runs++) assert.ok(hintsPerRun(runs) <= 3, "runs " + runs);
  assert.ok(hintsPerRun(50) <= 4);
  for (const id of [...Object.keys(HINT_FROM_RUN), ...URGENT_HINTS]) assert.ok(HINT_IDS.includes(id), id);
  assert.ok(!hintDue("sunset", 0));
  assert.ok(hintDue("sunset", 2));
  assert.ok(hintDue("dirty", 0), "the basics come in the first run");
  assert.ok(URGENT_HINTS.every((id) => hintDue(id, 0)));
});

test("the red-light hint has a touch text and a keyboard text, in both languages", () => {
  for (const lang of ["it", "en"]) {
    assert.ok(!/→ (due volte|twice)/.test(STRINGS[lang].h_redRun), lang + ": no keyboard talk on a phone");
    assert.ok(/→ (due volte|twice)/.test(STRINGS[lang].h_redRunK), lang);
    assert.ok(/destra|right/.test(STRINGS[lang].h_redRun), lang + ": says which way to swipe");
    assert.ok(STRINGS[lang].backAgain, lang + " backAgain");
  }
});
