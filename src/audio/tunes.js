// The notes of the music (src/audio/music.js plays them): the run's tune and its Christmas version, the home
// screen's loop, the count-in that joins the loop to the run's tune on the 3-2-1, and the lighter take on the same
// theme for the shop. The home loop and the count-in come from the extended mix of the promo trailer.
//
// "." = rest, "-" = hold the previous note. 8 eighth notes per bar; one bass root per bar (two if it changes
// chord half-way).
export const notes = (text) => text.replace(/\|/g, " ").trim().split(/\s+/);
export const TUNES = {
  // original chiptune in A minor, tarantella-flavoured: 16 bars, A (minor) then B (relative major)
  roma: {
    lead: notes(
      "A4 - C5 E5 A5 - E5 C5 | D5 - F5 A5 G5 F5 E5 D5 | E5 - G#4 B4 E5 - D5 C5 | B4 C5 D5 B4 E5 - - . |" +
        "A4 - C5 E5 A5 - B5 C6 | B5 A5 G5 F5 E5 - D5 E5 | F5 E5 D5 C5 B4 - E5 G#5 | A5 - E5 - A4 - . . |" +
        "C5 E5 G5 E5 C6 - G5 E5 | F5 A5 C6 A5 F5 - E5 D5 | G4 B4 D5 G5 F5 E5 D5 B4 | C5 - E5 - G5 - - . |" +
        "A4 C5 E5 A5 G5 F5 E5 D5 | D5 F5 A5 F5 D5 - C5 B4 | E5 - B4 E5 G#5 - B5 G#5 | A5 - - - E5 - . .",
    ),
    bass: ["A2", "D3", "E2", "E2", "A2", "C3", "D3 E2", "A2", "C3", "F2", "G2", "C3", "A2", "D3", "E2", "A2"],
  },
  // Jingle Bells in G, an octave up so the square wave rings like a music box: verse, then chorus twice
  natale: {
    lead: notes(
      "D5 - B5 - A5 - G5 - | D5 - - - - - D5 D5 | D5 - B5 - A5 - G5 - | E5 - - - - - - . |" +
        "E5 - C6 - B5 - A5 - | F#5 - - - - - - . | D6 - D6 - C6 - A5 - | B5 - - - - - - . |" +
        "D5 - B5 - A5 - G5 - | D5 - - - - - D5 D5 | D5 - B5 - A5 - G5 - | E5 - - - - - E5 - |" +
        "E5 - C6 - B5 - A5 - | D6 - D6 - D6 - D6 - | E6 - D6 - C6 - A5 - | G5 - - - D6 - - . |" +
        "B5 - B5 - B5 - - . | B5 - B5 - B5 - - . | B5 - D6 - G5 - - A5 | B5 - - - - - - . |" +
        "C6 - C6 - C6 - - C6 | C6 - B5 - B5 - B5 B5 | B5 - A5 - A5 - B5 - | A5 - - - D6 - - . |" +
        "B5 - B5 - B5 - - . | B5 - B5 - B5 - - . | B5 - D6 - G5 - - A5 | B5 - - - - - - . |" +
        "C6 - C6 - C6 - - C6 | C6 - B5 - B5 - B5 B5 | D6 - D6 - C6 - A5 - | G5 - - - - - . .",
    ),
    bass: [
      ...["G2", "G2", "G2", "C3", "C3", "D3", "D3", "G2", "G2", "G2", "G2", "C3", "C3", "D3", "D3", "G2 D3"],
      ...["G2", "G2", "G2", "G2", "C3", "G2", "A2", "D3", "G2", "G2", "G2", "G2", "C3", "G2", "D3", "G2"],
    ],
  },
};

// Chords as the notes an arpeggio walks through (pattern ARP_PATTERN over them, one per sixteenth).
export const CHORDS = {
  A: ["A4", "C5", "E5", "A5"],
  F: ["F4", "A4", "C5", "F5"],
  E: ["E4", "G#4", "B4", "E5"],
  D: ["D5", "F5", "A5", "D6"],
  C: ["C5", "E5", "G5", "C6"],
  G: ["G4", "B4", "D5", "G5"],
  Dmaj: ["D5", "F#5", "A5", "D6"], // Jingle Bells is in G: its D is major
};
export const ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3];

// The home screen: the opening of the trailer's extended mix, as an 8-bar loop at the run's own tempo. A filtered
// arpeggio that opens up bar after bar over a soft bass; the kick and the hi-hat come in half-way.
export const MENU = {
  bpm: 144,
  chords: ["A", "A", "F", "E", "A", "A", "F", "E"],
  bass: ["A2", "A2", "F2", "E2", "A2", "A2", "F2", "E2"], // one long note a bar, louder from bar bassUp
  bassUp: 6,
  // the arpeggio's low-pass filter (Hz) at the start of each bar; it glides to the next value through the bar
  cutoff: [800, 1000, 1250, 1550, 1900, 2400, 3000, 3600],
  beatFrom: 4, // the bar where kick and hi-hat come in
};

// The count-in: the 3-2-1 lasts six beats of the home loop's tempo (a beep every two beats), and over them the
// arpeggio opens all the way, the bass pumps on E, a noise riser climbs and the snare rolls into the run's tune.
export const COUNT_IN = { beats: 6, chord: "E", bass: "E2" };

// The shop and the workshop: the same theme, light. Slower, played on a plucked mandolin-like tremolo over an
// "oom-pa" of bass and chords and a soft shaker, no kick or snare. 16 bars, the whole tune once round.
export const SHOP = {
  bpm: 120,
  lead: TUNES.roma.lead,
  // the chord under each bar of TUNES.roma (bass root + the chord's notes for the "pa")
  chords: ["A", "D", "E", "E", "A", "C", "D E", "A", "C", "F", "G", "C", "A", "D", "E", "A"],
};
export const CHORD_ROOT = { A: "A2", D: "D3", E: "E2", F: "F2", C: "C3", G: "G2" };

// Stingers: short phrases played in time, in place of the old sound effects. "over" when the car is knocked out
// (it comes in on the run's next beat, falling from E to A, the tune's own key); "record" on the game-over screen
// for a new best score (two bars rising in A major, with a roll and a crash).
export const STINGERS = {
  over: {
    bpm: 144,
    lead: notes("E5 D5 C5 B4 A4 - - ."),
    bass: notes("E2 - - - A2 - - -"),
    kicks: [0, 4],
    crash: [4],
  },
  record: {
    bpm: 144,
    lead: notes("A4 C#5 E5 A5 C#6 - A5 C#6 | E6 - - - - - - ."),
    harm: notes("E4 A4 C#5 E5 A5 - E5 A5 | C#6 - - - - - - ."),
    bass: notes("A2 . A3 . A2 . E2 . | A2 - - - - - - -"),
    kicks: [0, 2, 4, 6, 8],
    rolls: [4, 5, 6, 7],
    crash: [8],
  },
};

// Layers added to the run's tune: during a boss (a heavier beat and a growling bass), and as a close-call combo
// builds (an arpeggio from x2, a high counter-melody from x3, and from x5 sixteenth hi-hats and a crash each bar).
export const LAYERS = { arpFrom: 2, counterFrom: 3, fullFrom: 5 };

// The story mode's themes (story/chapters.js names one per chapter). Each is a run's tune, played like TUNES (lead and
// one bass root per bar, at its own bpm), and the same notes are its light version over the chapter's scenes, played
// like the shop's theme (chords: the chord of each bar, as in SHOP). They come from the theme variations written for
// the story (promo/sorgente/music/storia in the project files).
export const STORY_TUNES = {
  // "Casa", chapter 1: the town theme of the home quarter, C major at 112 BPM, the A section of casa.py. Its head is
  // the leitmotif's (A C E A) turned major (C E G C); the four phrases are the head, a stepwise answer, the head
  // upside down, and the climax up to E6 with the cadence.
  casa: {
    bpm: 112,
    lead: notes(
      "C5 - E5 G5 C6 - - . | A5 - G5 E5 C5 - D5 E5 | F5 - A5 C6 A5 - G5 F5 | G5 - F5 E5 D5 - - . |" +
        "C5 - E5 G5 C6 - - . | A5 - C6 B5 A5 - G5 E5 | F5 - A5 F5 G5 F5 E5 D5 | E5 - C5 G4 C5 - - . |" +
        "C6 - A5 F5 C5 - D5 E5 | G5 - E5 C5 G4 - A4 B4 | A4 - D5 F5 A5 - G5 F5 | G5 - - - B4 C5 D5 - |" +
        "E5 - G5 C6 E6 - D6 C6 | C6 - A5 F5 A5 - G5 F5 | F5 E5 D5 C5 B4 - D5 F5 | E5 - D5 - C5 - - .",
    ),
    bass: ["C3", "A2", "F2", "G2", "C3", "A2", "D3 G2", "C3", "F2", "C3", "D3", "G2", "C3", "F2", "G2", "C3"],
    chords: ["C", "A", "F", "G", "C", "A", "D G", "C", "F", "C", "D", "G", "C", "F", "G", "C"],
  },
};
