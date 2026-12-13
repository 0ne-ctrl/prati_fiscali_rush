// The story mode's chapters ("Er Cielo de Roma"): what each one is, as data. story/story.js plays them, so a new
// chapter is a new entry here (with its lines in story/strings.js and, if it has one, its theme in audio/tunes.js)
// and needs no new code unless its goal or one of its beats is of a new kind.
//
// A chapter:
//   id, zone      its id (saves and string keys: st_<id>_...) and the zone of Rome it is driven in (world/zone-map.js)
//   theme         its music (audio/tunes.js STORY_TUNES): the light version over the scenes, the full one on the road
//   dayStart      where in the day the run begins (0 morning, 0.52 night); rain: whether the weather may turn
//   lives         windscreens for everyone (the shop's extra glass, the vehicle and the difficulty do not count)
//   goal          what wins it. Only one kind so far: { treats: n }, deliver n maritozzi (pick them up on the
//                 road); treatEvery: [min, max] metres between the maritozzi the chapter lays on top of the usual ones
//   reward        coins for the first time it is won
//   intro, outro  the scenes before and after the run: lists of lines (story/dialogue.js)
//   beats         what happens on the way, by distance: say (lines shown while driving), coo (the pigeons on the
//                 roofs), sign (a billboard; its text keys), fountain (a nasone where the game is saved: the
//                 maritozzi delivered so far are kept if the run is lost)
//   again         the first lines of the intro when the chapter has been won before (the cast remembers)
//
// A line is { who, k } (a speaker of story/dialogue.js CAST and a string key), optionally with choices:
// { who, k, choices: [{ k, then: [lines], act }] }: the player picks one, its lines follow, and `act` (if any) is
// done by story.js (ACTS). The protagonist never speaks, so every line is written without a gender.
const line = (who, k) => ({ who, k });
const tarcisio = (...keys) => keys.map((k) => line("tarcisio", k));
const narrator = (...keys) => keys.map((k) => line("narr", k));

export const CHAPTERS = [
  {
    id: "casa",
    zone: 0,
    theme: "casa",
    dayStart: 0,
    rain: false,
    lives: 3,
    goal: { treats: 5 },
    treatEvery: [110, 150],
    reward: 150,
    intro: [
      ...tarcisio("st_casa_i1", "st_casa_i2"),
      {
        who: "tarcisio",
        k: "st_casa_i3",
        choices: [
          { k: "st_casa_pay", act: "payTwo", then: [...narrator("st_casa_paid"), ...tarcisio("st_casa_paidT")] },
          { k: "st_casa_nopay", then: tarcisio("st_casa_nopayT") },
          { k: "st_casa_ask", then: tarcisio("st_casa_askT1", "st_casa_askT2") },
        ],
      },
      ...tarcisio("st_casa_go"),
      ...narrator("st_casa_goal"),
    ],
    again: tarcisio("st_casa_again"),
    beats: [
      { at: 130, coo: true, say: narrator("st_casa_coo") },
      { at: 300, sign: ["st_casa_sign1", "st_casa_sign2", "st_casa_sign3"] },
      { at: 470, fountain: narrator("st_casa_ns1", "st_casa_ns2", "st_casa_ns3") },
    ],
    outro: tarcisio("st_casa_o1", "st_casa_o2", "st_casa_o3", "st_casa_o4"),
  },
  // the rest of the plot (games/piccioni/storia/trama-modalita-storia.md in the project files), listed as coming
  { id: "valzer", soon: true },
  { id: "battaglia", soon: true },
  { id: "tramonto", soon: true },
  { id: "pioggia", soon: true },
  { id: "ricordo", soon: true },
  { id: "scontro", soon: true },
  { id: "scelta", soon: true },
];

/** The chapter with this id. */
export const chapterById = (id) => CHAPTERS.find((c) => c.id === id);
/** Its number, from 1. */
export const chapterNumber = (ch) => CHAPTERS.indexOf(ch) + 1;
