// Prati Fiscali Rush: player progress. Daily missions, trophies and lifetime statistics.
// Kept apart from game.js: the game calls PROG.ev("...") when something happens, PROG.tick(dt) every frame,
// PROG.runStart() / PROG.runEnd() around a run; everything else (counting, saving, the Progress screen,
// rewards, its own Italian and English text) lives here. Saved in localStorage "piccioni-progress".
// The medals are drawn with pixelfx, like everything else in the game.
import { createFrame, composite, painterFor } from "../third_party/pixelfx/src/core/index.js";

const KEY = "piccioni-progress";
const $ = (id) => document.getElementById(id);

// ---------- text
const TXP = {
  it: {
    prog: "Progressi",
    tabM: "Missioni",
    tabT: "Trofei",
    tabS: "Statistiche",
    mHead: "Missioni di oggi",
    mHint: "Si rinnovano ogni giorno a mezzanotte. Le monete arrivano subito.",
    mAll: "Completale tutte e tre: +{n} monete",
    mAllDone: "Tutte completate! Bonus +{n} preso",
    mReroll: "Cambia",
    mRerollHint: "Puoi cambiare una missione al giorno.",
    mNew: "Nuove missioni tra {t}",
    mDone: "Fatta!",
    inRun: "in una corsa",
    today: "oggi",
    best: "migliore di oggi",
    dayStreak: "Giorni di fila con tutte le missioni: {n}",
    tier0: "Facile",
    tier1: "Media",
    tier2: "Difficile",
    m_dodge: "Schiva {n} cacche",
    m_dodgeR: "Schiva {n} cacche",
    m_dist: "Percorri {n}",
    m_distR: "Percorri {n}",
    m_coins: "Raccogli {n} monete",
    m_noHole: "Percorri {n} senza buche",
    m_clean: "Percorri {n} senza danni",
    m_zones: "Entra in {n} zone nuove",
    m_streak: "Fai una serie di {n} schivate",
    m_corn: "Mangia {n} maritozzi",
    m_wash: "Passa all'autolavaggio {n} volte",
    m_power: "Prendi {n} power-up",
    m_red: "Fermati a {n} semafori rossi",
    m_rain: "Guida {n} sotto la pioggia",
    m_night: "Guida {n} di notte",
    m_score: "Fai {n} punti",
    m_sponge: "Usa {n} spugne",
    m_zoneM: "Guida {n} a {z}",
    m_pax: "Porta a destinazione {n} passeggeri",
    m_boss: "Sconfiggi {n} boss",
    m_bossR: "Sconfiggi {n} boss",
    m_event: "Arriva alla fine di {n} eventi",
    tHead: "Trofei",
    tCount: "Trofei: {a} su {b}",
    tReward: "Premio: {n} monete",
    tLocked: "Da sbloccare",
    tierB: "Bronzo",
    tierS: "Argento",
    tierG: "Oro",
    tierX: "Speciale",
    next: "Prossimo: {n}",
    t_dodge: "Schivatore",
    td_dodge: "Cacche schivate in tutto",
    t_km: "Macinachilometri",
    td_km: "Distanza percorsa in tutto",
    t_run: "Maratoneta",
    td_run: "Distanza in una sola corsa",
    t_score: "Campione",
    td_score: "Punti in una sola corsa",
    t_streak: "Riflessi da gatto",
    td_streak: "Schivate di fila senza prenderne una",
    t_coins: "Tesoretto",
    td_coins: "Monete raccolte per strada",
    t_corn: "Colazione al bar",
    td_corn: "Maritozzi mangiati",
    t_runs: "Abituale",
    td_runs: "Corse giocate",
    t_clean: "Intoccabile",
    td_clean: "Metri senza danni in una corsa",
    t_wash: "Sempre lucida",
    td_wash: "Passaggi all'autolavaggio",
    t_power: "Potenziato",
    td_power: "Power-up presi",
    t_red: "Cittadino modello",
    td_red: "Semafori rossi rispettati",
    t_jump: "Saltabuche",
    td_jump: "Buche saltate",
    t_night: "Nottambulo",
    td_night: "Distanza guidata di notte",
    t_rain: "Ombrello? No grazie",
    td_rain: "Distanza guidata sotto la pioggia",
    t_daily: "Costanza",
    td_daily: "Giorni di fila con tutte le missioni",
    t_giro: "Giro di Roma",
    td_giro: "Tutte e quattro le zone in una sola corsa",
    t_tourist: "Turista",
    td_tourist: "Raggiungi i Fori Imperiali",
    t_garage: "Collezionista",
    td_garage: "Tutti i mezzi del garage",
    t_maxup: "Officina",
    td_maxup: "Tutti gli upgrade al massimo",
    t_lastglass: "All'ultimo vetro",
    td_lastglass: "Percorri 500 m con un solo vetro (o casco) rimasto",
    t_polish: "Splendente",
    td_polish: "Entra all'autolavaggio già pulito 5 volte",
    t_pax: "Tassista abusivo",
    td_pax: "Passeggeri portati a destinazione",
    t_boss: "Ammazzaboss",
    td_boss: "Boss sconfitti",
    t_events: "Ne ho viste tante",
    td_events: "Eventi speciali superati (derby, sciopero, mercato)",
    t_bossP: "Senza un graffio",
    td_bossP: "Sconfiggi un boss senza farti colpire",
    t_emperor: "Abbasso l'Imperatore",
    td_emperor: "Sconfiggi tutti e quattro i boss almeno una volta",
    t_roman: "Romano vero",
    td_roman: "Percorri 1500 m in una corsa in modalità Romano vero",
    sHead: "Statistiche",
    s_runs: "Corse",
    s_time: "Tempo alla guida",
    s_m: "Distanza totale",
    s_bestM: "Corsa più lunga",
    s_best: "Record di punti",
    s_dodged: "Cacche schivate",
    s_splat: "Cacche prese",
    s_crash: "Incidenti",
    s_hole: "Buche prese",
    s_jump: "Buche saltate",
    s_streak: "Serie migliore",
    s_coins: "Monete raccolte",
    s_earned: "Monete guadagnate",
    s_corn: "Maritozzi",
    s_pax: "Passeggeri portati",
    s_fare: "Incassi dai passeggeri",
    s_boss: "Boss sconfitti",
    s_bossP: "Boss senza un graffio",
    s_events: "Eventi superati",
    s_sponge: "Spugne",
    s_wash: "Autolavaggi",
    s_power: "Power-up",
    s_red: "Semafori rossi",
    s_night: "Di notte",
    s_rain: "Sotto la pioggia",
    s_favZ: "Zona preferita",
    s_favC: "Mezzo preferito",
    s_missions: "Missioni completate",
    s_troph: "Trofei",
    s_streakD: "Giorni di fila (record)",
    s_avg: "Media per corsa",
    s_zones: "Distanza per zona",
    none: "Nessuna",
    popM: "MISSIONE COMPIUTA! +{n}",
    popAll: "TUTTE LE MISSIONI! +{n}",
    popT: "TROFEO: {s}",
    oM: "Missione: {s} (+{n})",
    oAll: "Tutte le missioni di oggi! (+{n})",
    oT: "Trofeo {s} ({t}, +{n})",
    oLeft: "Missioni di oggi: {a}/3",
    oMore: "...e altri {n} premi: guarda in Progressi",
    back: "Indietro",
    dgProg: "Progressi",
    dg_m: "Completa {n}",
    dg_day: "Nuovo giorno",
    dg_troph: "Tutti i trofei",
    dg_reset: "Azzera progressi",
    dg_stats: "+ statistiche",
    dgHint: "Nuovo giorno sposta la data in avanti solo qui, per provare il cambio di missioni.",
  },
  en: {
    prog: "Progress",
    tabM: "Missions",
    tabT: "Trophies",
    tabS: "Stats",
    mHead: "Today's missions",
    mHint: "New ones every day at midnight. Coins are paid straight away.",
    mAll: "Complete all three: +{n} coins",
    mAllDone: "All done! +{n} bonus collected",
    mReroll: "Swap",
    mRerollHint: "You can swap one mission a day.",
    mNew: "New missions in {t}",
    mDone: "Done!",
    inRun: "in one run",
    today: "today",
    best: "today's best",
    dayStreak: "Days in a row with every mission: {n}",
    tier0: "Easy",
    tier1: "Medium",
    tier2: "Hard",
    m_dodge: "Dodge {n} droppings",
    m_dodgeR: "Dodge {n} droppings",
    m_dist: "Drive {n}",
    m_distR: "Drive {n}",
    m_coins: "Collect {n} coins",
    m_noHole: "Drive {n} without a pothole",
    m_clean: "Drive {n} without damage",
    m_zones: "Enter {n} new zones",
    m_streak: "Dodge {n} in a row",
    m_corn: "Eat {n} maritozzi",
    m_wash: "Go through the car wash {n} times",
    m_power: "Pick up {n} power-ups",
    m_red: "Stop at {n} red lights",
    m_rain: "Drive {n} in the rain",
    m_night: "Drive {n} at night",
    m_score: "Score {n} points",
    m_sponge: "Use {n} sponges",
    m_zoneM: "Drive {n} in {z}",
    m_pax: "Drop off {n} passengers",
    m_boss: "Beat {n} bosses",
    m_bossR: "Beat {n} bosses",
    m_event: "Reach the end of {n} events",
    tHead: "Trophies",
    tCount: "Trophies: {a} of {b}",
    tReward: "Reward: {n} coins",
    tLocked: "Locked",
    tierB: "Bronze",
    tierS: "Silver",
    tierG: "Gold",
    tierX: "Special",
    next: "Next: {n}",
    t_dodge: "Dodger",
    td_dodge: "Droppings dodged in total",
    t_km: "Road warrior",
    td_km: "Distance driven in total",
    t_run: "Marathon",
    td_run: "Distance in a single run",
    t_score: "Champion",
    td_score: "Points in a single run",
    t_streak: "Cat-like reflexes",
    td_streak: "Dodges in a row without a splat",
    t_coins: "Nest egg",
    td_coins: "Coins collected on the road",
    t_corn: "Breakfast at the bar",
    td_corn: "Maritozzi eaten",
    t_runs: "Regular",
    td_runs: "Runs played",
    t_clean: "Untouchable",
    td_clean: "Metres without damage in one run",
    t_wash: "Always shiny",
    td_wash: "Trips through the car wash",
    t_power: "Powered up",
    td_power: "Power-ups picked up",
    t_red: "Model citizen",
    td_red: "Red lights respected",
    t_jump: "Pothole jumper",
    td_jump: "Potholes jumped",
    t_night: "Night owl",
    td_night: "Distance driven at night",
    t_rain: "Umbrella? No thanks",
    td_rain: "Distance driven in the rain",
    t_daily: "Dedication",
    td_daily: "Days in a row with every mission",
    t_giro: "Tour of Rome",
    td_giro: "All four zones in a single run",
    t_tourist: "Tourist",
    td_tourist: "Reach the Fori Imperiali",
    t_garage: "Collector",
    td_garage: "Every vehicle in the garage",
    t_maxup: "Workshop",
    td_maxup: "Every upgrade maxed out",
    t_lastglass: "Down to the last glass",
    td_lastglass: "Drive 500 m with only one windscreen (or helmet) left",
    t_polish: "Sparkling",
    td_polish: "Drive into the car wash already clean 5 times",
    t_pax: "Unlicensed cabbie",
    td_pax: "Passengers dropped off",
    t_boss: "Boss slayer",
    td_boss: "Bosses beaten",
    t_events: "Seen it all",
    td_events: "Special events survived (derby, strike, market)",
    t_bossP: "Not a scratch",
    td_bossP: "Beat a boss without being hit",
    t_emperor: "Down with the Emperor",
    td_emperor: "Beat all four bosses at least once",
    t_roman: "Real Roman",
    td_roman: "Drive 1500 m in one run in Real Roman mode",
    sHead: "Stats",
    s_runs: "Runs",
    s_time: "Time driving",
    s_m: "Total distance",
    s_bestM: "Longest run",
    s_best: "Best score",
    s_dodged: "Droppings dodged",
    s_splat: "Droppings taken",
    s_crash: "Crashes",
    s_hole: "Potholes hit",
    s_jump: "Potholes jumped",
    s_streak: "Best streak",
    s_coins: "Coins collected",
    s_earned: "Coins earned",
    s_corn: "Maritozzi",
    s_pax: "Passengers carried",
    s_fare: "Fares collected",
    s_boss: "Bosses beaten",
    s_bossP: "Flawless bosses",
    s_events: "Events survived",
    s_sponge: "Sponges",
    s_wash: "Car washes",
    s_power: "Power-ups",
    s_red: "Red lights",
    s_night: "At night",
    s_rain: "In the rain",
    s_favZ: "Favourite zone",
    s_favC: "Favourite vehicle",
    s_missions: "Missions completed",
    s_troph: "Trophies",
    s_streakD: "Days in a row (best)",
    s_avg: "Average per run",
    s_zones: "Distance per zone",
    none: "None",
    popM: "MISSION COMPLETE! +{n}",
    popAll: "ALL MISSIONS! +{n}",
    popT: "TROPHY: {s}",
    oM: "Mission: {s} (+{n})",
    oAll: "All of today's missions! (+{n})",
    oT: "Trophy {s} ({t}, +{n})",
    oLeft: "Today's missions: {a}/3",
    oMore: "...and {n} more rewards: see Progress",
    back: "Back",
    dgProg: "Progress",
    dg_m: "Complete {n}",
    dg_day: "New day",
    dg_troph: "All trophies",
    dg_reset: "Reset progress",
    dg_stats: "+ stats",
    dgHint: "New day moves the date forward here only, to test the mission change.",
  },
};

// ---------- missions: three a day (one easy, one medium, one hard), the same for everyone on the same date.
// scope "run" = in a single run (the best run of the day counts), "day" = added up over the day's runs.
// key: what is measured (see runVal / the day counters). fmt "m" shows metres / km.
const MISSIONS = [
  { id: "dodge", scope: "day", key: "dodged", n: [40, 100, 200] },
  { id: "dodgeR", scope: "run", key: "dodged", n: [25, 50, 90] },
  { id: "distR", scope: "run", key: "m", n: [800, 1500, 2600], fmt: "m" },
  { id: "dist", scope: "day", key: "m", n: [2000, 4500, 8000], fmt: "m" },
  { id: "coins", scope: "day", key: "coins", n: [40, 100, 200] },
  { id: "noHole", scope: "run", key: "holeFree", n: [500, 1000, 1800], fmt: "m" },
  { id: "clean", scope: "run", key: "cleanMax", n: [300, 600, 1000], fmt: "m" },
  { id: "zones", scope: "run", key: "zone", n: [1, 2, 3] },
  { id: "streak", scope: "run", key: "streakMax", n: [15, 30, 50] },
  { id: "corn", scope: "day", key: "corn", n: [2, 4, 7] },
  { id: "wash", scope: "day", key: "wash", n: [1, 2, 4] },
  { id: "power", scope: "day", key: "power", n: [1, 3, 5] },
  { id: "red", scope: "day", key: "red", n: [2, 4, 7] },
  { id: "rain", scope: "day", key: "rainM", n: [250, 600, 1200], fmt: "m" },
  { id: "night", scope: "day", key: "nightM", n: [300, 800, 1500], fmt: "m" },
  { id: "score", scope: "run", key: "score", n: [1200, 2500, 4500] },
  { id: "sponge", scope: "day", key: "sponge", n: [2, 4, 7] },
  // drive in a zone you have already reached (only offered once it is unlocked as a start)
  { id: "zoneM", scope: "day", key: "z", n: [300, 700, 1200], fmt: "m", zone: true },
  { id: "pax", scope: "day", key: "pax", n: [1, 3, 5] },
  { id: "boss", scope: "day", key: "boss", n: [1, 2, 4] },
  { id: "bossR", scope: "run", key: "bossRun", n: [1, 2, 3] },
  { id: "event", scope: "day", key: "events", n: [1, 2, 3] },
];
// rewards: rebalanced with the rest of the economy (a normal 1 km run earns about 60-80 coins)
const M_REWARD = [20, 40, 80],
  M_ALL = 60;

// ---------- trophies: tiers (bronze, silver, gold) or one special medal. val(): the number it measures.
const TROPHIES = [
  { id: "dodge", n: [100, 1000, 5000], val: (P) => P.s.dodged },
  { id: "km", n: [5000, 25000, 100000], fmt: "m", val: (P) => P.s.m },
  { id: "run", n: [1000, 2500, 5000], fmt: "m", val: (P) => P.s.bestM },
  { id: "score", n: [2000, 5000, 10000], val: (P) => P.s.best },
  { id: "streak", n: [25, 50, 100], val: (P) => P.s.streak },
  { id: "coins", n: [300, 1500, 6000], val: (P) => P.s.coins },
  { id: "corn", n: [10, 50, 200], val: (P) => P.s.corn },
  { id: "runs", n: [10, 50, 200], val: (P) => P.s.runs },
  { id: "clean", n: [500, 1000, 2000], fmt: "m", val: (P) => P.s.bestClean },
  { id: "wash", n: [3, 15, 50], val: (P) => P.s.wash + P.s.polish },
  { id: "power", n: [5, 30, 100], val: (P) => P.s.power },
  { id: "pax", n: [5, 25, 100], val: (P) => P.s.pax },
  { id: "boss", n: [1, 10, 40], val: (P) => P.s.boss },
  { id: "events", n: [3, 15, 50], val: (P) => P.s.events },
  { id: "red", n: [10, 50, 150], val: (P) => P.s.red },
  { id: "jump", n: [10, 50, 200], val: (P) => P.s.jump },
  { id: "night", n: [1000, 5000, 20000], fmt: "m", val: (P) => P.s.nightM },
  { id: "rain", n: [1000, 5000, 20000], fmt: "m", val: (P) => P.s.rainM },
  { id: "daily", n: [1, 3, 7], val: (P) => P.ds.best },
  { id: "giro", n: [3], val: (P) => P.s.bestZones, special: 1 },
  { id: "tourist", n: [1], val: (P, A) => ((A.reached() | 0) >= 3 ? 1 : 0), special: 1 },
  { id: "garage", n: [1], val: (P, A) => (A.allCars() ? 1 : 0), special: 1 },
  { id: "maxup", n: [1], val: (P, A) => (A.allUpgrades() ? 1 : 0), special: 1 },
  { id: "lastglass", n: [500], fmt: "m", val: (P) => P.s.bestLast, special: 1 },
  { id: "polish", n: [5], val: (P) => P.s.polish, special: 1 },
  { id: "bossP", n: [1], val: (P) => P.s.bossP, special: 1 },
  { id: "emperor", n: [4], val: (P) => Object.keys(P.s.bossIds || {}).length, special: 1 },
  { id: "roman", n: [1500], fmt: "m", val: (P) => P.s.bestRoman, special: 1 },
];
const T_REWARD = [15, 40, 100],
  T_SPECIAL = 75;

const STAT0 = () => ({
  runs: 0,
  time: 0,
  m: 0,
  bestM: 0,
  best: 0,
  dodged: 0,
  splat: 0,
  crash: 0,
  hole: 0,
  jump: 0,
  streak: 0,
  coins: 0,
  earned: 0,
  corn: 0,
  sponge: 0,
  wash: 0,
  polish: 0,
  scudo: 0,
  turbo: 0,
  red: 0,
  nightM: 0,
  rainM: 0,
  umb: 0,
  repel: 0,
  bestClean: 0,
  bestLast: 0,
  bestZones: 0,
  missions: 0,
  zoneM: {},
  carM: {},
  power: 0,
  pax: 0,
  fare: 0,
  boss: 0,
  bossP: 0,
  bossIds: {},
  events: 0,
  bestRoman: 0,
  horn: 0,
  roof: 0,
  magnet: 0,
  caffe: 0,
});
const DAY0 = (date) => ({ date, list: [], c: {}, best: {}, swapped: false, all: false });

// ---------- the medal: ribbon and disc, in the tier's colours (or grey while locked)
const MEDAL = [
  "kRRk...kRRk",
  "kRrRk.kRrRk",
  ".kRrRkRrRk.",
  "..kRrRrRk..",
  "...kRrRk...",
  "..kkkkkkk..",
  ".kmmmmmmmk.",
  "kmllmmmmmdk",
  "kmlmmsmmmdk",
  "kmmmsssmmdk",
  "kmmssssmmdk",
  "kmmmsssmmdk",
  "kmmmsmsmmdk",
  ".kmmmmmmdk.",
  "..kdddddk..",
  "...kkkkk...",
];
const MEDAL_PAL = [
  { k: "#2a1006", R: "#8a1218", r: "#e8483c", m: "#c8783a", l: "#f4c08a", d: "#7a3e14", s: "#f0b070" },
  { k: "#1a1c22", R: "#1d3a7a", r: "#4a8ae8", m: "#b8c2cc", l: "#ffffff", d: "#6a7480", s: "#eef2f6" },
  { k: "#2a1006", R: "#1f6a3a", r: "#f0ead8", m: "#ffc626", l: "#fff2a0", d: "#b07410", s: "#fff8c4" },
  { k: "#1a0a26", R: "#5a1a8a", r: "#c070ff", m: "#ffc626", l: "#fff2a0", d: "#b07410", s: "#e8483c" },
];
const MEDAL_OFF = { k: "#1a0e08", R: "#3a2e26", r: "#5a4a3e", m: "#4a3c32", l: "#5e4e42", d: "#30261e", s: "#5a4a3e" };
const medalCache = {};
function medal(pi) {
  const k = String(pi);
  if (!medalCache[k]) {
    const f = createFrame(13, 18),
      p = painterFor(f).place(0, 0);
    p.sprite(MEDAL, pi < 0 ? MEDAL_OFF : MEDAL_PAL[pi], 1, 1);
    const img = new ImageData(13, 18);
    composite(f, img.data, null);
    medalCache[k] = img;
  }
  const c = document.createElement("canvas");
  c.width = 13;
  c.height = 18;
  c.className = "medal";
  c.getContext("2d").putImageData(medalCache[k], 0, 0);
  return c;
}

// a small seeded random, so a date always gives the same missions
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
const hashStr = (str) => {
  let x = 2166136261;
  for (const ch of str) {
    x ^= ch.charCodeAt(0);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
};

export function makeProgress(A) {
  // A: the game's side. lang(), state(), addCoins(n), toast(text, colour, big), celebrate(big), snd(name),
  //    zoneName(i), zoneCount, reached(), allCars(), allUpgrades(), carName(id)
  const P = { v: 1, s: STAT0(), tr: {}, day: null, ds: { cur: 0, best: 0, last: "" }, shift: 0, unseen: 0 };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "null");
    if (o) {
      Object.assign(P, o);
      P.s = Object.assign(STAT0(), o.s);
      if (o.s && o.s.power === undefined) P.s.power = (o.s.scudo || 0) + (o.s.turbo || 0);
      P.ds = Object.assign({ cur: 0, best: 0, last: "" }, o.ds);
      P.tr = o.tr || {};
    }
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(P));
    } catch (e) {}
  };
  const T = (k, v) => {
    let s = TXP[A.lang()][k] ?? k;
    if (v) for (const n in v) s = s.split("{" + n + "}").join(v[n]);
    return s;
  };
  const num = (n) => Math.floor(n).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB");
  const dist = (m) =>
    m >= 1000
      ? (Math.floor(m / 100) / 10).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB") + " km"
      : Math.floor(m) + " m";
  const fmtN = (n, fmt) => (fmt === "m" ? dist(n) : num(n));

  // ---------- days
  const dateOf = (shift) => {
    const d = new Date();
    d.setDate(d.getDate() + shift);
    return (
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
    );
  };
  const today = () => dateOf(P.shift | 0);
  const zonesOpen = () => Math.min(A.zoneCount - 1, A.reached() | 0);
  function rollMissions(date, avoid) {
    const r = rng(hashStr("pfr-" + date));
    const pool = MISSIONS.filter((m) => !m.zone || zonesOpen() > 0),
      list = [];
    for (let tier = 0; tier < 3; tier++) {
      const opts = pool.filter(
        (m) => !list.some((x) => x.id === m.id || x.key === m.key) && !(avoid || []).includes(m.id),
      );
      const m = opts[(r() * opts.length) | 0];
      const it = { id: m.id, tier, done: false };
      if (m.zone) it.z = 1 + ((r() * zonesOpen()) | 0);
      list.push(it);
    }
    return list;
  }
  function checkDay() {
    const d = today();
    if (P.day && P.day.date === d) return;
    P.day = DAY0(d);
    P.day.list = rollMissions(d);
    save();
  }
  const mDef = (it) => MISSIONS.find((m) => m.id === it.id);
  const mTarget = (it) => mDef(it).n[it.tier];
  // the run's own numbers, for missions measured "in one run"
  let run = null,
    last = null,
    checkT = 0,
    earnedRun = [];
  const runVal = (key) => (!run ? 0 : key === "score" ? run.score : run[key] || 0);
  function mProgress(it) {
    const m = mDef(it);
    if (m.scope === "run") return Math.max(P.day.best[it.id] || 0, runVal(m.key));
    if (m.key === "z") return P.day.c["z" + it.z] || 0;
    return P.day.c[m.key] || 0;
  }
  function mText(it) {
    const m = mDef(it),
      n = fmtN(mTarget(it), m.fmt);
    return (
      T("m_" + m.id, { n, z: m.zone ? A.zoneName(it.z) : "" }) +
      (m.scope === "run" ? " " + T("inRun") : m.key !== "z" ? " " + T("today") : "")
    );
  }

  // ---------- counting
  const counting = () => {
    const S = A.state();
    return S.tut < 0 && (S.st === "play" || S.st === "dying");
  };
  function add(key, n = 1) {
    P.s[key] = (P.s[key] || 0) + n;
    if (P.day) P.day.c[key] = (P.day.c[key] || 0) + n;
  }
  function runStart() {
    checkDay();
    const S = A.state();
    run = {
      bossRun: 0,
      m: 0,
      dodged: 0,
      coins: 0,
      corn: 0,
      streakMax: 0,
      cleanM: 0,
      cleanMax: 0,
      holeM: 0,
      holeFree: 0,
      lastM: 0,
      zone: 0,
      score: 0,
      started: false,
    };
    last = { meters: S.meters, dodged: S.dodged, coins: S.runCoins, corn: S.cornetti };
    earnedRun = [];
  }
  function ev(k, n = 1, extra) {
    if (!run || !counting()) return;
    if (k === "splat" || k === "crash" || k === "hole") {
      run.cleanM = 0;
      if (k === "hole") run.holeM = 0;
    }
    if (k === "zone") {
      run.zone++;
      P.s.bestZones = Math.max(P.s.bestZones, run.zone);
    }
    if (["scudo", "turbo", "horn", "roof", "magnet"].includes(k)) add("power");
    if (k === "boss") {
      run.bossRun++;
      if (extra && extra.perfect) add("bossP");
      if (extra && extra.id) P.s.bossIds[extra.id] = 1;
    }
    if (k === "pax" && extra) add("fare", extra.fare || 0);
    add(k, n);
    // driving in clean (a polish) is a car wash too, for the day's car wash mission
    if (k === "polish" && P.day) P.day.c.wash = (P.day.c.wash || 0) + 1;
    check();
  }
  function tick(dt) {
    checkT -= dt;
    const S = A.state();
    if (run && last) {
      const on = counting();
      const dm = Math.max(0, S.meters - last.meters),
        dd = Math.max(0, S.dodged - last.dodged);
      const dc = Math.max(0, S.runCoins - last.coins),
        dco = Math.max(0, S.cornetti - last.corn);
      last = { meters: S.meters, dodged: S.dodged, coins: S.runCoins, corn: S.cornetti };
      if (on) {
        if (!run.started) {
          run.started = true;
          P.s.runs++;
        }
        run.m += dm;
        run.dodged += dd;
        run.coins += dc;
        run.corn += dco;
        run.score = S.score;
        run.cleanM += dm;
        run.holeM += dm;
        run.cleanMax = Math.max(run.cleanMax, run.cleanM);
        run.holeFree = Math.max(run.holeFree, run.holeM);
        run.streakMax = Math.max(run.streakMax, S.streak);
        run.lastM = S.lives === 1 && S.maxLives > 1 ? run.lastM + dm : 0;
        add("m", dm);
        add("dodged", dd);
        add("coins", dc);
        add("corn", dco);
        P.s.time += dt;
        if (S.diff === "roman") P.s.bestRoman = Math.max(P.s.bestRoman, run.m);
        if (S.night > 0.6) add("nightM", dm);
        if (S.rain > 0.7) add("rainM", dm);
        const zid = "z" + S.zone;
        P.s.zoneM[S.zone] = (P.s.zoneM[S.zone] || 0) + dm;
        if (P.day) P.day.c[zid] = (P.day.c[zid] || 0) + dm;
        P.s.carM[S.car] = (P.s.carM[S.car] || 0) + dm;
        P.s.bestM = Math.max(P.s.bestM, run.m);
        P.s.streak = Math.max(P.s.streak, S.streak);
        P.s.bestClean = Math.max(P.s.bestClean, run.cleanMax);
        P.s.bestLast = Math.max(P.s.bestLast, run.lastM);
        P.s.best = Math.max(P.s.best, S.score);
        P.dirty = true;
      }
    }
    if (checkT <= 0) {
      checkT = 0.3;
      if (!run || !counting()) checkDay();
      check();
      if (P.dirty) {
        P.dirty = false;
        save();
      }
    }
  }
  // record the run's bests for "in one run" missions, then pay out anything newly reached
  function check() {
    if (!P.day) return;
    let changed = false;
    if (run && counting())
      for (const it of P.day.list) {
        const m = mDef(it);
        if (m.scope === "run") {
          const v = runVal(m.key);
          if (v > (P.day.best[it.id] || 0)) P.day.best[it.id] = v;
        }
      }
    for (const it of P.day.list) {
      if (it.done || mProgress(it) < mTarget(it)) continue;
      it.done = true;
      changed = true;
      P.s.missions++;
      const n = M_REWARD[it.tier];
      A.addCoins(n);
      earnedRun.push(T("oM", { s: mText(it), n }));
      notify(T("popM", { n }), "#a8ffb0", false);
    }
    if (!P.day.all && P.day.list.length && P.day.list.every((it) => it.done)) {
      P.day.all = true;
      changed = true;
      A.addCoins(M_ALL);
      const y = dateOf((P.shift | 0) - 1);
      P.ds.cur = P.ds.last === y ? P.ds.cur + 1 : P.ds.last === P.day.date ? P.ds.cur : 1;
      P.ds.last = P.day.date;
      P.ds.best = Math.max(P.ds.best, P.ds.cur);
      earnedRun.push(T("oAll", { n: M_ALL }));
      notify(T("popAll", { n: M_ALL }), "#ffd860", true);
    }
    for (const tr of TROPHIES) {
      const have = P.tr[tr.id] || 0;
      if (have >= tr.n.length) continue;
      const v = tr.val(P, A) || 0;
      let got = have;
      while (got < tr.n.length && v >= tr.n[got]) got++;
      if (got === have) continue;
      for (let g = have; g < got; g++) {
        const n = tr.special ? T_SPECIAL : T_REWARD[g];
        A.addCoins(n);
        earnedRun.push(T("oT", { s: T("t_" + tr.id), t: tierName(tr, g), n }));
      }
      P.tr[tr.id] = got;
      P.unseen++;
      changed = true;
      notify(T("popT", { s: T("t_" + tr.id).toUpperCase() }), "#ffd860", false);
    }
    if (changed) {
      save();
      badge();
      if (!$("prog").hidden) render();
    }
  }
  const tierName = (tr, g) => (tr.special ? T("tierX") : T(["tierB", "tierS", "tierG"][g]));
  // in-run toasts queue up, so two at once don't overlap
  let toastQ = [],
    toastT = 0;
  function notify(s, c, big) {
    toastQ.push([s, c, big]);
  }
  function toastTick(dt) {
    toastT -= dt;
    if (toastT <= 0 && toastQ.length) {
      const [s, c, big] = toastQ.shift();
      A.toast(s, c, big);
      A.celebrate(big);
      toastT = 1.1;
    }
  }
  function runEnd(info) {
    if (!run) return [];
    check();
    if (run.started) {
      P.s.earned += info.earned || 0;
      P.s.best = Math.max(P.s.best, info.score || 0);
    }
    run = null;
    toastQ = [];
    save();
    badge();
    const box = $("o-prog");
    if (box) {
      box.textContent = "";
      const lines = earnedRun.length
        ? earnedRun.slice(0, 3)
        : [T("oLeft", { a: P.day.list.filter((x) => x.done).length })];
      if (earnedRun.length > 3) lines[2] = T("oMore", { n: earnedRun.length - 2 });
      for (const s of lines) {
        const p = document.createElement("p");
        p.textContent = s;
        box.append(p);
      }
      box.hidden = false;
    }
    return earnedRun;
  }

  // ---------- the Progress screen
  let tab = "m",
    from = "title";
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function bar(v, n, fmt) {
    const w = el("div", "pbar"),
      f = el("i");
    f.style.width = Math.min(100, (100 * v) / n) + "%";
    w.append(f);
    const t = el("span", "", fmtN(Math.min(v, n), fmt) + " / " + fmtN(n, fmt));
    w.append(t);
    return w;
  }
  function untilMidnight() {
    const d = new Date(),
      m = new Date(d);
    m.setHours(24, 0, 0, 0);
    const s = Math.max(0, (m - d) / 1000),
      hh = Math.floor(s / 3600),
      mm = Math.floor((s % 3600) / 60);
    return hh + " h " + String(mm).padStart(2, "0") + " min";
  }
  function renderMissions(list) {
    checkDay();
    list.append(el("h3", "", T("mHead")), el("p", "phint", T("mHint")));
    for (const it of P.day.list) {
      const m = mDef(it),
        v = mProgress(it),
        card = el("div", "item mis" + (it.done ? " done" : ""));
      const tx = el("div", "tx");
      tx.append(el("p", "lv", T("tier" + it.tier) + " · +" + M_REWARD[it.tier]), el("b", "", mText(it)));
      if (it.done) tx.append(el("p", "ok", "✔ " + T("mDone")));
      else {
        tx.append(bar(v, mTarget(it), m.fmt));
        if (!P.day.swapped) {
          const b = el("button", "pswap", T("mReroll"));
          b.addEventListener("click", () => swap(it));
          tx.append(b);
        }
      }
      card.append(tx);
      list.append(card);
    }
    list.append(el("p", "phint", P.day.all ? T("mAllDone", { n: M_ALL }) : T("mAll", { n: M_ALL })));
    if (!P.day.swapped && !P.day.all) list.append(el("p", "phint", T("mRerollHint")));
    if (P.ds.cur > 0) list.append(el("p", "phint", T("dayStreak", { n: P.ds.cur })));
    list.append(el("p", "phint", T("mNew", { t: untilMidnight() })));
  }
  function swap(it) {
    if (P.day.swapped || it.done) return;
    const avoid = P.day.list.map((x) => x.id),
      r = rng(hashStr("swap-" + P.day.date + it.id));
    const pool = MISSIONS.filter(
      (m) =>
        (!m.zone || zonesOpen() > 0) &&
        !avoid.includes(m.id) &&
        !P.day.list.some((x) => x !== it && mDef(x).key === m.key),
    );
    if (!pool.length) return;
    const m = pool[(r() * pool.length) | 0];
    it.id = m.id;
    delete it.z;
    if (m.zone) it.z = 1 + ((r() * zonesOpen()) | 0);
    P.day.best[it.id] = 0;
    P.day.swapped = true;
    save();
    A.snd("click");
    render();
  }
  function renderTrophies(list) {
    const total = TROPHIES.reduce((a, t) => a + t.n.length, 0),
      got = TROPHIES.reduce((a, t) => a + (P.tr[t.id] || 0), 0);
    list.append(el("h3", "", T("tHead")), el("p", "phint", T("tCount", { a: got, b: total })));
    for (const tr of TROPHIES) {
      const have = P.tr[tr.id] || 0,
        max = have >= tr.n.length,
        v = tr.val(P, A) || 0;
      const card = el("div", "item pic tro" + (have ? "" : " off"));
      card.append(medal(have ? (tr.special ? 3 : have - 1) : -1));
      const tx = el("div", "tx");
      tx.append(el("b", "", T("t_" + tr.id)), el("p", "", T("td_" + tr.id)));
      if (!tr.special) {
        const pips = el("p", "lv tiers");
        for (let g = 0; g < tr.n.length; g++) {
          const s = el("span", g < have ? "on t" + g : "", fmtN(tr.n[g], tr.fmt));
          pips.append(s);
        }
        tx.append(pips);
      }
      if (!max) {
        const n = tr.n[have];
        if (tr.n[have] > 1) tx.append(bar(v, n, tr.fmt));
        tx.append(
          el(
            "p",
            "lv",
            (have ? "" : T("tLocked") + " · ") + T("tReward", { n: tr.special ? T_SPECIAL : T_REWARD[have] }),
          ),
        );
      } else tx.append(el("p", "ok", "✔ " + tierName(tr, have - 1)));
      card.append(tx);
      list.append(card);
    }
  }
  function favourite(obj, name) {
    let best = null,
      bv = 0;
    for (const k in obj)
      if (obj[k] > bv) {
        bv = obj[k];
        best = k;
      }
    return best === null ? T("none") : name(best) + " (" + dist(bv) + ")";
  }
  function renderStats(list) {
    const s = P.s,
      rows = [
        ["s_runs", num(s.runs)],
        ["s_time", fmtTime(s.time)],
        ["s_m", dist(s.m)],
        ["s_avg", s.runs ? dist(s.m / s.runs) : "-"],
        ["s_bestM", dist(s.bestM)],
        ["s_best", num(Math.max(s.best, A.best()))],
        ["s_favZ", favourite(s.zoneM, (k) => A.zoneName(+k))],
        ["s_favC", favourite(s.carM, A.carName)],
        ["s_dodged", num(s.dodged)],
        ["s_splat", num(s.splat)],
        ["s_streak", num(s.streak)],
        ["s_crash", num(s.crash)],
        ["s_hole", num(s.hole)],
        ["s_jump", num(s.jump)],
        ["s_coins", num(s.coins)],
        ["s_earned", num(s.earned)],
        ["s_corn", num(s.corn)],
        ["s_sponge", num(s.sponge)],
        ["s_wash", num(s.wash + s.polish)],
        ["s_power", num(s.power)],
        ["s_pax", num(s.pax)],
        ["s_fare", num(s.fare)],
        ["s_boss", num(s.boss)],
        ["s_bossP", num(s.bossP)],
        ["s_events", num(s.events)],
        ["s_red", num(s.red)],
        ["s_night", dist(s.nightM)],
        ["s_rain", dist(s.rainM)],
        ["s_missions", num(s.missions)],
        ["s_troph", num(TROPHIES.reduce((a, t) => a + (P.tr[t.id] || 0), 0))],
        ["s_streakD", num(P.ds.best)],
      ];
    list.append(el("h3", "", T("sHead")));
    const dl = el("dl", "stats pstats");
    for (const [k, v] of rows) dl.append(el("dt", "", T(k)), el("dd", "", v));
    list.append(dl);
    list.append(el("h3", "", T("s_zones")));
    const dz = el("dl", "stats pstats");
    for (let i = 0; i < A.zoneCount; i++) dz.append(el("dt", "", A.zoneName(i)), el("dd", "", dist(s.zoneM[i] || 0)));
    list.append(dz);
  }
  const fmtTime = (sec) => {
    const m = Math.floor(sec / 60),
      h = Math.floor(m / 60);
    return h ? h + " h " + String(m % 60).padStart(2, "0") + " min" : m + " min";
  };
  function render() {
    const list = $("p-list");
    if (!list) return;
    const top = list.scrollTop;
    list.textContent = "";
    for (const b of document.querySelectorAll("#prog .ptab")) b.classList.toggle("on", b.dataset.tab === tab);
    if (tab === "m") renderMissions(list);
    else if (tab === "t") renderTrophies(list);
    else renderStats(list);
    list.scrollTop = top;
  }
  function badge() {
    checkDay();
    const left = P.day.list.filter((x) => !x.done).length;
    for (const b of document.querySelectorAll(".progbtn")) {
      const lbl = b.querySelector(".plbl") || b,
        cnt = left ? 3 - left + "/3" : "✔";
      if (lbl !== b) {
        lbl.textContent = T("prog");
        lbl.append(el("small", "pcnt", cnt));
      } // tile: count on its own line
      else lbl.textContent = T("prog") + " · " + cnt;
      const dot = b.querySelector(".pdot");
      if (dot) dot.remove();
      if (P.unseen > 0) b.append(el("span", "pdot", "!"));
    }
  }
  function open(f) {
    from = f;
    checkDay();
    for (const id of ["title", "over"]) $(id).hidden = true;
    $("prog").hidden = false;
    if (P.unseen > 0) tab = "t";
    if (tab === "t") {
      P.unseen = 0;
      save();
    }
    $("p-list").scrollTop = 0;
    render();
    badge();
    A.snd("click");
    $("p-back").focus({ preventScroll: true });
  }
  function close() {
    $("prog").hidden = true;
    $(from).hidden = false;
    badge();
    A.refresh();
  }
  for (const b of document.querySelectorAll("#prog .ptab"))
    b.addEventListener("click", () => {
      tab = b.dataset.tab;
      if (tab === "t") {
        P.unseen = 0;
        save();
        badge();
      }
      $("p-list").scrollTop = 0;
      render();
      A.snd("click");
    });
  for (const b of document.querySelectorAll(".progbtn"))
    b.addEventListener("click", () => open(b.dataset.from || "title"));
  $("p-back").addEventListener("click", close);
  function lang() {
    for (const e of document.querySelectorAll("[data-tp]")) e.textContent = T(e.dataset.tp);
    badge();
    if (!$("prog").hidden) render();
  }

  // ---------- debug menu: complete a mission, move to a new day, unlock every trophy, reset
  function dbg(grid) {
    checkDay();
    const ms = P.day.list.map((it, i) => [
      T("dg_m", { n: i + 1 }),
      () => {
        dbgDone(it);
      },
      it.done,
    ]);
    grid(
      T("dgProg"),
      [
        ...ms,
        [
          T("dg_day"),
          () => {
            P.shift = (P.shift | 0) + 1;
            P.day = null;
            checkDay();
            save();
            badge();
            A.snd("click");
            A.dbgRefresh();
          },
        ],
        [
          T("dg_stats"),
          () => {
            const s = P.s;
            s.dodged += 500;
            s.m += 5000;
            s.runs += 5;
            s.coins += 300;
            s.corn += 10;
            s.zoneM[1] = (s.zoneM[1] || 0) + 2000;
            check();
            save();
            A.snd("click");
            A.dbgRefresh();
          },
        ],
        [
          T("dg_troph"),
          () => {
            for (const tr of TROPHIES) P.tr[tr.id] = tr.n.length;
            P.unseen = 1;
            save();
            badge();
            A.snd("click");
            A.dbgRefresh();
          },
        ],
        [
          T("dg_reset"),
          () => {
            const shift = P.shift;
            Object.assign(P, { s: STAT0(), tr: {}, day: null, ds: { cur: 0, best: 0, last: "" }, unseen: 0, shift });
            checkDay();
            save();
            badge();
            A.snd("click");
            A.dbgRefresh();
          },
        ],
      ],
      T("dgHint"),
    );
  }
  function dbgDone(it) {
    if (it.done) return;
    const m = mDef(it),
      n = mTarget(it);
    if (m.scope === "run") P.day.best[it.id] = n;
    else if (m.key === "z") P.day.c["z" + it.z] = n;
    else P.day.c[m.key] = n;
    check();
    A.snd("click");
    A.dbgRefresh();
  }

  checkDay();
  badge();
  return {
    runStart,
    runEnd,
    ev,
    lang,
    dbg,
    open,
    tick(dt) {
      tick(dt);
      toastTick(dt);
    },
    reset() {
      try {
        localStorage.removeItem(KEY);
      } catch (e) {}
      Object.assign(P, { s: STAT0(), tr: {}, day: null, ds: { cur: 0, best: 0, last: "" }, unseen: 0, shift: 0 });
      checkDay();
      badge();
    },
  };
}
