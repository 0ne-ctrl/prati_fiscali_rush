// The road itself, per zone (asphalt, the Lungotevere's guano, the Fori's cobbles) and the kerb in
// front of it.
import { W, fill, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, zone } from "../game/state.js";
import { roadDeco } from "./props.js";
import { ZONES, zoneId } from "../world/zones.js";

export function drawRoad() {
  const by = Y.road;
  fill(0, Y.base, W, by - Y.base, COL.walk);
  for (let x = -(Math.floor(game.scroll) % 12); x < W; x += 12) fill(x, Y.base, 1, by - Y.base, COL.walkL);
  fill(0, Y.base + 8, W, 1, COL.walkL);
  fill(0, by, W, Y.front - by, COL.road);
  fill(0, by, W, 2, COL.curb);
  fill(0, by + 2, W, 1, COL.roadD);
  for (let x = -(Math.floor(game.scroll) % 30); x < W; x += 30) fill(x, Y.dash, 15, 2, COL.dash);
  // each zone's surface, from where it came into view
  const ex = zone.edgeX - game.scroll;
  if (ex > 0) roadDeco(ZONES[zone.previous].id, 0, ex);
  roadDeco(zoneId(), Math.max(0, ex), W);
  // the famous potholes, and patches
  const s0 = Math.floor(game.scroll / 70);
  for (let i = s0; i < s0 + 6; i++) {
    const hsh = ((i * 2654435761) >>> 0) / 4294967296,
      x = i * 70 - game.scroll + hsh * 40;
    if (hsh > 0.8) fill(x, by + 40 + (hsh - 0.8) * 50, 16, 4, COL.roadL);
  }
}
export function drawFront() {
  const y = Y.front;
  fill(0, y, W, 2, COL.curb);
  fill(0, y + 2, W, view.H - y - 2, COL.walk);
  for (let x = -(Math.floor(game.scroll * 1.1) % 14); x < W; x += 14) fill(x, y + 2, 1, view.H - y, COL.walkL);
}
