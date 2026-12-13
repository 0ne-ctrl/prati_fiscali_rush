// The story mode's dialogue box (shell.html #talk): the speaker's face and name, the line typed out letter by letter
// to the speaker's voice, and the player's answers when there is a choice. Two ways of showing lines:
//  - a scene (the chapter's opening and closing, story/story.js): the game stands in a "scene" and waits; a tap
//    shows the rest of the line, or goes on to the next; "Skip" ends the scene.
//  - live: lines said while driving. They go on by themselves after a moment, and every touch goes through to the
//    steering (the box takes no touches at all).
// The typing runs on game time (story.js calls updateDialogue from the game's update), so it stops with the pause.
import { sfx } from "../audio/sfx.js";
import { sfxExtras } from "../audio/sfx-extras.js";
import { $, choiceButton } from "../core/dom.js";
import { tr } from "../i18n/index.js";
import { tarcisioFace } from "./draw.js";

/**
 * Who can speak: their name on the box (none for the narrator), how many letters a second their lines are typed
 * at, their voice (sfx-extras.js voice: pitch, wave, volume) and whether their face shows.
 */
const CAST = {
  tarcisio: { name: "Tarcisio", cps: 24, voice: [140, "triangle", 0.07], face: true }, // slow and low: he is lazy
  narr: { name: "", cps: 42, voice: [700, "square", 0.012], face: false },
};
const HOLD_LIVE = 2.2; // seconds a line said while driving stays once it is all written

const box = $("talk"),
  card = $("tk-box"),
  face = $("tk-face").getContext("2d");

const talk = {
  lines: [], // the lines still to come
  line: null, // the line showing, or null when the box is closed
  text: "", // its text, in the player's language
  shown: 0, // letters written so far
  acc: 0, // a fraction of a letter carried over between steps
  holdT: 0, // live lines: seconds left once the whole line is written
  live: false,
  onEnd: null, // called when the last line has gone (not after a skip of a live one)
  onAct: null, // called with a choice's act, when the player picks a choice that has one
};

/** Shows `lines` (see story/chapters.js), replacing whatever the box was saying. */
export function playDialogue(lines, { live = false, onEnd = null, onAct = null } = {}) {
  talk.lines = lines.slice();
  talk.live = live;
  talk.onEnd = onEnd;
  talk.onAct = onAct;
  box.classList.toggle("live", live);
  box.hidden = false;
  next();
}

/** Whether the box is up, and whether it is showing lines said while driving (they take no touches). */
export const dialogueOpen = () => !!talk.line;
export const dialogueLive = () => !!talk.line && talk.live;

/** Takes the box away without calling anyone back (leaving the chapter). */
export function closeDialogue() {
  talk.line = null;
  talk.lines = [];
  talk.onEnd = talk.onAct = null;
  box.hidden = true;
}

/** One step of game time: the typing, and a live line going on to the next. */
export function updateDialogue(dt) {
  const line = talk.line;
  if (!line) return;
  if (talk.shown < talk.text.length) {
    const who = CAST[line.who];
    talk.acc += dt * who.cps;
    while (talk.acc >= 1 && talk.shown < talk.text.length) {
      talk.acc--;
      talk.shown++;
      // a syllable of the voice every other letter (not on spaces and stops), with the beak moving to it
      if (talk.shown % 2 && /\p{L}/u.test(talk.text[talk.shown - 1])) {
        sfxExtras.voice(who.voice);
        if (who.face) drawFace(talk.shown % 4 === 1);
      }
    }
    writeLine();
  } else if (talk.live && (talk.holdT -= dt) <= 0) next();
}

// the next line, or the end of the dialogue
function next() {
  const line = talk.lines.shift();
  if (!line) return finish();
  const who = CAST[line.who];
  talk.line = line;
  talk.text = tr(line.k);
  talk.shown = 0;
  talk.acc = 0;
  talk.holdT = HOLD_LIVE;
  card.classList.toggle("narr", !who.face);
  $("tk-who").textContent = who.name;
  $("tk-who").hidden = !who.name;
  if (who.face) drawFace(false);
  $("tk-ch").textContent = "";
  writeLine();
}
function finish() {
  const done = talk.onEnd;
  closeDialogue();
  if (done) done();
}

// the line as written so far: the rest is there but invisible, so the box keeps its size while the text comes
function writeLine() {
  const all = talk.shown >= talk.text.length;
  $("tk-on").textContent = talk.text.slice(0, talk.shown);
  $("tk-off").textContent = talk.text.slice(talk.shown);
  if (all && talk.line.choices && !$("tk-ch").childElementCount) showChoices(talk.line.choices);
  if (all && talk.line.who === "tarcisio") drawFace(false);
  $("tk-foot").textContent = all && !talk.line.choices && !talk.live ? tr("hintTap") : "";
}
function showChoices(choices) {
  for (const c of choices)
    $("tk-ch").append(
      choiceButton(tr(c.k), false, () => {
        sfx.click();
        if (c.act && talk.onAct) talk.onAct(c.act);
        talk.lines.unshift(...(c.then || []));
        next();
      }),
    );
}
// a tap on the box (or Enter): the rest of the line at once, else the next line (a choice waits for its answer)
function tap() {
  if (!talk.line || talk.live) return;
  if (talk.shown < talk.text.length) {
    talk.shown = talk.text.length;
    writeLine();
  } else if (!talk.line.choices) next();
}
/** "Skip": the scene ends at once (its choices unanswered, so their acts are not done). */
export function skipDialogue() {
  talk.lines = [];
  finish();
}

let faces = null; // Tarcisio's face with the beak shut and open, drawn once
function drawFace(open) {
  faces ??= [tarcisioFace(false), tarcisioFace(true)];
  face.putImageData(faces[open ? 1 : 0], 0, 0);
}

export function initDialogue() {
  // (stops here: a tap on a scene never reaches the steering or the home screen under it)
  box.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    if (!e.target.closest("button")) tap();
  });
  $("tk-skip").addEventListener("click", () => {
    sfx.click();
    skipDialogue();
  });
  addEventListener("keydown", (e) => {
    if (!talk.line || talk.live || (e.key !== "Enter" && e.key !== " ") || e.target.closest?.("button")) return;
    e.preventDefault();
    tap();
  });
}
