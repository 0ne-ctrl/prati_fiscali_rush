// Draws one frame, back to front: sky, skyline, buildings, road, trees, pavement, traffic and the
// player's car lane by lane, birds, droppings, then the day/night tint, effects and the HUD on top.
import { clearFrame, composite } from "../../third_party/pixelfx/src/core/index.js";
import { W, ctx, cv, octx, off, painter, view } from "../core/screen.js";
import { rnd } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { drawEncounterHud, drawEncounterRoad, drawEncounterSky } from "../encounters/index.js";
import { drawEventLane } from "../encounters/road-events-draw.js";
import { Y, playerLane } from "../game/layout.js";
import { game, player, sky, world } from "../game/state.js";
import { drawPaxStop } from "../passengers/draw.js";
import { drawBuilding, drawFar, drawNight, drawSky } from "./backdrop.js";
import { drawWashFront } from "./carwash.js";
import { drawMarkers, drawPoops, drawSplatFx } from "./droppings.js";
import { drawHintArrow, drawHud } from "./hud.js";
import { drawDecals, drawItems, drawTurboLines } from "./pickups.js";
import { drawCar } from "./player.js";
import { drawPowerUpsOnCar } from "./powerups.js";
import { drawMurmur, drawProps } from "./props.js";
import { drawFront, drawRoad } from "./road.js";
import { drawLight, drawObs } from "./traffic.js";
import { drawTrees } from "./trees.js";
import { playerCar } from "../vehicles/vehicles.js";
import { tintFrame, updateDaylight } from "../world/daylight.js";
import { zoneId } from "../world/zones.js";

export function draw() {
  clearFrame(view.frame);
  if (view.emissive.length !== view.frame.color.length) view.emissive = new Uint32Array(view.frame.color.length);
  else view.emissive.fill(0);
  updateDaylight();
  drawSky();
  if (zoneId() === "tevere" && sky.night < 0.7) drawMurmur();
  drawFar();
  const bs = game.scroll * 0.55;
  for (const b of world.buildings) drawBuilding(b, bs);
  drawRoad();
  drawTrees();
  drawProps();
  drawDecals();
  drawPaxStop();
  for (const f of world.effects) if (f.layer === "world") f.fx.draw(view.frame);
  for (const o of world.obstacles) if (o.k === "light") drawLight(o);
  drawMarkers();
  drawTurboLines();
  drawEncounterRoad();
  for (const l of [1, 0]) {
    drawItems(l);
    drawObs(l);
    drawEventLane(l);
    if (playerLane() === l) {
      drawCar();
      drawPowerUpsOnCar();
    }
    drawWashFront(l);
  }
  for (const b of world.birds) b.fx.draw(view.frame);
  drawEncounterSky();
  drawPoops();
  drawFront();
  if (sky.night > 0.15) {
    const p = painter(),
      hx = player.x + playerCar().hw + 2;
    p.glow(hx + 10, Y.car - 8, 26, COL.head, 0.4 * sky.night);
    p.glow(hx + 28, Y.car - 2, 20, COL.head, 0.25 * sky.night);
  }
  tintFrame();
  drawNight();
  for (const f of world.effects) if (f.layer === "top") f.fx.draw(view.frame);
  drawSplatFx();
  drawEncounterHud();
  drawHud();
  drawHintArrow();
  composite(view.frame, view.image.data, null);
  octx.putImageData(view.image, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#2b1410";
  ctx.fillRect(0, 0, cv.width, cv.height);
  const sx = game.shake ? Math.round(rnd(-game.shake, game.shake)) * view.scale : 0,
    sy = game.shake ? Math.round(rnd(-game.shake, game.shake)) * view.scale : 0;
  ctx.drawImage(off, sx, sy, W * view.scale, view.H * view.scale);
}
