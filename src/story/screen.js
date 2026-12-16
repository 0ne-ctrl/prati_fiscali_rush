// The story mode's screens: the chapter list (the home screen's Story button) and the panel at the end of a chapter,
// won or lost. The chapters themselves are played by story/story.js.
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, focusOn, makeEl } from "../core/dom.js";
import { imageCanvas } from "../core/screen.js";
import { goToTitle } from "../game/flow.js";
import { story } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { CHAPTERS, chapterNumber } from "./chapters.js";
import { tarcisioFace } from "./draw.js";
import { storySave } from "./save.js";
import { startChapter } from "./story.js";

let endOpenedAt = -1e9; // when the end panel opened
// the chapter to play next: the first not yet won, else the first
const nextChapter = () => CHAPTERS.find((c) => !c.soon && !storySave.won[c.id]) || CHAPTERS[0];
const heading = (ch) => format("st_ch", { n: chapterNumber(ch) }) + " · " + tr("st_" + ch.id + "_t");

export function initStoryScreens() {
  $("storybtn").addEventListener("click", openStory);
  $("st-back").addEventListener("click", closeStory);
  for (const id of ["story", "stend"]) $(id).addEventListener("pointerdown", (e) => e.stopPropagation());
  // (as on the game-over panel, a tap in the first moment does nothing: a thumb still steering, or the tap that
  // closed the last line, would hit a button)
  $("stend").addEventListener(
    "click",
    (e) => e.isTrusted && performance.now() - endOpenedAt < 400 && e.stopPropagation(),
    true,
  );
  $("st-menu").addEventListener("click", () => {
    sfx.click();
    goToTitle();
  });
  $("se-go").addEventListener("click", () => {
    if (story.phase === "lost") {
      sfx.click();
      startChapter(story.chapter, { scene: false, retry: true });
    } else {
      goToTitle();
      openStory();
    }
  });
  showStoryButton();
}

/** The home screen's Story button: the chapter to play next under its name. */
export function showStoryButton() {
  $("st-next").textContent = heading(nextChapter());
}

function openStory() {
  initAudio();
  sfx.click();
  story.theme = nextChapter().theme; // (its music, audio/menu-music.js)
  renderStory();
  $("title").hidden = true;
  $("story").hidden = false;
  $("st-list").scrollTop = 0;
  focusOn("st-back");
}
function closeStory() {
  sfx.click();
  story.theme = null;
  $("story").hidden = true;
  $("title").hidden = false;
}

/** The chapter list: every chapter, the ones still to be written as coming soon. */
export function renderStory() {
  const list = $("st-list");
  list.textContent = "";
  list.append(makeEl("p", "phint", tr("st_intro")));
  for (const ch of CHAPTERS) {
    if (ch.soon) {
      const item = makeEl("div", "item prlock");
      item.append(makeEl("b", "", heading(ch)), makeEl("p", "", tr("st_soon")));
      list.append(item);
      continue;
    }
    const won = !!storySave.won[ch.id],
      item = makeEl("div", "item stch" + (won ? " done" : "")),
      head = makeEl("div", "sthead");
    head.append(makeEl("b", "", heading(ch)), makeEl("span", "sttag", tr(won ? "st_done" : "st_new")));
    item.append(head, makeEl("p", "", tr("st_" + ch.id + "_where")));
    item.append(makeEl("p", "", format("st_goal", { n: ch.goal.treats, g: ch.lives })));
    if (!won) item.append(makeEl("p", "lv", format("st_reward", { n: ch.reward })));
    const play = makeEl("button", "buy", tr(won ? "st_replay" : "st_play"));
    play.addEventListener("click", () => {
      sfx.click();
      startChapter(ch);
    });
    item.append(play);
    list.append(item);
  }
}

// Tarcisio's word after a lost chapter: one for each of the first three, then one of the rest, in turn
const LOST_LINES = ["st_fail1", "st_fail2", "st_fail3"],
  LOST_MORE = ["st_failA", "st_failB", "st_failC"];
const lostLine = (n) => (n <= LOST_LINES.length ? LOST_LINES[n - 1] : LOST_MORE[(n - 1) % LOST_MORE.length]);

/**
 * The end of a chapter: what was delivered and earned, and the way on (the chapters after a win, another try after
 * a loss, with Tarcisio's comment). `r`: { won, earned, reward (won), losses (lost: how many times so far) }.
 */
export function showStoryEnd(r) {
  const ch = story.chapter,
    n = ch.goal.treats,
    body = $("se-body"),
    stats = makeEl("dl", "stats ostats");
  $("se-t").textContent = tr(r.won ? "st_won" : "st_lost");
  $("se-ch").textContent = heading(ch);
  const row = (label, value) => stats.append(makeEl("dt", "", label), makeEl("dd", "", value));
  row(tr("mzRow"), Math.min(story.got, n) + "/" + n);
  row(tr("coinsRow"), "+" + r.earned);
  if (r.reward) row(tr("st_rowReward"), "+" + r.reward);
  if (!r.won && story.saved) row(tr("st_rowSaved"), String(story.saved));
  body.textContent = "";
  body.append(stats);
  if (r.won) {
    const after = CHAPTERS[chapterNumber(ch)];
    if (after)
      body.append(makeEl("p", "small", format("st_next", { n: chapterNumber(after), t: tr("st_" + after.id + "_t") })));
  } else {
    const say = makeEl("div", "stsay");
    say.append(imageCanvas(tarcisioFace(false), "stface"), makeEl("p", "", tr(lostLine(r.losses))));
    body.append(say);
  }
  $("se-go").textContent = tr(r.won ? "st_chapters" : "st_retry");
  $("stend").hidden = false;
  endOpenedAt = performance.now();
  showStoryButton();
  focusOn("se-go");
}
