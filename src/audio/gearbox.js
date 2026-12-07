// The gearbox behind the engine sound: turns the game's speed (km/h), the throttle and the player's steering into
// engine rpm, and says when a gear change happens so engine.js can play it (a dip and a drop in revs going up, a
// throttle blip going down).
//
// The game's speed only climbs slowly during a run, so a gearbox that only followed the speed would sit in top gear
// for minutes. Two things keep it busy, like a driver weaving through Roman traffic:
//   - the ratios are spread over the speeds the game really uses (about 35 to 115 km/h, more with the turbo), so the
//     warm-up of a run goes up through the box and traffic lights take it down and back up again;
//   - kick-down: dashing ahead or changing lane drops a gear (revs jump, the engine pulls), and once the driving
//     calms down it changes back up. A cooldown stops it from hunting on every little correction.
// Vehicles without gears (E.gears missing: the scooters and the microcar) are CVTs: the revs jump when the clutch
// engages and then the variator holds them while the speed rises.
// Pure logic, no Web Audio: tests/gearbox.test.js drives it directly.

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;

/** Seconds a gear is held at least before the next ordinary change (no hunting up and down). */
export const MIN_HOLD = 0.6;
/** Seconds between two kick-downs. */
export const KICK_COOLDOWN = 4;
/** How long the lower gear is kept after a swerve, in seconds, once the steering has stopped. */
export const KICK_HOLD = 0.9;
/** Lateral speed (fraction of the vehicle's top steering speed) that counts as a swerve. */
export const KICK_STEER = 0.55;

export class Gearbox {
  /** @param E engine description from ENGINES (engine.js): idle, max, up, gears (km/h per 1000 rpm), eng */
  constructor(E) {
    this.E = E;
    this.reset();
  }
  reset() {
    this.gear = 0; // the gear the speed asks for
    this.kick = 0; // seconds left with one gear lower (kick-down)
    this.cool = 0; // seconds until another kick-down is allowed
    this.hold = 0; // seconds until another ordinary change is allowed
    this.steerT = 0; // how long the player has been swerving
    this.engaged = this.gear; // the gear actually in (gear minus kick-down)
  }
  /** Rpm in gear g at kmh. */
  rpmIn(g, kmh) {
    return (kmh * 1000) / this.E.gears[g];
  }
  /** Rpm above which it changes up, for a throttle 0..1 (short-shifts when cruising, revs out when pushing). */
  upAt(thr) {
    const E = this.E;
    return E.max * lerp(E.up * 0.8, Math.min(0.94, E.up * 1.25), thr);
  }
  /** Rpm below which it changes down. */
  downAt() {
    return this.E.max * this.E.up * 0.42;
  }
  /**
   * One step.
   * @param dt      seconds
   * @param kmh     road speed
   * @param thr     throttle 0..1
   * @param o       { idle: true at a standstill / countdown, steer: lateral speed as a fraction of the max (0..1) }
   * @returns       { rpm, shift: "up" | "down" | null, thr } (thr: the throttle after a kick-down floors it)
   */
  update(dt, kmh, thr, o = {}) {
    const E = this.E;
    if (o.idle || kmh < 1.5) {
      this.gear = this.engaged = 0;
      this.kick = this.steerT = 0;
      return { rpm: E.idle, shift: null, thr };
    }
    if (!E.gears) return { rpm: this.cvt(kmh, thr), shift: null, thr };
    const G = E.gears,
      top = G.length - 1;
    this.hold -= dt;
    this.cool -= dt;
    // the gear the speed asks for, with hysteresis and a minimum hold
    if (this.hold <= 0) {
      if (this.gear < top && this.rpmIn(this.gear, kmh) > this.upAt(thr)) {
        this.gear++;
        this.hold = MIN_HOLD;
      } else if (this.gear > 0 && this.rpmIn(this.gear, kmh) < this.downAt()) {
        this.gear--;
        this.hold = MIN_HOLD;
      }
    }
    // kick-down on a swerve: only if the lower gear has room to rev, and not right after another one
    const steer = o.steer || 0;
    this.steerT = steer > KICK_STEER ? this.steerT + dt : 0;
    if (this.steerT > 0.12 && this.kick <= 0 && this.cool <= 0 && this.gear > 0) {
      if (this.rpmIn(this.gear - 1, kmh) < E.max * 0.86) {
        this.kick = KICK_HOLD;
        this.cool = KICK_COOLDOWN;
      }
    }
    if (this.kick > 0) {
      if (steer > KICK_STEER * 0.6) this.kick = Math.max(this.kick, KICK_HOLD * 0.5);
      this.kick -= dt;
      thr = Math.max(thr, 0.9);
    }
    const want = Math.max(0, this.gear - (this.kick > 0 ? 1 : 0));
    let shift = null;
    if (want !== this.engaged) {
      shift = want > this.engaged ? "up" : "down";
      this.engaged = want;
    }
    // first gear at walking pace: the clutch slips, so the revs never fall under idle
    const rpm = clamp(Math.max(this.rpmIn(this.engaged, kmh), E.idle * (1 + 0.4 * thr)), E.idle, E.max);
    return { rpm, shift, thr };
  }
  /** CVT: the clutch engages at E.eng, then the variator holds the revs and lets them climb slowly. */
  cvt(kmh, thr) {
    const E = this.E,
      k = clamp(kmh / 70, 0, 1);
    return Math.min(E.max, lerp(E.eng, E.max, Math.pow(k, 0.7)) * (0.82 + 0.18 * thr));
  }
}
