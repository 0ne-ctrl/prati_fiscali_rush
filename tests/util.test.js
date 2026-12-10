// The small shared helpers of core/util.js.
import assert from "node:assert/strict";
import { test } from "node:test";
import { clamp, keepIf, lerp, randomLane, randomSeed } from "../src/core/util.js";

test("randomSeed gives whole numbers below its limit (99 unless told otherwise)", () => {
  for (let i = 0; i < 500; i++) {
    const a = randomSeed(),
      b = randomSeed(999);
    assert.ok(Number.isInteger(a) && a >= 0 && a < 99);
    assert.ok(Number.isInteger(b) && b >= 0 && b < 999);
  }
});

test("randomLane gives both lanes and nothing else", () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) seen.add(randomLane());
  assert.deepEqual([...seen].sort(), [0, 1]);
});

test("keepIf filters in place and keeps the order", () => {
  const a = [1, 2, 3, 4, 5, 6];
  assert.equal(
    keepIf(a, (n) => n % 2 === 0),
    a,
  );
  assert.deepEqual(a, [2, 4, 6]);
});

test("clamp and lerp", () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(clamp(-1, 0, 3), 0);
  assert.equal(clamp(2, 0, 3), 2);
  assert.equal(lerp(10, 20, 0.25), 12.5);
});
