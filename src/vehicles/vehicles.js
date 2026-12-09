// The vehicles the player can drive. hw is half the width droppings can hit, h the height of
// the roof, steer how quickly it responds, lives the windscreens it adds or takes away, coins its multiplier on
// the coins earned. Two-wheelers are narrow and quick but have no glass, so they take one splat fewer.
import { save } from "../data/save.js";
import { drawGuzzi, drawMaxi, drawScoot } from "./bikes.js";
import { drawCabrio, drawJeep, drawMicro, drawRed } from "./cars.js";

// the cars: hw is half the width that droppings hit, h the height of the roof
export const CARS = {
  red: { cost: 0, hw: 19, h: 26, steer: 1, lives: 0, coins: 1, draw: drawRed },
  jeep: { cost: 0, hw: 21, h: 31, steer: 0.85, lives: 1, coins: 0.85, draw: drawJeep },
  // each one a trade-off (measured with a dodging bot): the micro lasts longest (so it costs more than it used to),
  // the cabrio and the bikes pay more but last less, the jeep lasts longer but pays less. The cabrio used to beat the
  // red car at everything: now it is as wide as it looks (hw 18 was narrower than the red car) and pays +35%.
  micro: { cost: 1200, hw: 14, h: 28, steer: 1.25, lives: 0, coins: 1, draw: drawMicro },
  cabrio: { cost: 1600, hw: 20, h: 23, steer: 1.15, lives: 0, coins: 1.35, draw: drawCabrio },
  // two-wheelers: narrow and quick to steer, but no glass, so one splat fewer (on the rider's helmet).
  // lamp: where the single headlight sits, from the centre and the road, for its beam at night
  scoot: { cost: 600, hw: 11, h: 38, steer: 1.9, lives: -1, coins: 1, bike: 1, lamp: [15, -26], draw: drawScoot },
  maxi: { cost: 1000, hw: 13, h: 37, steer: 1.6, lives: -1, coins: 1.25, bike: 1, lamp: [16, -14], draw: drawMaxi },
  guzzi: {
    cost: 2000,
    hw: 13,
    h: 38,
    steer: 1.75,
    lives: -1,
    coins: 1.3,
    bike: 1,
    lamp: [15, -21],
    offroad: 1,
    draw: drawGuzzi,
  },
};
if (!CARS[save.car]) save.car = "red";
export const playerCar = () => CARS[save.car];
