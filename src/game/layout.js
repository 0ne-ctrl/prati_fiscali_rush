// Where things are on screen, measured up from the bottom of the frame (whose height depends on
// the phone): the pavement, the two lanes, and the player's car.
import { view } from "../core/screen.js";
import { save } from "../data/save.js";
import { player } from "./state.js";
import { CARS } from "../vehicles/vehicles.js";

// layout (from the bottom)
export const Y = {
  get base() {
    return view.H - 104;
  },
  get road() {
    return view.H - 86;
  },
  get front() {
    return view.H - 16;
  },
  get dash() {
    return view.H - 52;
  },
  get car() {
    return Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * player.lf);
  },
  get carTop() {
    return this.car - CARS[save.car].h;
  },
};

export const laneBase = (l) => (l ? view.H - 55 : view.H - 22);
export const landY = (l) => laneBase(l) - 4;
export const playerLane = () => (player.lf >= 0.5 ? 1 : 0);
