// Draws one frame, back to front: sky, skyline, buildings, road, trees, pavement, traffic and the
// player's car lane by lane, birds, droppings, then the day/night tint, effects and the HUD on top.
import { clearFrame, composite } from "../../third_party/pixelfx/src/core/index.js";
import { ctx, cv, octx, off, painter, view } from "../core/screen.js";
import { rnd } from "../core/util.js";
import { settings } from "../data/settings.js";
import { drawEncounterHud, drawEncounterRoad, drawEncounterSky } from "../encounters/index.js";
import { drawEventLane } from "../encounters/road-events-draw.js";
import { drawRedRun } from "../encounters/red-run.js";
import { drawGullThief } from "../encounters/gull-thief.js";
import { drawVigile } from "../encounters/vigile.js";
import { drawDareOverlay } from "../game/dares.js";
import { drawCoattoHud, drawUnderglow } from "../powerups/coatto.js";
import { drawNasone } from "../world/nasone.js";
import { drawStoryCast, drawStorySign } from "../story/draw.js";
import { drawFestivalAir, drawFestivalBack, drawFestivalStreet } from "./festivals.js";
import { Y, playerLane } from "../game/layout.js";
import { game, hint, player, sky, world } from "../game/state.js";
import { drawPaxStop } from "../passengers/draw.js";
import { drawBuilding, drawFar, drawNight, drawSky } from "./backdrop.js";
import { drawWashFront } from "./carwash.js";
import { drawMarkers, drawPoops, drawSplatFx } from "./droppings.js";
import { drawHintArrow, drawHud, hudLineY } from "./hud.js";
import { drawDecals, drawItems, drawTurboLines } from "./pickups.js";
import { headlight } from "./lights.js";
import { outlined } from "./outline.js";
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
  drawFestivalBack(); // a festival's sky
  if (zoneId() === "tevere" && sky.night < 0.7) drawMurmur();
  drawFar();
  const bs = game.scroll * 0.55;
  for (const b of world.buildings) drawBuilding(b, bs);
  drawRoad();
  drawTrees();
  drawProps();
  drawStorySign(); // (a story chapter's billboard, story/draw.js)
  drawFestivalStreet();
  drawVigile();
  drawDecals();
  drawPaxStop();
  for (const f of world.effects) if (f.layer === "world") f.fx.draw(view.frame);
  for (const o of world.obstacles) if (o.k === "light") drawLight(o);
  drawRedRun("street");
  drawMarkers();
  drawTurboLines();
  drawEncounterRoad();
  for (const l of [1, 0]) {
    drawItems(l);
    drawObs(l);
    drawRedRun(l);
    drawEventLane(l);
    if (playerLane() === l) {
      drawUnderglow();
      drawCar();
      drawHeadlights();
      drawPowerUpsOnCar();
    }
    drawWashFront(l);
  }
  drawRedRun(-1);
  for (const b of world.birds) outlined(() => b.fx.draw(view.frame));
  drawEncounterSky();
  drawGullThief();
  drawPoops();
  drawFront();
  drawNasone();
  drawStoryCast(); // (Tarcisio, during a story chapter's scenes)
  drawFestivalAir();
  drawDareOverlay();
  tintFrame();
  drawNight();
  for (const f of world.effects) if (f.layer === "top") f.fx.draw(view.frame);
  drawSplatFx();
  drawEncounterHud();
  drawHud();
  drawCoattoHud(hudLineY());
  drawHintArrow();
  composite(view.frame, view.image.data, null);
  octx.putImageData(view.image, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#2b1410";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(off, shakeOffset(), shakeOffset());
}
// the player's headlights at night, drawn with the vehicle's lane so that what is nearer covers them
function drawHeadlights() {
  if (sky.night <= 0.15) return;
  const p = painter(),
    cc = playerCar();
  // a two-wheeler's single lamp sits higher and throws a shorter beam
  if (cc.lamp) headlight(p, player.x + cc.lamp[0] + 2, Y.car + cc.lamp[1], Y.car, 38, 0.9);
  else headlight(p, player.x + cc.hw + 2, Y.car - 9, Y.car, 46);
}
// screen shake: the whole picture jumps by whole frame pixels (never while the game stands still, nor with
// reduced motion on)
function shakeOffset() {
  const shake = settings.reduceMotion || game.paused || hint.id ? 0 : game.shake;
  return shake ? Math.round(rnd(-shake, shake)) : 0;
}
