// The event alerts: the small sign that flips up in the street plaque's place to say what is coming and cannot be
// seen yet ("LAVORI TRA 60 M", "ER VIGILE AVANTI"...), every time, long after the first-time hint card has explained
// it (game/alerts.js shows them, game/alert-watch.js notices most of what they announce). This module has no game
// rules and no DOM, so the tests can load it and measure every label.
//
// Each alert: pri (the higher wins when several want the sign at once), col (the colour of its icon tile; danger
// ones also write their words in it, and wait longer for their turn), icon (a 7x7 picture of ICONS), key (its words
// in i18n/strings.js), hint (the first-time hint that explains the same thing: while that card has still to come,
// the card says it and the sign keeps quiet), ttl (seconds on screen), perRun (shown at most this many times a run),
// quiet (taken without a sign: the thing is plain to see; the module's old banner stays away too).
//
// The words follow one rule: "TRA 60 M" / "AVANTI" for what is coming, "!" only for a danger that is on you now (the
// gull), "?" for a choice, nothing else. A pickup on the road gets no sign: it is already there to see.
export const ALERTS = {
  // the encounters ahead (encounters/index.js says how far); the label is followed by "TRA 60 M" (the boss's name
  // is left to its banner and to the HUD's line, which come a moment later)
  boss: { pri: 9, col: "#ff5a4a", icon: "skull", key: "al_boss", hint: "boss", ttl: 2.4, danger: 1 },
  derby: { pri: 8, col: "#ffb020", icon: "flag", key: "et_derby", hint: "derby", ttl: 2.4, danger: 1 },
  strike: { pri: 8, col: "#ff8a7a", icon: "sign", key: "et_strike", hint: "strike", ttl: 2.4, danger: 1 },
  market: { pri: 8, col: "#a8ffb0", icon: "apple", key: "et_market", hint: "market", ttl: 2.4, danger: 1 },
  works: { pri: 8, col: "#ffc048", icon: "cone", key: "et_works", hint: "works", ttl: 2.4, danger: 1 },
  carfree: { pri: 8, col: "#a8ffb0", icon: "bike", key: "et_carfree", hint: "carfree", ttl: 2.4, danger: 1 },
  // the ones that come for you
  gull: { pri: 7, col: "#ffe066", icon: "gull", key: "gt_pop", hint: "gullThief", danger: 1 },
  vigile: { pri: 7, col: "#8ad0ff", icon: "cop", key: "al_vigile", hint: "vigile", danger: 1 },
  // passengers waiting at a stop ahead (the quirky ones by name)
  pax: { pri: 5, col: "#ffe066", icon: "pax", key: "al_pax", hint: "paxWait" },
  paxInfl: { pri: 5, col: "#ff5ab4", icon: "pax", key: "al_paxInfl", hint: "paxWait" },
  paxPol: { pri: 5, col: "#8ad0ff", icon: "pax", key: "al_paxPol", hint: "paxWait" },
  paxPil: { pri: 5, col: "#e8c890", icon: "pax", key: "al_paxPil", hint: "paxWait" },
  // ways to clean up coming (the car wash also mends the glass; the nasone only while there is something to clean)
  wash: { pri: 4, col: "#a8dcf4", icon: "bubbles", key: "al_wash", hint: "wash" },
  nasone: { pri: 3, col: "#a8dcf4", icon: "drop", key: "al_nasone", hint: "nasone" },
  // standing at a red that could be run (encounters/red-run.js): the first two of a run, until one is run
  redRun: { pri: 2, col: "#ff8a4a", icon: "light", key: "al_redRun", hint: "redRun", perRun: 2 },
  // the weather turning: plain to see (the sky goes grey), so no sign
  rain: { pri: 1, col: "#bcd8ff", icon: "cloud", key: "rain", hint: "rain", quiet: 1 },
};
export const ALERT_IDS = Object.keys(ALERTS);
/** Seconds an alert stays up unless it says otherwise. */
export const ALERT_TTL = 2.2;

/** The words of alert `id` (without the distance some of them add), through the game's tr(). */
export const alertLabel = (tr, id) => tr(ALERTS[id].key) || id;

/**
 * The icons, 7x7, one string per row: "." is the tile showing through, k ink, w white, r red, y yellow, g green,
 * b blue.
 */
export const ICONS = {
  skull: [".wwwww.", "wwwwwww", "wkkwkkw", "wkkwkkw", "wwwkwww", ".wwwww.", ".w.w.w."],
  flag: ["krrrbbb", "krrrbbb", "krrrbbb", "krrrbbb", "k......", "k......", "k......"],
  sign: ["kkkkkkk", "kwwwwwk", "kwkkkwk", "kwwwwwk", "kkkkkkk", "...k...", "...k..."],
  apple: ["...k...", "...kg..", ".rrkrr.", "rrrrrwr", "rrrrrrr", "rrrrrrr", ".rr.rr."],
  cone: ["...k...", "..krk..", "..kwk..", ".krrrk.", ".kwwwk.", "krrrrrk", "kkkkkkk"],
  bike: ["....kk.", "..kkk..", "...kk..", ".kkk.kk", "k.kk.k.", "k..kk..", ".kk..kk"],
  gull: [".kkk...", "kwwwk..", "kwkwwkk", "kwwwwrk", "kwwwkkk", "kwwwk..", ".kkkk.."],
  cop: ["..kkk..", ".kwwwk.", "kwwywwk", "kwwwwwk", "kkkkkkk", ".kkkkk.", "......."],
  pax: ["..kkk..", "..kwk..", "..kkk..", ".kkkkk.", "k.kkk.k", "..k.k..", "..k.k.."],
  light: ["..kkk..", "..krk..", "..kkk..", "..kyk..", "..kkk..", "..kgk..", "..kkk.."],
  bubbles: ["....kk.", "...kwwk", "kk.kwwk", "kwk.kk.", "kwk.kk.", ".k.kwwk", "....kk."],
  drop: ["...k...", "..kwk..", "..kwk..", ".kwwbk.", ".kwwbk.", ".kwbbk.", "..kkk.."],
  cloud: ["..kkk..", ".kwwwk.", "kwwwwwk", "kkkkkkk", ".b.b.b.", "b.b.b..", "......."],
};
export const ICON_COLOURS = {
  k: "#1a1214",
  w: "#fff4dc",
  r: "#d6282a",
  y: "#ffd860",
  g: "#3a9a3a",
  b: "#2a6ad0",
};
