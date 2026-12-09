// Drawing the road events: market stalls, derby flags on the traffic, the strike's
// pickets on the pavement.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { Y, laneBase } from "../game/layout.js";
import { game, roadEvent, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { SHIRT, SKIN, person } from "../render/props.js";
import { CARS } from "../vehicles/vehicles.js";
import { drawCityEventLane, drawCityEventPavement } from "./city-events.js";

// a market stall seen side-on: striped awning on two poles, a table of fruit and veg, the stallholder behind it
function drawStall(p, o, x, gy) {
  const [a1, a2] = o.awn,
    s = o.s;
  p.rect(x - 21, gy - 1, 42, 3, COL.shadow, 0.45);
  fill(x - 18, gy - 31, 2, 31, COL.pole);
  fill(x + 16, gy - 31, 2, 31, COL.pole);
  person(
    x + 3,
    gy - 9,
    SHIRT[s % SHIRT.length],
    hex("#3a4a6a"),
    SKIN[s % 4],
    s % 3 ? 0 : hex("#f4f4f0"),
    Math.floor(game.time * 2 + s) % 3 === 0 ? 1 : 0,
  );
  for (let i = 0; i < 9; i++) {
    const c = i % 2 ? a2 : a1;
    fill(x - 22 + i * 5, gy - 36, 5, 5, c);
    fill(x - 21 + i * 5, gy - 31, 3, 1, c);
  }
  fill(x - 22, gy - 37, 45, 1, hex("#2a2a2e"));
  fill(x - 19, gy - 15, 38, 3, hex("#8a5a2a"));
  fill(x - 19, gy - 12, 38, 1, hex("#5a3a1a"));
  fill(x - 17, gy - 12, 2, 12, hex("#5a3a1a"));
  fill(x + 15, gy - 12, 2, 12, hex("#5a3a1a"));
  const G = [
    ["#ff8a1a", "#ffb04a"],
    ["#e8302a", "#ff6a5a"],
    ["#5a8a3a", "#8a4a9a"],
    ["#f0d040", "#fff08a"],
  ];
  for (let i = 0; i < 6; i++) {
    const g = G[(s + (i >> 1)) % 4];
    fill(x - 17 + i * 6, gy - 18, 5, 3, hex(g[0]));
    fill(x - 16 + i * 6, gy - 19, 3, 1, hex(g[1]));
  }
  fill(x - 14, gy - 8, 12, 7, hex("#c8964a"));
  fill(x - 14, gy - 6, 12, 1, hex("#8a6230"));
  fill(x + 2, gy - 8, 12, 7, hex("#c8964a"));
  fill(x + 2, gy - 6, 12, 1, hex("#8a6230"));
  fill(x - 13, gy - 9, 10, 1, hex(G[s % 4][0]));
  fill(x + 3, gy - 9, 10, 1, hex(G[(s + 1) % 4][0]));
}
// derby flags on the traffic (giallorossi and biancocelesti), stalls and pickets
export function drawEventLane(lane) {
  const p = painter();
  drawCityEventLane(lane); // roadworks and the car-free Sunday's joggers (city-events.js)
  for (const o of world.obstacles) {
    if (Math.round(o.lf ?? o.lane) !== lane) continue;
    const x = Math.round(o.x),
      gy = o.k === "moto" ? Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * o.lf) : laneBase(lane);
    if (o.k === "stall") {
      drawStall(p, o, x, gy);
      continue;
    }
    if (!o.fan) continue;
    const top = gy - (o.k === "bus" ? 40 : o.k === "moto" ? 24 : CARS[o.model].h) - 1,
      wv = Math.floor(game.time * 6 + o.sw * 3) % 2;
    const c1 = hex(o.fan === 1 ? "#8a1a2a" : "#8ad0f0"),
      c2 = hex(o.fan === 1 ? "#f0a020" : "#ffffff");
    fill(x - 3, top - 10, 1, 10, COL.pole);
    fill(x - 2, top - 10 + wv, 4, 4, c1);
    fill(x + 2, top - 10 + (1 - wv), 4, 4, c2);
  }
}
export function drawPickets() {
  drawCityEventPavement();
  if (!roadEvent.current || roadEvent.current.k !== "strike") return;
  const by = Y.road;
  for (const d of roadEvent.current.deco) {
    const x = Math.round(d.x - game.scroll);
    if (x < -40 || x > W + 40) continue;
    for (let i = 0; i < 3; i++)
      person(
        x + i * 9 - 9,
        by - (Math.floor(game.time * 2 + i + d.s) % 4 === 0 ? 1 : 0),
        SHIRT[(d.s + i * 2) % SHIRT.length],
        hex(i % 2 ? "#3a4a6a" : "#5a4a3a"),
        SKIN[(d.s + i) % 4],
        0,
        1,
      );
    fill(x - 7, by - 27, 1, 13, COL.pole);
    fill(x + 11, by - 27, 1, 13, COL.pole);
    fill(x - 9, by - 32, 23, 8, hex("#f4f0e4"));
    fill(x - 9, by - 32, 23, 1, hex("#c8202a"));
    painter().text(tr("strikeSign"), x + 2, by - 30, hex("#c8202a"), { align: "center" });
  }
  roadEvent.current.deco = roadEvent.current.deco.filter((d) => d.x - game.scroll > -60);
}
