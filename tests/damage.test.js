// Collision and damage: a dropping that falls onto the car costs a windscreen (unless something protects it), one
// that lands on the road counts as dodged. The game modules expect a browser, so a do-nothing stand-in for the DOM is
// installed before they load: every element, context and API call accepts anything and returns another stand-in.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const stub = new Proxy(function () {}, {
  get: (t, k) =>
    k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : k === "then" ? undefined : stub,
  set: () => true,
  apply: () => stub,
  construct: () => stub,
});
const store = new Map();
Object.assign(globalThis, {
  window: globalThis,
  document: stub,
  localStorage: {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  matchMedia: () => stub,
  addEventListener: () => {},
  removeEventListener: () => {},
  requestAnimationFrame: () => 0,
  innerWidth: 393,
  innerHeight: 851,
  devicePixelRatio: 1,
  location: { search: "", hash: "", protocol: "file:", pathname: "/" },
  ImageData: class {
    constructor(w, h) {
      this.data = new Uint8ClampedArray(w * h * 4);
    }
  },
});
if (!globalThis.navigator) globalThis.navigator = {};

const { droppingHitsCar } = await import("../src/game/damage.js");
const { updateDroppings } = await import("../src/entities/droppings.js");
const { game, player, run, shield, umbrella, world } = await import("../src/game/state.js");
const { Y, playerLane } = await import("../src/game/layout.js");
const { debug } = await import("../src/debug/debug-menu.js");
(await import("../src/game/progress-setup.js")).initProgress();

beforeEach(() => {
  debug.god = false;
  game.screen = "play";
  run.lives = 3;
  run.invulnT = 0;
  run.streak = 0;
  run.dodged = 0;
  shield.t = 0;
  umbrella.hits = 0;
  player.splats = [];
  world.droppings = [];
  world.effects = [];
});
const dropping = (o) => ({ x: player.x, y: Y.carTop + 2, vx: 0, vy: 0, lane: playerLane(), gy: Y.car, ...o });

test("a dropping that hits the car costs one windscreen and sticks to the glass", () => {
  droppingHitsCar(dropping());
  assert.equal(run.lives, 2);
  assert.equal(player.splats.length, 1);
  assert.ok(run.invulnT > 0, "a moment of grace follows a hit");
  droppingHitsCar(dropping());
  assert.equal(run.lives, 2, "nothing more during the grace");
});

test("the shield takes the hit", () => {
  shield.t = 3;
  droppingHitsCar(dropping());
  assert.equal(run.lives, 3);
  assert.equal(player.splats.length, 0);
});

test("falling onto the car in its own lane is a hit; landing in the other lane is a dodge", () => {
  world.droppings.push(dropping({ y: Y.carTop - 1, vy: 60 }));
  updateDroppings(1 / 40, true);
  assert.equal(run.lives, 2);
  assert.equal(world.droppings.length, 0);

  const other = playerLane() ? 0 : 1;
  world.droppings.push(dropping({ lane: other, y: 100, gy: 101, vy: 200 }));
  updateDroppings(1 / 40, true);
  assert.equal(run.lives, 2);
  assert.equal(run.dodged, 1);
  assert.equal(world.droppings.length, 0);
});
