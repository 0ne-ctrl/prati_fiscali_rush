// The four zones repeat in a cycle; these helpers say where a distance falls.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ZONES, ZONE_CYCLE, locateOnLap, zoneStart } from "../src/world/zone-map.js";

const zoneIndexAt = (m) => locateOnLap(m)[0];

test("four zones, 4,600 m for a full lap of Rome", () => {
  assert.deepEqual(
    ZONES.map((z) => z.id),
    ["monte", "tevere", "venezia", "fori"],
  );
  assert.equal(ZONE_CYCLE, 4600);
  assert.deepEqual([0, 1, 2, 3].map(zoneStart), [0, 1300, 2400, 3500]);
});

test("a distance falls in the right zone, lap after lap", () => {
  assert.equal(zoneIndexAt(0), 0);
  assert.equal(zoneIndexAt(1299), 0);
  assert.equal(zoneIndexAt(1300), 1);
  assert.equal(zoneIndexAt(3500), 3);
  assert.equal(zoneIndexAt(4599), 3);
  assert.equal(zoneIndexAt(4600), 0);
  assert.equal(zoneIndexAt(4600 * 3 + 2500), 2);
});

test("locateOnLap also says how far into the zone the distance is", () => {
  const [index, into] = locateOnLap(4600 + 1350);
  assert.equal(index, 1);
  assert.equal(into, 50);
});
