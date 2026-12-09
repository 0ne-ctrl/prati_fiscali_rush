// Drawing the boss (a giant bird scaled up from the pixelfx bird effect, with a hat, or a
// swarm) and the warnings its attacks paint on the road.
import { clearFrame, createFrame, hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter, view } from "../core/screen.js";
import { outlined } from "../render/outline.js";
import { COL } from "../data/palettes.js";
import { settings } from "../data/settings.js";
import { Y, laneBase, playerLane } from "../game/layout.js";
import { bossFight, game, player } from "../game/state.js";
import { playerCar } from "../vehicles/vehicles.js";

const giantFrame = createFrame(112, 80);
function drawGiant(p, fx, x, y, k, flip, hat) {
  clearFrame(giantFrame);
  fx.options.x = 56;
  fx.options.y = 40;
  fx.options.flip = flip;
  fx.draw(giantFrame);
  const S = giantFrame.color;
  for (let j = 0; j < 80; j++)
    for (let i = 0; i < 112; i++) {
      const c = S[j * 112 + i];
      if (!c) continue;
      const al = c >>> 24,
        X = x + (i - 56) * k,
        YY = y + (j - 40) * k;
      if (al === 255) fill(X, YY, k, k, c);
      else if (al > 20) p.rect(X, YY, k, k, (c | 0xff000000) >>> 0, al / 255);
    }
  // find the top of the head to put the hat on
  const hx = flip ? 49 : 63;
  let hy = -1;
  for (let j = 0; j < 80 && hy < 0; j++) if (S[j * 112 + hx] >>> 24 === 255) hy = j;
  if (hy < 0) return;
  const X = x + (hx - 56) * k,
    YY = y + (hy - 40) * k;
  if (hat === "laurel") {
    // a laurel wreath, as an emperor should
    for (let i = -3; i <= 3; i++) {
      const lx = X + i * 2,
        ly = YY + (Math.abs(i) > 2 ? 2 : Math.abs(i) > 1 ? 1 : 0);
      fill(lx, ly - 2, 2, 2, hex(i % 2 ? "#3a8a3a" : "#5ab04a"));
    }
    fill(X, YY - 4, 2, 2, hex("#ffd040"));
  } else if (hat === "helmet") {
    // a centurion's helmet with a red crest
    fill(X - 6, YY - 1, 13, 3, hex("#c8c8c0"));
    fill(X - 6, YY - 1, 13, 1, hex("#f0f0e8"));
    fill(X - 7, YY + 1, 2, 4, hex("#a8a8a0"));
    fill(X - 7, YY - 6, 15, 5, hex("#d8282a"));
    fill(X - 7, YY - 6, 15, 1, hex("#ff5a4a"));
    for (let i = -6; i < 8; i += 3) fill(X + i, YY - 5, 1, 4, hex("#a01a1a"));
  }
}
export function drawBoss() {
  const b = bossFight.boss,
    p = painter(),
    flip = b.vx < -5 || (Math.abs(b.vx) <= 5 && b.x > W / 2);
  if (b.fx) outlined(() => drawGiant(p, b.fx, Math.round(b.x), Math.round(b.y), 2, flip, b.d.hat));
  else {
    const tight = b.atk && b.atk.k === "C" ? 0.45 : b.atk && b.atk.ph === "drop" ? 0.8 : 1;
    for (const m of b.birds) {
      m.fx.options.flip = flip;
      m.fx.options.x = Math.round(b.x + m.ox * tight + Math.sin(game.time * 2.2 + m.ph) * 5);
      m.fx.options.y = Math.round(b.y + m.oy * tight + Math.cos(game.time * 1.8 + m.ph) * 4);
      outlined(() => m.fx.draw(view.frame));
    }
  }
}
// what each attack will hit, shown on the road: red where it lands, green where it's safe
export function drawBossWarn() {
  const a = bossFight.boss && bossFight.boss.atk;
  if (!a || a.ph !== "warn") return;
  const p = painter(),
    blink = settings.reduceMotion ? 1 : Math.floor(game.time * 8) % 2, // steady, not flashing, with reduce motion
    k = 1 - a.t / a.warn;
  if (a.k === "L") {
    const y0 = laneBase(a.lane) - 17,
      y1 = laneBase(1 - a.lane) - 17;
    p.rect(0, y0, W, 18, hex("#ff2a2a"), 0.18 + 0.2 * blink + 0.15 * k);
    p.rect(0, y1, W, 18, hex("#3aff6a"), 0.12);
    for (let x = 0; x < W; x += 24) {
      const xx = Math.round(((x + game.time * 90 * a.dir) % W) + W) % W;
      p.text(a.dir > 0 ? ">" : "<", xx, y0 + 6, hex("#ffd0c0"), { a: 0.8 });
    }
    // an arrow by the car points to the safe lane
    if (playerLane() === a.lane && blink) arrowUD(Math.round(player.x), Y.carTop - 12, a.lane ? 1 : -1);
  } else {
    const x0 = a.cx - 30,
      top = Y.road;
    p.rect(x0, top, 60, Y.front - top, hex("#ff2a2a"), 0.16 + 0.2 * blink + 0.15 * k);
    fill(x0, top, 1, Y.front - top, hex("#ff5a4a"));
    fill(x0 + 59, top, 1, Y.front - top, hex("#ff5a4a"));
    if (Math.abs(player.x - a.cx) < 30 + playerCar().hw && blink) {
      p.text("<", x0 - 8, Y.carTop - 12, hex("#5aff7a"), { font: "big", align: "center", outline: COL.ink });
      p.text(">", x0 + 68, Y.carTop - 12, hex("#5aff7a"), { font: "big", align: "center", outline: COL.ink });
    }
  }
}

// a fat green arrow, up (-1) or down (1)
function arrowUD(x, y, d) {
  for (let i = 0; i < 6; i++) {
    const yy = y + (d > 0 ? i : -i);
    fill(x - 6 + i, yy - 1, 13 - 2 * i, 2, COL.ink);
    fill(x - 5 + i, yy, 11 - 2 * i, 1, hex("#5aff7a"));
  }
  fill(x - 2, y - (d > 0 ? 6 : -1), 5, 6, COL.ink);
  fill(x - 1, y - (d > 0 ? 6 : -1), 3, 6, hex("#5aff7a"));
}
