// The story mode: every chapter's text exists in both languages, its theme is well formed, and its save survives
// anything found in storage.
import assert from "node:assert/strict";
import { test } from "node:test";
import { STRINGS } from "../src/i18n/strings.js";
import { STORY_STRINGS } from "../src/story/strings.js";
import { CHAPTERS } from "../src/story/chapters.js";
import { STORY_TUNES } from "../src/audio/tunes.js";
import { normaliseStory } from "../src/story/save.js";

// every line of a chapter, its choices and what follows them included
function* linesOf(lines) {
  for (const l of lines) {
    yield l;
    for (const c of l.choices || []) {
      yield { who: "player", k: c.k };
      yield* linesOf(c.then || []);
    }
  }
}
function* chapterLines(ch) {
  yield* linesOf([...ch.intro, ...(ch.again || []), ...ch.outro]);
  for (const b of ch.beats) yield* linesOf([...(b.say || []), ...(b.fountain || [])]);
}

test("story: every chapter has a title, and every line of a playable one has its text", () => {
  for (const ch of CHAPTERS) {
    assert.ok(STORY_STRINGS.it["st_" + ch.id + "_t"], ch.id);
    if (ch.soon) continue;
    const keys = ["st_" + ch.id + "_where", ...[...chapterLines(ch)].map((l) => l.k)];
    for (const b of ch.beats) keys.push(...(b.sign || []));
    for (const k of keys) assert.ok(k in STORY_STRINGS.it, k);
  }
});

test("story: its keys do not clash with the game's own", () => {
  for (const k of Object.keys(STORY_STRINGS.it)) assert.ok(!(k in STRINGS.it), k);
});

test("story: Tarcisio never uses an exclamation mark", () => {
  for (const ch of CHAPTERS.filter((c) => !c.soon))
    for (const l of chapterLines(ch))
      if (l.who === "tarcisio")
        for (const lang of ["it", "en"]) assert.ok(!STORY_STRINGS[lang][l.k].includes("!"), lang + " " + l.k);
});

test("story: each chapter's theme is a tune of 8 eighths a bar with a bass root and a chord per bar", () => {
  for (const ch of CHAPTERS.filter((c) => !c.soon)) {
    const t = STORY_TUNES[ch.theme];
    assert.ok(t, ch.theme);
    assert.equal(t.lead.length, t.bass.length * 8);
    assert.equal(t.chords.length, t.bass.length);
  }
});

test("story: a missing or broken save is read as nothing won or lost", () => {
  assert.deepEqual(normaliseStory(null), { won: {}, lost: {} });
  assert.deepEqual(normaliseStory("x"), { won: {}, lost: {} });
  assert.deepEqual(normaliseStory({ won: [1], lost: { casa: 2 } }), { won: {}, lost: { casa: 2 } });
});
