// Sharing: a picture of the moment the run ended, with the score, for the phone's share sheet
// (or to save or copy where there is none).
import { composite, createFrame, hex, painterFor } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { fill, view } from "../core/screen.js";
import { format, tr } from "../i18n/index.js";
import { openPanel } from "./panels.js";
import { showRecordLine } from "./records.js";
import { workshopData } from "./store.js";

const URL_GAME = "https://0ne-ctrl.github.io/prati_fiscali_rush/";

// sharing: a picture of the moment you got splatted, with the score, for the phone's share sheet
// translucent pixels over nothing show the cabinet's dark brown behind them, as on screen
const mixInk = (c, a) =>
  ((255 << 24) |
    (((((c >>> 16) & 255) * a + 0x10 * (1 - a)) | 0) << 16) |
    (((((c >>> 8) & 255) * a + 0x14 * (1 - a)) | 0) << 8) |
    (((c & 255) * a + 0x2b * (1 - a)) | 0)) >>>
  0;
export function snapshot() {
  const f = view.frame;
  return { w: f.w, h: f.h, c: f.color.slice() };
}
const CARD_W = 240,
  CARD_H = 346,
  CARD_SCALE = 4;
let cardCanvas = null,
  cardFile = null,
  cardUrl = "";
function drawCard(r) {
  const keep = view.frame,
    f = createFrame(CARD_W, CARD_H);
  view.frame = f;
  const p = painterFor(f).place(0, 0),
    ink = hex("#2b1410"),
    gold = hex("#ffd860"),
    cream = hex("#fff4dc"),
    terra = hex("#b8552e");
  fill(0, 0, CARD_W, CARD_H, ink);
  fill(3, 3, CARD_W - 6, CARD_H - 6, terra);
  fill(5, 5, CARD_W - 10, 1, hex("#e3a948"));
  fill(5, CARD_H - 6, CARD_W - 10, 1, hex("#e3a948"));
  p.text("PRATI FISCALI RUSH", CARD_W / 2, 10, gold, {
    font: "big",
    scale: 2,
    align: "center",
    shadow: hex("#8a2c14"),
  });
  p.text(tr("cu_cardRoute"), CARD_W / 2, 28, hex("#ffe6b0"), { align: "center" });
  // the last frame of the run, without the score bar
  const sh = 196,
    sy = 37,
    s = r.snap;
  fill(5, sy - 1, CARD_W - 10, sh + 2, ink);
  if (s) {
    const top = Math.max(22, s.h - sh);
    for (let y = 0; y < sh && top + y < s.h; y++)
      for (let x = 6; x < CARD_W - 6; x++) {
        const c = s.c[(top + y) * s.w + x],
          a = (c >>> 24) / 255;
        f.color[(sy + y) * CARD_W + x] = a >= 1 ? c : mixInk(c, a);
      }
  }
  if (r.best) {
    const t = tr("cu_cardBest"),
      w = p.measure(t, { font: "big" })[0] + 12;
    fill(6, sy + 8, w, 13, hex("#c8202a"));
    fill(6, sy + 21, w, 1, hex("#8a1218"));
    p.text(t, 12, sy + 11, cream, { font: "big" });
  }
  p.text(String(r.s), CARD_W / 2, 243, gold, { font: "big", scale: 3, align: "center", outline: ink });
  p.text(tr("cu_cardPts"), CARD_W / 2, 270, hex("#ffe6b0"), { align: "center" });
  p.text(r.m + " M - " + r.d + " " + tr("cu_cardDodged"), CARD_W / 2, 282, cream, { align: "center" });
  p.text(
    (
      tr("n_" + r.c) +
      " - " +
      tr("cu_cardFrom") +
      tr("zn" + r.z) +
      (r.df && r.df !== "normal" ? " - " + tr("df_" + r.df) : "")
    ).toUpperCase(),
    CARD_W / 2,
    292,
    cream,
    { align: "center" },
  );
  p.text(tr("cu_cardBeat"), CARD_W / 2, 308, gold, { font: "big", align: "center", shadow: hex("#8a2c14") });
  // the URL starts with a zero, which the small font draws almost like an O: that one character is the big font's
  // slashed zero, so nobody reads "ONE-CTRL"
  const rest = "NE-CTRL.GITHUB.IO/PRATI_FISCALI_RUSH",
    linkX = Math.round(CARD_W / 2 - (6 + p.measure(rest)[0]) / 2),
    linkCol = hex("#ffe6b0");
  p.text("0", linkX, 326, linkCol, { font: "big" });
  p.text(rest, linkX + 6, 328, linkCol);
  const img = new ImageData(CARD_W, CARD_H);
  composite(f, img.data, null);
  view.frame = keep;
  const small = document.createElement("canvas");
  small.width = CARD_W;
  small.height = CARD_H;
  small.getContext("2d").putImageData(img, 0, 0);
  const big = document.createElement("canvas");
  big.width = CARD_W * CARD_SCALE;
  big.height = CARD_H * CARD_SCALE;
  const bx = big.getContext("2d");
  bx.imageSmoothingEnabled = false;
  bx.drawImage(small, 0, 0, CARD_W * CARD_SCALE, CARD_H * CARD_SCALE);
  return big;
}
// made as soon as the run ends, so the share button can open the share sheet straight from the tap
export function buildCard() {
  if (!workshopData.lastRun) return;
  cardCanvas = drawCard(workshopData.lastRun);
  cardFile = null;
  try {
    cardUrl = cardCanvas.toDataURL("image/png");
  } catch {
    cardUrl = "";
  }
  const mine = cardCanvas;
  try {
    cardCanvas.toBlob((b) => {
      if (b && mine === cardCanvas)
        cardFile = new File([b], "prati-fiscali-rush-" + workshopData.lastRun.s + ".png", { type: "image/png" });
    }, "image/png");
  } catch {}
}
const shareText = () =>
  format("cu_shareText", { s: workshopData.lastRun.s, m: workshopData.lastRun.m, d: workshopData.lastRun.d });
export function openShareFallback(src) {
  openPanel($("share"), src);
  $("cu-img").src = cardUrl;
  $("cu-img").alt = shareText();
  $("cu-sh-link").hidden = !navigator.share;
}
export function initShareScreen() {
  $("sharebtn").addEventListener("click", async () => {
    if (!workshopData.lastRun) return;
    initAudio();
    sfx.click();
    const data = { files: cardFile ? [cardFile] : [], title: "Prati Fiscali Rush", text: shareText() + " " + URL_GAME };
    if (cardFile && navigator.canShare && navigator.canShare({ files: data.files })) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    openShareFallback("over");
  });
  $("cu-sh-link").addEventListener("click", async () => {
    try {
      await navigator.share({ title: "Prati Fiscali Rush", text: shareText(), url: URL_GAME });
    } catch {}
  });
  $("cu-sh-save").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = cardUrl;
    a.download = "prati-fiscali-rush-" + workshopData.lastRun.s + ".png";
    document.body.append(a);
    a.click();
    a.remove();
    sfx.pick();
  });
  $("cu-sh-copy").addEventListener("click", async () => {
    const t = shareText() + " " + URL_GAME,
      b = $("cu-sh-copy");
    let ok = false;
    try {
      await navigator.clipboard.writeText(t);
      ok = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = t;
        document.body.append(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {}
    }
    if (ok) {
      b.textContent = tr("cu_copied");
      sfx.pick();
      setTimeout(() => (b.textContent = tr("cu_copy")), 1500);
    }
  });
  // the card and the record line are in the chosen language: remake them when it changes
  for (const b of document.querySelectorAll(".lang"))
    b.addEventListener("click", () =>
      setTimeout(() => {
        showRecordLine();
        if (workshopData.lastRun && !$("over").hidden) buildCard();
      }, 0),
    );
}
