// The Rome stickers album screen (progress/stickers.js keeps the album): opened from the Progress screen's
// "Album" button. Every sticker has its card, in album order; the ones still missing are dark with a question mark,
// the ones found since the album was last opened are marked "new", and duplicates show how many copies there are.
import { sfx } from "../audio/sfx.js";
import { $, makeEl } from "../core/dom.js";
import { format, tr } from "../i18n/index.js";
import { stickerCanvas } from "../progress/sticker-art.js";
import { RARITY, STICKERS, album, stickerCount, storeAlbum } from "../progress/stickers.js";

export function initAlbum() {
  $("albumbtn").addEventListener("click", openAlbum);
  $("al-back").addEventListener("click", closeAlbum);
  $("album").addEventListener("pointerdown", (e) => e.stopPropagation());
  showAlbumButton();
}

function openAlbum() {
  sfx.click();
  $("prog").hidden = true;
  $("album").hidden = false;
  $("al-list").scrollTop = 0;
  // what was new is marked this once, then counts as seen
  const fresh = album.fresh.slice();
  album.fresh.length = 0;
  storeAlbum();
  showAlbumButton(fresh);
  $("al-back").focus({ preventScroll: true });
}
function closeAlbum() {
  sfx.click();
  $("album").hidden = true;
  $("prog").hidden = false;
}

function renderAlbum(fresh = []) {
  const list = $("al-list");
  list.textContent = "";
  $("al-count").textContent = stickerCount(album) + "/" + STICKERS.length;
  list.append(makeEl("p", "phint", tr("fg_hint")));
  const grid = makeEl("div", "stk-grid");
  for (const s of STICKERS) {
    const n = album.have[s.id] || 0,
      card = makeEl("div", "stk r" + s.r + (n ? "" : " off") + (fresh.includes(s.id) ? " new" : ""));
    card.append(stickerCanvas(s.id, n > 0));
    card.append(makeEl("b", "", n ? tr("fg_" + s.id) : "#" + String(STICKERS.indexOf(s) + 1).padStart(2, "0")));
    card.append(makeEl("span", "", tr("fgr_" + RARITY[s.r].id) + (n > 1 ? " · x" + n : "")));
    grid.append(card);
  }
  list.append(grid);
  list.append(makeEl("p", "phint", format("fg_dupHint", { a: RARITY[0].dup, b: RARITY[3].dup })));
}

/** The Album button on the Progress screen: its label, the count, and a dot when there is something new (and the
 *  album itself, when it is open: `fresh` are the stickers to mark as new). */
export function showAlbumButton(fresh) {
  const b = $("albumbtn");
  if (!b) return;
  b.textContent = tr("fg_btn") + " " + stickerCount(album) + "/" + STICKERS.length;
  if (album.fresh.length) b.append(makeEl("span", "pdot", "!"));
  if (!$("album").hidden) renderAlbum(fresh);
}
