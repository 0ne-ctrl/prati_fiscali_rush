// The gearbox behind the engine sounds: gears spread over the game's speeds, kick-down on a swerve, CVTs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ENGINES } from "../src/audio/engine.js";
import { Gearbox, KICK_COOLDOWN } from "../src/audio/gearbox.js";
import { cruiseSpeed } from "../src/game/difficulty.js";

const KMH = 0.42; // km/h per game pixel/second, as in engine.js
const geared = Object.keys(ENGINES).filter((id) => ENGINES[id].gears);

// drives a run of `seconds` at the normal cruise speed ramp; steer(t) gives the lateral speed (0..1)
function run(id, seconds, steer = () => 0) {
  const box = new Gearbox(ENGINES[id]);
  let speed = 90,
    m = 0;
  const shifts = [];
  for (let t = 0; t < seconds; t += 0.025) {
    speed += (cruiseSpeed(m) - speed) * 0.075;
    m += (speed * 0.025) / 10;
    const g = box.update(0.025, speed * KMH, 0.4, { steer: steer(t) });
    if (g.shift) shifts.push({ t, m, shift: g.shift, gear: box.engaged, rpm: g.rpm });
    assert.ok(g.rpm >= ENGINES[id].idle && g.rpm <= ENGINES[id].max, `${id}: rpm ${g.rpm} out of range`);
  }
  return shifts;
}

test("every geared vehicle changes up during the warm-up of a run, not only at the start", () => {
  for (const id of geared) {
    const ups = run(id, 120).filter((s) => s.shift === "up");
    assert.ok(ups.filter((s) => s.m > 300).length >= 2, `${id}: only ${ups.length} changes up`);
  }
});

test("at the top cruise speed the cars are not in first gear and not over the rev limit", () => {
  for (const id of geared) {
    const box = new Gearbox(ENGINES[id]);
    for (let i = 0; i < 400; i++) box.update(0.025, 235 * KMH, 0.4);
    assert.ok(box.engaged >= 3, `${id}: gear ${box.engaged + 1}`);
    assert.ok(box.rpmIn(box.engaged, 235 * KMH) < ENGINES[id].max * 0.85);
  }
});

test("a swerve kicks down a gear and it changes back up once the road is straight", () => {
  for (const id of geared) {
    const shifts = run(id, 120, (t) => (t > 100 && t < 100.4 ? 1 : 0)).filter((s) => s.t > 99);
    assert.equal(shifts[0].shift, "down", id);
    assert.equal(shifts[1].shift, "up", id);
    assert.ok(shifts[1].t - shifts[0].t < 2.5, `${id}: stayed down too long`);
  }
});

test("constant weaving does not shift more than the cooldown allows", () => {
  const downs = run("red", 120, (t) => (t % 1.6 < 0.5 ? 1 : 0)).filter((s) => s.shift === "down" && s.t > 60);
  assert.ok(downs.length <= Math.ceil(60 / KICK_COOLDOWN) + 1, `${downs.length} kick-downs in a minute`);
  assert.ok(downs.length >= 5);
});

test("standing still or counting down idles in neutral", () => {
  const box = new Gearbox(ENGINES.jeep);
  for (let i = 0; i < 200; i++) box.update(0.025, 90, 0.4);
  const g = box.update(0.025, 90, 0.4, { idle: true });
  assert.equal(g.rpm, ENGINES.jeep.idle);
  assert.equal(box.engaged, 0);
});

test("CVT vehicles never change gear and keep the revs up once moving", () => {
  for (const id of ["scoot", "maxi", "micro"]) {
    const shifts = run(id, 60, (t) => (t % 3 < 0.5 ? 1 : 0));
    assert.equal(shifts.length, 0, id);
    const g = new Gearbox(ENGINES[id]).update(0.025, 60, 0.4);
    assert.ok(g.rpm >= ENGINES[id].eng * 0.8, id);
  }
});
