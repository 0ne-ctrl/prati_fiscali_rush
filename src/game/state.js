// The state of the game, shared by every module. It is grouped into a few plain objects by subject, so a line
// like `run.lives--` or `sky.rain` says what it touches. Modules import the groups they need and read or change
// the fields directly; nothing here has behaviour apart from addFx().
//
// Units: positions are in frame pixels (the frame is W = 240 wide), times in seconds, distances along the road in
// metres (10 pixels of scroll = 1 metre). Fields ending in "T" count seconds down (or up, where noted); fields
// ending in "At" are the distance (run.meters) at which the next one of something is due.
import { createFx } from "../../third_party/pixelfx/src/core/index.js";
import { W } from "../core/screen.js";
import { KEYS, readText } from "../core/storage.js";
import { settings } from "../data/settings.js";

/** The session: which screen is showing and the clock everything animates on. */
export const game = {
  screen: "title", // "title" | "count" (3-2-1) | "play" | "dying" (skidding to a stop) | "over" | "scene" (a story
  //                   chapter's scene or its end panel: story/story.js)
  time: 0, // seconds of game time since the page loaded (stops while paused)
  paused: false,
  best: +readText(KEYS.best) || 0, // best score ever
  newBest: false, // whether the run that just ended set it
  scroll: 0, // how far the road has scrolled, in pixels
  speed: 40, // current road speed, pixels per second
  shake: 0, // screen shake, in pixels, decaying
  steerKey: 0, // -1 / 0 / 1 while a left / right key is held
  lastFrameAt: performance.now(), // time of the previous animation frame
};

/** Whether the player is at the wheel: on the road, or in the 3-2-1 before it (not while skidding to the end). */
export const driving = () => game.screen === "play" || game.screen === "count";

/** The run in progress (reset by resetRun in flow.js). */
export const run = {
  meters: 0, // distance driven
  bonus: 0, // points on top of the distance (score = floor(meters) + bonus)
  lives: 3, // clean windscreens (or helmets) left
  maxLives: 3,
  invulnT: 0, // seconds of invulnerability left after a hit
  dodged: 0, // droppings that landed on the road
  streak: 0, // dodges in a row
  maritozzi: 0, // maritozzi eaten
  coins: 0, // coins picked up (fares and boss prizes go in here too)
  splatFx: null, // the big splat sliding down the screen after a hit: { x, y, blobs, a, age }
  dyingT: 0, // seconds left of the final skid
  countdownT: 0, // seconds left of the 3-2-1
  street: "", // the street name on the plaque
  wiperT: 0, // until the automatic wipers clean a splat
  shineT: 0, // sparkle after the car wash
  rainWashT: 7, // until heavy rain washes a splat off
};

/**
 * Everything on screen that comes and goes. World x positions ("wx", used by scenery, items and decals) scroll
 * with the road: screen x = wx - game.scroll (times the layer's parallax for scenery). Birds, droppings and
 * obstacles keep screen x directly.
 *
 *  birds      { x, y, y0, vx, ph, gull, star, dropT, tries, aim, flee, fx }   (entities/birds.js)
 *  droppings  { x, y, vx, vy, big, star, lane, gy (ground y), boss, dead }    (entities/droppings.js)
 *  decals     { x (world), y, big, star }   splats left on the road
 *  items      { x (world), k (kind), ph, lane, v, dead }                      (entities/pickups.js)
 *  obstacles  { k (kind), lane, lf (lane, fractional while weaving), home, x, hw (half width), hit, ... }
 *                                                                              (entities/obstacles.js)
 *  popups     { x, y, s (text), t (seconds left), c (colour), big, queue }   floating words such as "TURBO!"
 *             (update.js adds banner and hold to the big centred ones and to queued lines, so one shows at a time)
 *  effects    { fx, layer: "world" | "top", rx }   running pixelfx effects; rx pins one to a world x
 */
export const world = {
  birds: [],
  droppings: [],
  decals: [],
  items: [],
  obstacles: [],
  popups: [],
  effects: [],
  // scenery, generated ahead of the camera by world/scenery.js, each layer with the world x it is built up to
  buildings: [],
  buildingsEnd: -20,
  skyline: [],
  skylineEnd: -30,
  props: [],
  propsEnd: 0,
  trees: [],
  treesEnd: 30,
  // one landmark, one traffic warden and one big dome per visit to a zone: the visit they were last built for
  landmarkVisit: "",
  vigileVisit: "",
  domeVisit: "",
};

/** When the next of each thing arrives: timers in seconds, the rest in metres along the run. */
export const spawn = {
  birdT: 0.5,
  itemT: 10, // sponge or maritozzo
  coinT: 3,
  obstacleT: 5,
  flockAt: 400,
  weatherAt: 400, // next change between rain and dry
  washAt: 600,
  lightAt: 350,
  shieldAt: 450,
  turboAt: 700,
  powerUpAt: 500, // horn, pop-up roof or super magnet
  eventAt: 1400, // derby, strike or market
  passengerAt: 350,
};

/** Time of day and weather (world/daylight.js, world/weather.js). */
export const sky = {
  dayStart: 0, // where in the day (0-1) the run began
  rain: 0, // how hard it is raining, 0-1, easing towards the target
  raining: false, // the target
  phase: "day", // "day" | "sunset" | "night": the last one announced
  night: 0, // 0-1
  sunset: 0, // 0-1
  tint: [1, 1, 1], // red, green and blue multipliers applied to the finished frame
  rows: [], // the sky's colour for each row of the frame, recomputed when the light changes
};

/** Where the run is in the cycle of zones (world/zones.js). */
export const zone = {
  offset: 0, // metres added to run.meters to place the run in the cycle (the chosen start zone)
  current: 0, // index of the zone coming into view
  previous: 0, // the zone still on screen to the left of edgeX
  edgeX: -1e9, // world x where the current zone begins
};

/** The umbrella bought in the shop: a bubble that blocks the first droppings of a run. */
// (unpaid: opened for the countdown but not yet taken from the stock; it is spent when the run really begins)
export const umbrella = { hits: 0, fx: null, unpaid: false };

/** The close-call combo (game/near-miss.js). */
export const nearMiss = {
  combo: 0, // close calls in the combo going on (0 when none)
  t: 0, // seconds left for the next close call to add to it
  best: 0, // longest combo of this run
  count: 0, // close calls this run
  lane: 0, // the lane the car was in last frame, to notice it changing
};

/** The road shield: for a few seconds nothing can hurt the car (powerups/car-powers.js). */
export const shield = { t: 0, fx: null, tickT: 0 };

/** The turbo (powerups/car-powers.js). */
export const turbo = {
  t: 0, // seconds left
  tickT: 0, // until the next warning tick in the last 2 seconds
  metres: 0, // fraction of a bonus metre carried over between frames
  gain: 0, // bonus points earned by this turbo, shown when it ends
  popupAt: 0, // game time before which no new "blown away" word pops up
};

/** Shared by the horn, the pop-up roof, the super magnet and the coffee break (powerups/). */
export const powerUps = {
  tickT: 0, // until the next warning tick when one is about to run out
  roofPopupAt: 0, // game time before which no new "+10" pops up
  hornRing: 0, // seconds left of the horn's sound rings
  coffeeT: 0, // seconds left of the coffee break
};

/** The horn button: one honk sends the birds away for a moment, then it has to recharge (powerups/horn.js). */
export const horn = {
  cd: 0, // seconds until it can be used again (0 = ready)
  cdT: 1, // how long the recharge that is running takes, for the button's fill
  scareT: 0, // seconds left in which no bird comes near and none drops
};

/** The zone boss on screen, if any, and the visit it belongs to (encounters/boss.js). */
export const bossFight = { boss: null, visit: "" };

/** The special road event in progress, if any (encounters/road-events.js). */
export const roadEvent = { current: null };

/** The passenger being picked up or carried, and how many were delivered this run (passengers/). */
export const taxi = { pax: { st: "none" }, delivered: 0 };

/** The guided first drive (game/tutorial.js). */
export const tutorial = {
  step: -1, // -1 when not in the tutorial
  t: 0, // seconds spent on the current step
  acc: 0, // step 0: distance steered so far; step 3: seconds until the next practice bird
  lastX: 0, // the car's x last frame
  mark: 0, // a counter's value when the step began (dodges or coins), to measure progress from
  seen: !!readText(KEYS.tutorial), // whether the tutorial has ever been finished or skipped
};

/**
 * The story chapter being played, if any (story/story.js): from its first scene to its end panel. While a chapter is
 * on, the run is the chapter's (its zone, windscreens and music; no dares, no bet, no record).
 */
export const story = {
  chapter: null, // the chapter (story/chapters.js), or null outside the story mode
  phase: "", // "intro" (the scene before) | "run" | "won" (braking after the goal) | "outro" | "end" | "lost"
  waitT: 0, // seconds until the next phase, while one waits ("won")
  got: 0, // maritozzi delivered towards the goal, counting the ones saved at a fountain
  saved: 0, // the maritozzi kept by the fountain's save, for a try after a lost run
  base: 0, // the maritozzi this run started with (what was saved when it began)
  treatAt: 0, // the distance at which the chapter lays its next maritozzo
  beat: 0, // the next of the chapter's beats (story/chapters.js) to come
  fountain: null, // the nasone of the save point, while it is on the road: world/nasone.js's, with its lines
  fountainDue: null, // the save point waiting to come: { at (distance), lines }
  sign: null, // the billboard of a "sign" beat: { wx (world x), keys }
  result: null, // a won chapter's coins, for its end panel: { won, earned, reward }
  theme: null, // the story's music outside a run (audio/menu-music.js): a theme of STORY_TUNES, or null
};

/**
 * The guide card on screen, if any (ui/guide-card.js): a first-time hint (game/hints.js), while which the run
 * stands still, or a lesson of the guided first drive (game/tutorial.js), while which it goes on.
 */
export const hint = {
  id: null, // the hint showing (the run stands still), or null
  live: false, // a lesson card is showing (the run goes on)
  shownAt: 0, // performance.now() when it appeared (a tap in the first moment does not close it)
  nextAt: 0, // game time before which no new hint comes up, so two never follow each other at once
  x: 0, // where the arrow points, in frame pixels (no arrow when x is null)
  y: 0,
  demo: -1, // the debug menu's "show them all": the index of the card being shown, -1 otherwise
};

/**
 * The player's vehicle on the road. Which vehicle it is comes from save.car (vehicles/vehicles.js).
 *  x, tx    position and the position being steered towards
 *  ftx      where the finger wants the car (null when no touch is steering): tx moves towards it no faster
 *           than a held arrow key would move it, so touch and keyboard drive at the same speed
 *  lane     0 = near lane, 1 = far lane; lf follows it smoothly while changing lane
 *  splats   what is stuck to the windscreen: { dx, dy, big } or { crack: 1, dx, dy }
 *  wheel    wheel rotation
 *  hop      seconds left of a hop over a pothole
 */
export const player = { x: W / 2, tx: W / 2, ftx: null, splats: [], wheel: 0, lane: 0, lf: 0, hop: 0 };

/**
 * Starts a pixelfx effect and keeps it running until it is done.
 * @param mod    the effect module (for example the collect-burst)
 * @param o      its options (x, y, palette, seed...)
 * @param layer  "top" draws over everything, "world" under the traffic, "hud" in the HUD's centre column (render/hud.js)
 * @param rx     a world x to pin the effect to, so it scrolls away with the road
 */
export function addFx(mod, o, layer = "top", rx = null) {
  const fx = createFx(mod, o);
  // reduce motion (data/settings.js): no confetti, no lightning flashes
  const tags = mod.meta?.tags;
  if (settings.reduceMotion && tags && (tags.includes("celebration") || tags.includes("lightning"))) return fx;
  world.effects.push({ fx, layer, rx });
  return fx;
}
