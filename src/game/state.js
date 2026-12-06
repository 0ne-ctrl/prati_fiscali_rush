import { createFx } from "../../third_party/pixelfx/src/core/index.js";
import { W } from "../core/screen.js";

export const game = {
  screen: "title",
  time: 0,
  paused: false,
  best: 0,
  newBest: false,
  scroll: 0,
  speed: 40,
  shake: 0,
  steerKey: 0,
  lastFrameAt: performance.now(),
};

export const run = {
  meters: 0,
  bonus: 0,
  lives: 3,
  maxLives: 3,
  invulnT: 0,
  dodged: 0,
  streak: 0,
  maritozzi: 0,
  coins: 0,
  splatFx: null,
  dyingT: 0,
  countdownT: 0,
  street: "",
  wiperT: 0,
  shineT: 0,
  rainWashT: 7,
};

export const world = {
  birds: [],
  droppings: [],
  decals: [],
  items: [],
  obstacles: [],
  buildings: [],
  skyline: [],
  props: [],
  trees: [],
  effects: [],
  popups: [],
  buildingsEnd: -20,
  skylineEnd: -30,
  propsEnd: 0,
  treesEnd: 30,
  landmarkVisit: "",
  vigileVisit: "",
  domeVisit: "",
};

export const spawn = {
  birdT: 0.5,
  itemT: 10,
  coinT: 3,
  obstacleT: 5,
  flockAt: 400,
  weatherAt: 400,
  washAt: 600,
  lightAt: 350,
  shieldAt: 450,
  turboAt: 700,
  powerUpAt: 500,
  eventAt: 1400,
  passengerAt: 350,
};

export const sky = {
  dayStart: 0,
  rain: 0,
  raining: false,
  phase: "day",
  night: 0,
  sunset: 0,
  tint: [1, 1, 1],
  rows: [],
};

export const zone = {
  offset: 0,
  current: 0,
  previous: 0,
  edgeX: -1e9,
};

export const umbrella = {
  hits: 0,
  fx: null,
};

export const shield = {
  t: 0,
  fx: null,
  tickT: 0,
};

export const turbo = {
  t: 0,
  tickT: 0,
  metres: 0,
  gain: 0,
  popupAt: 0,
};

export const powerUps = {
  tickT: 0,
  roofPopupAt: 0,
  hornRing: 0,
  coffeeT: 0,
};

export const bossFight = {
  boss: null,
  visit: "",
};

export const roadEvent = {
  current: null,
};

export const taxi = {
  pax: { st: "none" },
  delivered: 0,
};

export const tutorial = {
  step: -1,
  t: 0,
  acc: 0,
  lastX: 0,
  mark: 0,
  seen: false,
};

export const player = { x: W / 2, tx: W / 2, splats: [], wheel: 0, lane: 0, lf: 0, hop: 0 };
try {
  game.best = +localStorage.getItem("piccioni-best") || 0;
} catch (e) {}

export function addFx(mod, o, layer = "top", rx = null) {
  const fx = createFx(mod, o);
  world.effects.push({ fx, layer, rx });
  return fx;
}
try {
  tutorial.seen = !!localStorage.getItem("piccioni-tut");
} catch (e) {}
