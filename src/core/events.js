// Announcements between features. Bosses, road events and power-ups say what happened with a DOM CustomEvent on
// document, and whoever cares listens (see game/progress-setup.js: missions, trophies, statistics, vibration).
// This keeps those features from having to know about each other.
//   "pfr:boss"   detail { id, ph: "start" | "win", perfect }
//   "pfr:event"  detail { k: "derby" | "strike" | "market", ph: "start" | "end", clean }
//   "pfr:power"  detail { k: "horn" | "roof" | "magnet" | "caffe" }
//   "pfr:alert"  detail { id, pri, danger }: an event alert's pill has just come on screen (game/alerts.js; ids in
//                data/alerts.js): a sound or a vibration can go with it
export function emitGameEvent(type, detail) {
  try {
    document.dispatchEvent(new CustomEvent("pfr:" + type, { detail }));
  } catch {
    // very old browsers without CustomEvent: the game still plays, only the listeners miss out
  }
}
