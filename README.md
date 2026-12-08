# Prati Fiscali Rush

Mini gioco pixel art per telefono (verticale): guida per Roma, tra Jonio e Via dei Prati Fiscali, schivando i regali dei piccioni. Italiano e inglese, con selettore in gioco.

A pixel-art phone game (portrait): drive through Rome, from Jonio to Via dei Prati Fiscali, dodging pigeon droppings. Italian and English, switchable in game.

**Gioca / Play:** https://0ne-ctrl.github.io/prati_fiscali_rush/

## Come si costruisce / Build

```
npm ci          # una volta / once
npm run build   # src/ -> index.html
npm run dev     # server di sviluppo / dev server, http://localhost:8080 (moduli non impacchettati / unbundled modules)
npm test        # test automatici / automated tests
npm run check   # formato, lint, test, e index.html aggiornato / format, lint, tests, and index.html up to date
```

`index.html` nella radice è il gioco completo in un'unica pagina, quella che GitHub Pages serve: `tools/build.mjs` impacchetta `src/main.js` con esbuild e lo incolla dentro `src/shell.html`. Dopo ogni modifica ai sorgenti va rigenerato e messo nel commit.

`index.html` at the root is the whole game in one page, the one GitHub Pages serves: `tools/build.mjs` bundles `src/main.js` with esbuild and pastes it into `src/shell.html`. Rebuild and commit it after every change to the sources.

## Struttura / Layout

```
src/
  main.js      avvio / start-up: wires everything in order and starts the frame loop
  shell.html   pagina, CSS e pannelli / page, CSS and panels; the build pastes the game in at /*__GAME__*/

  core/        mattoni senza regole di gioco / building blocks with no game rules
               storage (localStorage), dom, util, color, events, screen
  data/        save (monete e acquisti / coins and purchases), settings, palettes
  i18n/        strings (tutti i testi IT e EN / every string), index (tr, format)

  game/        la partita / the run itself
               state (tutto lo stato / all state), loop, update, flow, input, layout,
               damage, difficulty, economy, tutorial, hints, zone-progress, progress-setup
  world/       zone-map, zones, scenery, weather, daylight
  entities/    birds, droppings, obstacles, pickups, carwash
  powerups/    car-powers (scudo, turbo / shield, turbo), road-powerups, coffee-break
  encounters/  boss, road-events (derby, sciopero, mercato) + drawing
  passengers/  passengers, draw
  vehicles/    vehicles (catalogo / catalogue), cars, bikes (pixel art)

  render/      solo disegno / drawing only: frame, backdrop, road, landmarks, trees, props,
               traffic, player, droppings, pickups, powerups, carwash, hud
  audio/       synth, sfx, music (MusicPlayer), ambience (LoopingSound), engine, gearbox, engine-setup
  ui/          screens (home, game over, opzioni), shop
  progress/    missioni, trofei, statistiche / missions, trophies, stats
  workshop/    officina, record, condivisione / workshop, records, sharing
  device/      installazione e vibrazione / install and vibration
  debug/       menu di debug / debug menu

tests/         controlli automatici / automated checks (node --test)
tools/         build.mjs, dev.mjs, make-icons.py
third_party/pixelfx/   la libreria degli effetti (MIT) / the effects library, vendored
```

Come è organizzato / How it fits together:

- **Stato / State.** Tutto ciò che cambia durante una partita sta in `game/state.js`, in oggetti con nome (`run`, `world`, `player`, `shield`, `turbo`, `bossFight`...). / Everything that changes during a run lives in `game/state.js`, in named objects.
- **Ciclo / Loop.** `game/loop.js` chiama a ogni fotogramma `update(dt)` (`game/update.js`, un elenco di passi con nome) e poi `render/frame.js`. Le regole non disegnano e il disegno non cambia le regole. / Each frame calls `update(dt)`, a list of named steps, then `render/frame.js`. Rules do not draw, drawing does not change rules.
- **Funzioni attorno alla partita / Features around the run.** Missioni, officina, vibrazione e motori ascoltano la partita tramite pochi agganci e gli eventi `pfr:boss`, `pfr:event`, `pfr:power` (`core/events.js`). / Missions, workshop, vibration and engines follow the run through a few hooks and those events.
- **Testi / Text.** Ogni frase esiste in italiano e in inglese (`i18n/strings.js`, `progress/strings.js`); un test controlla che le due lingue abbiano le stesse chiavi. / Every string exists in both languages; a test checks the keys match.
- **Grafica / Graphics.** Tutto è disegnato in un fotogramma pixelfx di 240 pixel di larghezza; gli effetti (uccelli, esplosioni, coriandoli...) vengono da pixelfx. / Everything is drawn into a 240-pixel-wide pixelfx frame; effects come from pixelfx.
- **Suoni / Sound.** Effetti, musica chiptune e motori sono generati con Web Audio, senza file audio. / Effects, chiptune music and engines are made with Web Audio, no audio files.

## Salvataggi / Saves

Tutto resta nel `localStorage` del browser. Le chiavi si chiamano ancora `piccioni-*`, dal primo nome del gioco: **non vanno rinominate**, altrimenti chi gioca perde i progressi. L'elenco è in `src/core/storage.js`. I salvataggi delle versioni precedenti vengono completati al caricamento (`normaliseSave`, `normaliseProgress`, `normaliseLooks`), con test in `tests/saves.test.js`.

Everything stays in the browser's `localStorage`. The keys are still called `piccioni-*`, after the game's first name: **do not rename them**, or players lose their progress. They are listed in `src/core/storage.js`. Saves from older versions are completed on load, with tests in `tests/saves.test.js`.

## Clacson / Horn

Durante la corsa il tasto a destra, sopra il marciapiede (o **H** da tastiera), suona il clacson del proprio veicolo: gli uccelli sullo schermo scappano e per 2 secondi non ne arrivano altri e nessuno sgancia (le cacche già in aria cadono lo stesso). Poi si ricarica: 14 s rilassato, 18 s normale, 24 s romano vero. Niente punti. La Supertromba sulla strada (il vecchio power-up "clacson") lo ricarica subito. Regole in `src/powerups/horn.js`, tasto in `src/ui/horn-button.js`, voci in `src/audio/sfx.js`.

During a run the button on the right, above the pavement (or **H** on a keyboard), sounds your vehicle's horn: the birds on screen flee, and for 2 seconds none come and none drop (droppings already falling still land). Then it recharges: 14 s relaxed, 18 s normal, 24 s romano vero. No points. The Air horn pickup on the road (the old "horn" power-up) recharges it at once. Rules in `src/powerups/horn.js`, button in `src/ui/horn-button.js`, voices in `src/audio/sfx.js`.

## Guida / Guide

Il gioco si spiega da solo con un'unica **guida**, fatta di schede tutte uguali (titolo, testo breve, freccia dorata sulla cosa di cui si parla): `src/ui/guide-card.js`.

- **Giro di prova** (`src/game/tutorial.js`): prima della primissima corsa, sette lezioni (sterzare, corsie, ombre delle cacche, monete e spugne, buche e traffico, vetro). La corsa continua, la scheda dice "Tocca a te" e passa alla successiva da sola quando hai fatto quello che chiede; "Salta" la chiude.
- **Suggerimenti** (`src/game/hints.js`): tutto il resto viene spiegato la prima volta che succede (boss, eventi, passeggeri, power-up, traffico, pioggia, zone...). La corsa si ferma e un tocco ovunque riparte; "Basta consigli" li spegne.

Le lezioni e i suggerimenti sono elencati in `src/data/hints.js`, testi `l_*` e `h_*` in `src/i18n/strings.js`. Ogni lezione completata segna come già visti i suggerimenti che rende inutili (`teaches`), quindi chi salta il giro di prova a metà riceve il resto come suggerimenti. Dalle Opzioni (sezione Guida): "Ricomincia la guida" (dimentica tutto e riparte dal giro di prova), suggerimenti SÌ/NO, quante schede sono state scoperte. Salvataggio invariato: `piccioni-tut` e `piccioni-hints`.

The game explains itself through one **guide**, made of identical cards (title, short text, gold arrow on the thing): `src/ui/guide-card.js`.

- **Practice drive** (`src/game/tutorial.js`): before the very first run, seven lessons (steering, lanes, dropping shadows, coins and sponges, potholes and traffic, the glass). The run goes on, the card says "Your turn" and moves on by itself once the player has done what it asks; "Skip" ends it.
- **Hints** (`src/game/hints.js`): everything else is explained the first time it happens. The run stands still and a tap anywhere carries on; "No more hints" turns them off.

Lessons and hints are listed in `src/data/hints.js`, texts `l_*` and `h_*` in `src/i18n/strings.js`. Each lesson done marks the hints it makes unnecessary (`teaches`) as seen, so a drive skipped halfway leaves the rest to the hints. In the options (Guide section): "Restart the guide" (forgets everything and starts again from the practice drive), hints ON/OFF, and how many cards have come up. The save is unchanged: `piccioni-tut` and `piccioni-hints`.

## Natale / Christmas

Lo switch **Natale** nella schermata iniziale accende la versione natalizia (ricordata come le altre impostazioni, chiave `piccioni-xmas`): neve al posto della pioggia, luci tra i lampioni e sulle vetrine, neve sui tetti, alberelli sui marciapiedi, il grande albero di Piazza Venezia, il pandoro al posto del maritozzo, corna da renna sulle macchine e cappello da Babbo Natale sui caschi, e Jingle Bells in chiptune con i sonagli. Il disegno è in `src/render/xmas.js`, i testi che cambiano in `src/i18n/xmas-strings.js` (e `TXP_XMAS` in `src/progress/strings.js`).

The **Xmas** switch on the home screen turns on the Christmas version (remembered like the other settings, key `piccioni-xmas`): snow instead of rain, lights between the street lamps and along the shops, snow on the roofs, little firs on the pavements, the big tree in Piazza Venezia, pandoro instead of maritozzo, reindeer antlers on the cars and a Santa hat on helmets, and Jingle Bells in chiptune with sleigh bells. Drawing is in `src/render/xmas.js`, the re-worded strings in `src/i18n/xmas-strings.js` (and `TXP_XMAS` in `src/progress/strings.js`).

## Debug

Aggiungi `#debug` all'indirizzo oppure tocca 7 volte il titolo: si apre un menu per saltare a una zona, provocare boss, eventi e power-up, provare i suoni, caricare un salvataggio vecchio, sfogliare o azzerare i suggerimenti, o azzerare tutto.

Add `#debug` to the address or tap the title 7 times: a menu to jump to a zone, trigger bosses, events and power-ups, try the sounds, load an old save, flip through or reset the hints, or wipe everything.

## App installabile / Installable app

`manifest.webmanifest`, `sw.js` e `icons/` rendono il gioco installabile e giocabile offline; le icone si rigenerano con `python3 tools/make-icons.py icons`.

`manifest.webmanifest`, `sw.js` and `icons/` make the game installable and playable offline; icons are rebuilt with `python3 tools/make-icons.py icons`.

## Licenze / Credits

Effetti grafici realizzati con [pixelfx](https://github.com/patch-gg/pixelfx) (MIT License, © 2026 Patch, Hugo Duprez). La parte usata è in `third_party/pixelfx/` con licenza e note, e una copia è inclusa in `index.html`.

Pixel effects by [pixelfx](https://github.com/patch-gg/pixelfx) (MIT License, © 2026 Patch, Hugo Duprez). The part used is in `third_party/pixelfx/` with its licence and notice, and a copy is bundled into `index.html`.
