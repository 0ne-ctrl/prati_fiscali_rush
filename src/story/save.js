// What the story mode remembers (localStorage "piccioni-story"): the chapters won, and how many times each was lost
// (Tarcisio's comments after a lost run count them, story/screen.js).
import { KEYS, readJson, writeJson } from "../core/storage.js";

/** The chapters won ({ id: 1 }) and the times each was lost ({ id: n }), with anything missing or broken made empty. */
export function normaliseStory(saved) {
  const s = saved && typeof saved === "object" ? saved : {};
  const counts = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
  return { won: counts(s.won), lost: counts(s.lost) };
}
export const storySave = normaliseStory(readJson(KEYS.story));
export const storeStory = () => writeJson(KEYS.story, storySave);
