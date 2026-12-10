// The event alerts: the small pills under the HUD that say what is coming ("LAVORI TRA 60 M", "ER VIGILE AVANTI",
// "SCUDO"...), every time, long after the first-time hint card has explained it (game/alerts.js shows them,
// game/alert-watch.js notices most of what they announce). This module has no game rules and no DOM, so the tests
// can load it and measure every label.
//
// Each alert: pri (the higher wins when several want the screen at once), col (the colour of its icon tile; danger
// ones also write their words in it), icon (a 7x7 picture of ICONS), key (its words in i18n/strings.js; up: the
// words are a hint card's title, shown in capitals), hint (the first-time hint that explains the same thing: while
// that card has still to come, the card says it and the pill keeps quiet), ttl (seconds on screen).
export const ALERTS = {
  // the encounters ahead (encounters/index.js says how far); the label is followed by "IN 60 M" or the boss's name
  boss: { pri: 9, col: "#ff5a4a", icon: "skull", key: "al_boss", hint: "boss", ttl: 2.4, danger: 1 },
  derby: { pri: 8, col: "#ffb020", icon: "flag", key: "et_derby", hint: "derby", danger: 1 },
  strike: { pri: 8, col: "#ff8a7a", icon: "sign", key: "et_strike", hint: "strike", danger: 1 },
  market: { pri: 8, col: "#a8ffb0", icon: "apple", key: "et_market", hint: "market", danger: 1 },
  works: { pri: 8, col: "#ffc048", icon: "cone", key: "et_works", hint: "works", danger: 1 },
  carfree: { pri: 8, col: "#a8ffb0", icon: "bike", key: "et_carfree", hint: "carfree", danger: 1 },
  // the ones that come for you
  gull: { pri: 7, col: "#ffe066", icon: "gull", key: "gt_pop", hint: "gullThief", danger: 1 },
  vigile: { pri: 7, col: "#8ad0ff", icon: "cop", key: "al_vigile", hint: "vigile", danger: 1 },
  // passengers waiting at a stop ahead (the quirky ones by name)
  pax: { pri: 5, col: "#ffe066", icon: "pax", key: "px_wait", hint: "paxWait" },
  paxInfl: { pri: 5, col: "#ff5ab4", icon: "pax", key: "al_paxInfl", hint: "paxWait" },
  paxPol: { pri: 5, col: "#8ad0ff", icon: "pax", key: "al_paxPol", hint: "paxWait" },
  paxPil: { pri: 5, col: "#e8c890", icon: "pax", key: "al_paxPil", hint: "paxWait" },
  // pickups coming on screen
  scudo: { pri: 4, col: "#ffd860", icon: "shield", key: "h_scudoT", up: 1, hint: "scudo" },
  turbo: { pri: 4, col: "#ffa830", icon: "moka", key: "h_turboT", up: 1, hint: "turbo" },
  horn: { pri: 4, col: "#7ad03a", icon: "horn", key: "h_hornT", up: 1, hint: "horn" },
  roof: { pri: 4, col: "#f0607a", icon: "brolly", key: "h_roofT", up: 1, hint: "roof" },
  magnet: { pri: 4, col: "#ff4a3a", icon: "magnet", key: "h_magnetT", up: 1, hint: "magnet" },
  cornetto: { pri: 4, col: "#ffd860", icon: "bun", key: "h_cornettoT", up: 1, hint: "cornetto" },
  sticker: { pri: 4, col: "#c8a8ff", icon: "card", key: "al_sticker", hint: "sticker" },
  // standing at a red that could be run (encounters/red-run.js)
  redRun: { pri: 3, col: "#ff8a4a", icon: "light", key: "al_redRun", hint: "redRun" },
  // ways to clean up, while there is something to clean
  wash: { pri: 3, col: "#a8dcf4", icon: "bubbles", key: "washPop", hint: "wash" },
  nasone: { pri: 2, col: "#a8dcf4", icon: "drop", key: "al_nasone", hint: "nasone" },
  sponge: { pri: 2, col: "#ffe066", icon: "sponge", key: "h_spongeT", up: 1, hint: "sponge" },
  // the weather turning
  rain: { pri: 1, col: "#bcd8ff", icon: "cloud", key: "rain", hint: "rain" },
};
export const ALERT_IDS = Object.keys(ALERTS);
/** Seconds an alert stays up unless it says otherwise. */
export const ALERT_TTL = 2;

/** The words of alert `id` (without the distance or name some of them add), through the game's tr(). */
export const alertLabel = (tr, id) => {
  const a = ALERTS[id],
    s = tr(a.key) || id;
  return a.up ? s.toUpperCase() : s;
};

/**
 * The icons, 7x7, one string per row: "." is the tile showing through, k ink, w white, r red, y yellow, g green,
 * b blue, p pastry brown.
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
  shield: ["kkkkkkk", "kwwwwwk", "kwwywwk", "kwyyywk", ".kwywk.", "..kwk..", "...k..."],
  moka: ["...k...", ".kkkkk.", "kkwwwk.", "k.kwk..", "..kkk..", ".kwwwk.", ".kkkkk."],
  horn: ["......k", "....kkk", "kkkkwwk", "kkkkwwk", "....kkk", "......k", "......."],
  brolly: ["..kkk..", ".kwwwk.", "kwwwwwk", "kkkkkkk", "...k...", "...k...", "..kk..."],
  magnet: ["kwk.kwk", "kwk.kwk", "kkk.kkk", "kkk.kkk", "kkkkkkk", ".kkkkk.", "..kkk.."],
  bun: [".......", ".kkkkk.", "kpppppk", "kwwwwwk", "kpppppk", ".kkkkk.", "......."],
  card: [".kkkkk.", ".kwwwk.", ".kwrwk.", ".krrrk.", ".kwwwk.", ".kwwwk.", ".kkkkk."],
  light: ["..kkk..", "..krk..", "..kkk..", "..kyk..", "..kkk..", "..kgk..", "..kkk.."],
  bubbles: ["....kk.", "...kwwk", "kk.kwwk", "kwk.kk.", "kwk.kk.", ".k.kwwk", "....kk."],
  drop: ["...k...", "..kwk..", "..kwk..", ".kwwbk.", ".kwwbk.", ".kwbbk.", "..kkk.."],
  sponge: [".......", "kkkkkkk", "kyyyyyk", "kykyyyk", "kyyykyk", "kkkkkkk", "......."],
  cloud: ["..kkk..", ".kwwwk.", "kwwwwwk", "kkkkkkk", ".b.b.b.", "b.b.b..", "......."],
};
export const ICON_COLOURS = {
  k: "#1a1214",
  w: "#fff4dc",
  r: "#d6282a",
  y: "#ffd860",
  g: "#3a9a3a",
  b: "#2a6ad0",
  p: "#b8783a",
};
