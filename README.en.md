# Prati Fiscali Rush

[Italiano](README.md) · **English**

A pixel-art phone game, played in portrait: drive through Rome, from Jonio to Via dei Prati Fiscali, dodging pigeon droppings. The game is in Italian and English, with a language switch.

**Play:** https://0ne-ctrl.github.io/prati_fiscali_rush/

It can be installed as an app on a phone and also works offline.

## Contents

- [In the game](#in-the-game)
- [Building](#building)
- [Code layout](#code-layout)
- [Saves](#saves)
- [Credits](#credits)

## In the game

### Close-call combo

Brushing past trouble without getting hurt pays bonus points: a dropping landing right beside the car, or a last-moment lane change away from a dropping, a car, a bus or a pothole. Close calls less than 3.5 seconds apart build a combo: each one is worth 10 points times the combo, up to x5. A hit resets the combo. The points go into the score only, never into coins. Nothing counts during the practice drive, with the shield up, or against boss attacks. Rules in `src/game/near-miss.js`.

### Horn

The horn is bought in the shop (Upgrades): level 1 (200 coins) fits the button, levels 2 (500) and 3 (1,000) recharge it in 0.8 and 0.65 of the time. Until it is bought the button is not there and its guide card never shows; the Air horn on the road works anyway (and recharges the horn if you have one). During a run the button on the right, above the pavement (or the **space bar** / **H** on a keyboard), sounds your vehicle's horn: the birds on screen flee, and for 2 seconds none come and none drop (droppings already falling still land). Then it recharges: 14 s on Relaxed, 18 s on Normal, 24 s on Real Roman. It gives no points. The Air horn pickup on the road recharges it at once. Rules in `src/powerups/horn.js`, button in `src/ui/horn-button.js`, horn voices in `src/audio/sfx.js`.

### Running a red light

At a red light the car brakes to the stop line by itself and waits for the green. Standing at the line (two yellow arrows in front of it), a **firm swipe forward** (on a keyboard, **→ twice**, quickly) takes it through on red: a way out from under the birds. Meanwhile the cars that have the green come out of the side street just past the light and cut across both lanes towards you (the far one first, then the near one): hitting one is a crash, brushing past is a close call. No new one comes out once you have gone, nor in the last moments before your green, so going right after one passes in front of you is the trick. If **Er Vigile** stands at that light it is his biggest fine (30 coins; the horn costs 10, turbo 20), unless a passenger on board makes it an emergency. It is there from the first run (it comes with the traffic lights); the first time a guide card explains it, at a different light from the red-light hint. Code in `src/encounters/red-run.js`.

### Guide

The game explains itself through one **guide**, made of identical cards (title, short text, gold arrow pointing at the thing): `src/ui/guide-card.js`.

- **Practice drive** (`src/game/tutorial.js`): before the very first run, seven lessons (steering, lanes, dropping shadows, coins and sponges, potholes and traffic, the glass). The run goes on, the card says "Your turn" and moves on by itself once the player has done what it asks; "Skip" ends it.
- **Hints** (`src/game/hints.js`): everything else is explained the first time it happens (bosses, events, passengers, power-ups, traffic, rain, zones...). The run stands still and a tap anywhere carries on; "No more hints" turns them off.

Lessons and hints are listed in `src/data/hints.js`, with the `l_*` and `h_*` texts in `src/i18n/strings.js`. Each lesson done marks the hints it makes unnecessary (`teaches`) as seen, so a practice drive skipped halfway leaves the rest to the hints. In the Options, Guide section: "Restart the guide" (forgets everything and starts again from the practice drive), hints ON/OFF, and how many cards have come up. They are saved in `piccioni-tut` and `piccioni-hints`.

**Event alerts** (`src/game/alerts.js`, `src/game/alert-watch.js`, listed in `src/data/alerts.js`): after the first card, when something is coming that can't be seen yet or needs a decision, a small sign takes the street plaque's place for a moment (icon + 2-3 words: "ROADWORKS IN 40 M", "BOSS IN 70 M", "ER VIGILE AHEAD", "THIEVING GULL!", "RUN THE RED?"...), in the big font where it fits. Nothing already in plain sight is announced (pickups on the road, rain). One at a time, by priority: the rest wait their turn (dangers for as long as the thing is still coming, then shorter), so the middle of the screen stays for banners, the combo counter and the birds. "!" only for a danger already on you, "?" for a choice. They keep quiet while the card for the same thing has still to come, even when it will only come in a later run (except dangers, which are always announced). Every alert shown sends the `pfr:alert` event with `danger` (for a sound). Options → Guide: "Event alerts" ON/OFF (`piccioni-alerts`); with them off, the old banners come back.

### The city wakes up

A new player does not meet everything at once: the first runs have only the basics (pigeons and droppings, coins, sponges, the maritozzo, traffic, potholes, traffic lights), then the city wakes up one step at a time, with one or two new things. Each step is earned with a **city challenge**, done in a single run, that grows with the player; **a completed daily mission** counts too. Either way at most one step opens per run, at game over (missions left over are kept, up to 3, for later runs). The current challenge shows on the game-over card (with the best so far) and in Progress → Missions; winning it during a run shows "CITY CHALLENGE WON!".

| Step | City challenge              | New in town                              |
| ---- | --------------------------- | ---------------------------------------- |
| 1    | drive 500 m                 | shield and moka turbo                    |
| 2    | dodge 20 droppings          | close-call combo, car wash               |
| 3    | pick up 30 coins            | passengers                               |
| 4    | drive 1.2 km                | air horn, pop-up roof, super magnet      |
| 5    | dodge 20 droppings in a row | nasone, Rome stickers                    |
| 6    | close-call combo x4         | derby, strike and market; festivals      |
| 7    | drive 2 km                  | zone bosses                              |
| 8    | dodge 50 droppings          | Coatto mode, cousin's bet                |
| 9    | eat 2 maritozzi             | thieving gull, passengers with character |
| 10   | reach a new zone            | Er Vigile, roadworks and car-free Sunday |
| 11   | score 3,000                 | dares                                    |

The horn is not on the ladder: it is bought in the shop (see above).

What opens is announced with a "New in town" card on the game-over screen and a line at the start of the next run; the first time it is met, the guide's hint explains it. Daily missions never ask for something still closed, and the trophies about it say how many challenges away it is. Players from before the ladder (a few runs, trophies, zones reached, things bought) get everything open at once. Rules and ladder in `src/progress/unlocks.js` (key `piccioni-unlocks`), announcements in `src/ui/city-news.js`; in the debug menu "The city wakes up" opens everything, restarts the ladder or climbs one step. A save from the old run-based ladder only loses the horn's step.

### Before you start

On the home screen one button, **Before you start**, with a summary of the next run (for example "Normal · +20% · bet 20"), opens one sheet with three sections: difficulty, dares and the cousin's bet. Everything takes effect as you tap it, so Back (Android's too) closes it without calling off a bet. Dares and the bet, while still closed, say within how many runs they come. Code in `src/ui/prep-sheet.js`.

### Story mode

The **Story** button on the home screen opens "Er Cielo de Roma", the story in chapters: chapter 1 for now, the other seven listed as coming soon. A chapter is an opening scene, a run with a goal and a closing scene. In the scenes the car is parked, Tarcisio (the pigeon who runs an unofficial parking racket) stands on the pavement and talks in a box at the top, typed a letter at a time in his voice; a tap shows the whole line or moves to the next, "Skip" ends the scene. During the run the lines show a little lower and move on by themselves.

**Chapter 1, Home** (Via dei Prati Fiscali, morning, "Casa" theme in C major at 112 BPM): deliver 5 maritozzi by picking them up on the road, with 3 windscreens for everyone (shop upgrades, vehicle and difficulty do not count). The chapter lays a maritozzo every 110-150 m on top of the usual ones. On the way: suspicious cooing from the rooftops, a billboard "EVERYTHING HAS A FEE. EVEN THE SKY." and a nasone: drink from it (near lane) and the game is saved, meaning a lost run is retried with the maritozzi delivered so far. Coins picked up are paid as after any run, and the first win pays 150 coins more; no dares, bet or records. After a loss Tarcisio comments (a different line for each of the first three) and "Try again" restarts without the opening scene.

Chapters are data, in `src/story/chapters.js` (scenes, goal, roadside beats by distance, music, reward), with their IT/EN text in `src/story/strings.js`: a new chapter is one more entry there, plus its theme in `STORY_TUNES` (`src/audio/tunes.js`). The rules are in `src/story/story.js`, the dialogue box in `src/story/dialogue.js`, the pictures (Tarcisio, billboard, goal count) in `src/story/draw.js`, the chapter list and end panel in `src/story/screen.js`. Chapters won and losses are saved in `piccioni-story`. The protagonist never speaks and no line gives them a gender. In the debug menu, Story section: chapter 1 with its scenes or just the run, "Win now", "Reset story".

### Christmas

The **Xmas** switch on the home screen turns on the Christmas version (remembered like the other settings, key `piccioni-xmas`): snow instead of rain, lights between the street lamps and along the shops, snow on the roofs, little firs on the pavements, the big tree in Piazza Venezia, pandoro instead of maritozzo, reindeer antlers on the cars, a Santa hat on helmets, and Jingle Bells in chiptune with sleigh bells. Drawing is in `src/render/xmas.js`, the re-worded strings in `src/i18n/xmas-strings.js` (and `TXP_XMAS` in `src/progress/strings.js`).

### December review additions

- **Coatto mode** (`src/powerups/coatto.js`): a x5 close-call combo starts 5 seconds of booming stereo, neon lights and double coins.
- **Passengers with character** (`src/passengers/quirks.js`): the influencer pays for close calls, the politician heading to Montecitorio pays only if you're on time, the pilgrim heading to San Pietro hates the horn.
- **Traffic warden** (`src/encounters/vigile.js`): stands under a "no horn" sign at some traffic lights; running his red costs the biggest fine, honking or using turbo in front of him a lighter one, unless a passenger on board makes it an emergency.
- **Nasone** (`src/world/nasone.js`): driving past the Roman fountain in the near lane rinses one dropping off the glass.
- **Cousin's bet** (`src/progress/bet.js`): before a run (the "Before you start" sheet), stake 10, 20 or 50 coins on a goal; win double.
- **Thieving gull** (`src/encounters/gull-thief.js`): goes for the maritozzo or the coins; honk or change lane to scare it off.
- **Road events** (`src/encounters/city-events.js`): Lavori Acea roadworks (a closed lane that switches sides) and Domenica ecologica car-free Sunday (no cars, more birds and joggers).
- **Dares** (`src/game/dares.js`): optional pre-run handicaps (always night, rain, broken horn, no wipers, no shadows) that raise the coins.
- **Rome stickers** (`src/progress/stickers.js`, `src/ui/album.js`): 16 stickers to find on the road; duplicates turn into coins.
- **Festivals** (`src/world/festivals.js`): Carnevale (frappe), Natale di Roma (21 April) and Ferragosto (grattachecca) switch on by date, with a switch on the home screen.
- **Music**: a home-screen loop that hands over to the run's tune on the 3-2-1, a light theme for the shop and workshop, extra layers during bosses and combos (`src/audio/music.js`, `src/audio/tunes.js`). The run's music is adaptive (`src/audio/music-layers.js`, instruments in `src/audio/instruments.js`): at the real peaks of danger (droppings falling right on the car, a shower of them close by, a boss) a shaker comes in and the bass drives (with hysteresis, so nothing flickers; on for about an eighth of a veteran's run); on the last windscreen a heart beats for a few bars, and again at each peak of danger, and the sound closes in a little; each zone dresses the lead its own way (an echo on the Lungotevere, a tambourine in Piazza Venezia, brass and a marching drum at the Fori), at night the lead echoes, rain brings a soft pad and a filter, the turbo an octave up, a passenger an off-beat "pa"; the market has an accordion, the roadworks an anvil and a jackhammer, the car-free Sunday birdsong, the derby handclaps. Short phrases in the current chord answer on the beat (next eighth, beat or bar) to the moments that matter and have no sound of their own: a new zone, a boss beaten, an event cleared, a sticker, the bet, big close-call combos (x5, x10, x25...), danger alerts; one at a time and a few seconds apart, unless a more important one comes. With the music off, danger alerts get a short effect instead. The music ducks for a moment under hits, horns, fines and the whistle (dips close together combine, the deepest wins); repeated effects vary slightly in pitch, coins climb a scale when picked up in a row, the vehicle's sounds come from where it is on screen (never hard to one side) and a limiter caps the number of voices (`src/audio/synth.js`, `src/audio/sfx.js`). The loop starts with the first touch anywhere, the empty background included, or straight away at load where the browser allows it, and comes back when you return to the app (`src/audio/synth.js`, `src/audio/menu-music.js`).
- Android back button handled (`src/device/session.js`), screen kept on during runs, "Reduce motion" option, "Install" button in Options.

### Debug menu

Add `#debug` to the address or tap the title 7 times: a menu opens to jump to a zone, trigger bosses, events and power-ups, try the sounds, load an old save, flip through or reset the hints, or wipe everything.

## Building

```
npm ci          # once
npm run build   # src/ -> index.html
npm run dev     # dev server at http://localhost:8080 (unbundled modules)
npm test        # automated tests
npm run check   # format, lint, tests, and a check that index.html is up to date
```

`index.html` at the root is the whole game in one page, the one GitHub Pages serves: `tools/build.mjs` bundles `src/main.js` with esbuild and pastes it into `src/shell.html`. Rebuild it and commit it after every change to the sources.

Do not run prettier on `src/shell.html`: the whitespace between panel elements changes the page (that is why it is in `.prettierignore`).

### Checking that a refactor changes nothing

`tools/golden/` plays about 170 automatic, reproducible games (every debug-menu button, long runs per vehicle and difficulty, a new player's first runs, every menu button) on an `index.html` and records the picture, the page, the audio calls, the vibrations and the final save at every step. Record the build from before and the one from after, then compare:

```
node tools/golden/run.mjs /tmp/before.html /tmp/before.json
node tools/golden/run.mjs index.html /tmp/after.json
node tools/golden/cmp.mjs /tmp/before.json /tmp/after.json
```

It needs Playwright with Chromium (not one of the project's dependencies; `PLAYWRIGHT=/path/to/playwright/index.js` if it is not installed here). Details at the top of `tools/golden/run.mjs`.

### Installable app

`manifest.webmanifest`, `sw.js` and `icons/` make the game installable and playable offline. Icons are rebuilt with `python3 tools/make-icons.py icons`. If the manifest or icons change, bump the `?v=` on the manifest link in `src/shell.html`, or phones that already have the app keep showing the old ones.

## Code layout

```
src/
  main.js      start-up: wires everything in order and starts the frame loop
  shell.html   page, CSS and panels; the build pastes the game in at /*__GAME__*/

  core/        building blocks with no game rules: storage (localStorage), dom, util, color, events, screen
  data/        save (coins and purchases), settings, palettes, hints (the guide's list)
  i18n/        strings (every IT and EN text), xmas-strings (Christmas texts), index (tr, format)

  game/        the run itself: state (all state), loop, update, flow, input, layout, damage,
               difficulty, economy, near-miss (close-call combo), tutorial, hints, alerts, dares,
               zone-progress, progress-setup, extras (the later features, hooked into the run from one place)
  world/       zone-map, zones, scenery, weather, daylight
  entities/    birds, droppings, obstacles, pickups, carwash
  powerups/    car-powers (shield, turbo), road-powerups, horn, coffee-break
  encounters/  boss, road-events (derby, strike, market) and their drawing, red-run (running a red light)
  passengers/  passengers and their drawing
  vehicles/    vehicles (catalogue), cars, bikes (pixel art)

  render/      drawing only: frame, backdrop, road, landmarks, trees, props, traffic, player,
               droppings, pickups, powerups, carwash, hud, outline (black contour), xmas
  audio/       synth, sfx, sfx-extras, music, music-layers, instruments, tunes, menu-music, ambience, engine, gearbox, engine-setup
  ui/          screens (home, game over, options), shop, guide-card, horn-button, prep-sheet ("Before you start"),
               city-news ("New in town")
  progress/    daily missions, trophies, medals, stats, unlocks (the city wakes up)
  story/       story mode: chapters (the chapters as data), strings (IT/EN text), story (rules), dialogue,
               draw, screen, save
  workshop/    workshop, records, sharing
  device/      install, vibration, back button and screen wake lock (session.js)
  debug/       debug menu

tests/         automated checks (node --test)
tools/         build.mjs, dev.mjs, make-icons.py, golden/ (before/after check for a refactor, see below)
third_party/pixelfx/   the effects library (MIT), vendored in the repository
```

How it fits together:

- **State.** Everything that changes during a run lives in `game/state.js`, in named objects (`run`, `world`, `player`, `shield`, `turbo`, `bossFight`...).
- **Loop.** Each frame, `game/loop.js` calls `update(dt)` (`game/update.js`, a list of named steps) and then `render/frame.js`. Rules do not draw, and drawing does not change rules.
- **Features around the run.** Missions, workshop, vibration and engines follow the run through a few hooks and the events `pfr:boss`, `pfr:event`, `pfr:power` (`core/events.js`).
- **Text.** Every string exists in Italian and English (`i18n/strings.js`, `progress/strings.js`); a test checks that both languages have the same keys. Rome street and place names stay Italian in both.
- **Graphics.** Everything is drawn into a pixelfx frame 240 pixels wide; effects (birds, explosions, confetti...) come from pixelfx. Characters and important objects get a one-pixel black outline (`render/outline.js`); the same silhouette covers the light behind it, and headlights and street lamps are cones with their pool on the ground (`render/lights.js`).
- **Sound.** Effects, chiptune music and engines are made with Web Audio, with no audio files.
- **Shared helpers.** Small things that many modules need are written once; look here before writing another:
  - `core/util.js`: `rnd`, `pick`, `randomSeed` (an effect's seed), `randomLane`, `clamp`, `lerp`, `keepIf`.
  - `core/dom.js`: `$`, `makeEl`, `hide`, `focusOn`, `choiceButton` (one option of a choice).
  - `core/screen.js`: `fill`, `painter`, and for the menus' pictures `drawInNewFrame`, `frameImage`, `imageCanvas`.
  - `core/color.js`: `hexColours` (a table of `"#rrggbb"` strings as frame colours), `mixColor`.
  - `i18n/index.js`: `tr`, `format`, `locale`, `formatNumber`, `formatDistance`.
  - `game/state.js`: `driving()` (on the road or in the 3-2-1), `addFx`.
  - `entities/pickups.js`: `placeItem`, `placeCoinRow`; `entities/obstacles.js`: `makeObstacle`, `makeTrafficLight`, `makeCarWash`, `clearLightsAndWashes`.
  - `audio/synth.js`: `tone`, `noise`, `honk`, and `noiseVoice`, the one way a burst of noise is built.
  - `render/player.js`: `drawCarTimerBar`; `render/hud.js`: `drawHudTimerBar`; `game/near-miss.js`: `showBigCounter`.
  - `debug/debug-menu.js`: `debugInRun(fn)` for a debug button that forces something on the road.

## Saves

Everything stays in the browser's `localStorage`. The keys are still called `piccioni-*`, after the game's first name: **do not rename them**, or players lose their progress. They are listed in `src/core/storage.js`. Saves from older versions are completed on load (`normaliseSave`, `normaliseProgress`, `normaliseLooks`), with tests in `tests/saves.test.js`.

## Credits

Pixel effects by [pixelfx](https://github.com/patch-gg/pixelfx) (MIT License, © 2026 Patch, Hugo Duprez). The part used is in `third_party/pixelfx/` with its licence and notice, and a copy is bundled into `index.html`.
