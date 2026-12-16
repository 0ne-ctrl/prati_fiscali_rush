// The story mode's pictures: Tarcisio (on the pavement next to the car during a chapter's scenes, and his face on the
// dialogue box), a chapter's billboard by the road, and the goal's count under the HUD.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, drawInNewFrame, fill, frameImage, painter, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { driving, game, player, story } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { outlined } from "../render/outline.js";
import { playerCar } from "../vehicles/vehicles.js";

const T = {
  body: hex("#9aa0ae"),
  back: hex("#6c7282"),
  belly: hex("#c4c8d2"),
  bar: hex("#3e4250"),
  neck: hex("#4fae86"),
  neckP: hex("#9a62b4"),
  head: hex("#8c92a2"),
  eye: hex("#ff9a2a"),
  beak: hex("#3a3236"),
  cere: hex("#f0ece4"),
  foot: hex("#e8828a"),
  cap: hex("#3c3a5a"),
  capL: hex("#5e5c86"),
};
// the half widths of his round body, row by row from the top (centred one pixel behind x)
const BODY = [4, 6, 7, 7, 8, 8, 8, 7, 6, 4];

/**
 * Tarcisio, a fat lazy pigeon in a flat cap, facing left, standing with his feet on `by` and his chest at x.
 * `open`: the beak open (talking); `dip`: the head a pixel lower (breathing).
 */
function drawTarcisio(x, by, { open = false, dip = 0 } = {}) {
  outlined(() => {
    // feet
    fill(x - 3, by - 2, 1, 2, T.foot);
    fill(x - 5, by - 1, 3, 1, T.foot);
    fill(x + 2, by - 2, 1, 2, T.foot);
    fill(x, by - 1, 3, 1, T.foot);
    // tail, body, belly and the folded wing with its two dark bars
    fill(x + 7, by - 8, 5, 2, T.back);
    fill(x + 10, by - 7, 3, 1, T.bar);
    BODY.forEach((hw, i) => fill(x + 1 - hw, by - 12 + i, 2 * hw, 1, T.body));
    fill(x - 6, by - 8, 6, 4, T.belly);
    fill(x, by - 11, 8, 5, T.back);
    fill(x + 1, by - 9, 7, 1, T.bar);
    fill(x + 1, by - 7, 6, 1, T.bar);
    // the shiny neck, green and purple
    const hy = by + dip;
    fill(x - 6, hy - 15, 5, 5, T.neck);
    fill(x - 5, hy - 13, 3, 2, T.neckP);
    // the head, the half-shut lazy eye, the beak and the cap
    fill(x - 7, hy - 19, 5, 4, T.head);
    fill(x - 6, hy - 20, 3, 1, T.head);
    fill(x - 6, hy - 18, 2, 1, T.back); // the heavy lid
    fill(x - 6, hy - 17, 1, 1, T.eye);
    fill(x - 5, hy - 17, 1, 1, COL.ink);
    fill(x - 9, hy - 17, 2, 1, T.beak);
    fill(x - 8, hy - 18, 1, 1, T.cere);
    if (open) fill(x - 9, hy - 15, 2, 1, T.beak);
    fill(x - 8, hy - 22, 6, 2, T.cap);
    fill(x - 10, hy - 21, 3, 1, T.cap);
    fill(x - 7, hy - 22, 3, 1, T.capL);
  });
}

/** His face for the dialogue box: 24 x 24 pixels on a patch of sky, as an ImageData. */
export function tarcisioFace(open) {
  return frameImage(
    drawInNewFrame(24, 24, () => {
      fill(0, 0, 24, 24, hex("#7aa8d8"));
      fill(0, 20, 24, 4, COL.walkL);
      drawTarcisio(13, 23, { open });
    }),
  );
}

/**
 * During a chapter's scenes: Tarcisio on the near pavement just ahead of the car, breathing slowly (drawn after the
 * kerb, render/frame.js). He talks to the car, so his beak moves with the dialogue box's typing only on his face.
 */
export function drawStoryCast() {
  if (!story.chapter || game.screen !== "scene") return;
  const x = Math.round(player.x + playerCar().hw + 22);
  drawTarcisio(x, view.H - 3, { dip: Math.floor(game.time * 0.8) % 3 === 2 ? 1 : 0 });
}

const SIGN = { board: hex("#f4ead2"), band: hex("#c8302a"), text: hex("#8a1a14"), pole: hex("#4a4a52") };
/** A "sign" beat's billboard, on two poles on the far pavement (drawn with the street furniture). */
export function drawStorySign() {
  const s = story.sign;
  if (!s) return;
  const x = Math.round(s.wx - game.scroll),
    p = painter(),
    lines = s.keys.map(tr),
    w = Math.max(...lines.map((t) => p.measure(t)[0])) + 12,
    h = 26,
    left = x - Math.round(w / 2),
    top = Y.base - 46;
  if (x < -w || x > W + w) return;
  fill(left + 6, top + h, 2, Y.base - top - h + 2, SIGN.pole);
  fill(left + w - 8, top + h, 2, Y.base - top - h + 2, SIGN.pole);
  fill(left - 1, top - 1, w + 2, h + 2, COL.ink);
  fill(left, top, w, h, SIGN.board);
  fill(left, top, w, 9, SIGN.band);
  p.text(lines[0], x, top + 2, SIGN.board, { align: "center" });
  for (let i = 1; i < lines.length; i++) p.text(lines[i], x, top + 3 + i * 8, SIGN.text, { align: "center" });
}

/** The goal's count, a line under the street plaque while a chapter's run is on (render/hud.js). */
export function drawStoryGoal(p, y) {
  if (!story.chapter || story.phase !== "run" || !(driving() || game.screen === "dying")) return false;
  const n = story.chapter.goal.treats;
  p.text(tr("mzRow").toUpperCase() + " " + Math.min(story.got, n) + "/" + n, W / 2, y, COL.gold, {
    align: "center",
    shadow: COL.ink,
  });
  return true;
}
