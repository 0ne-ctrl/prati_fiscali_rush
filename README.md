# Prati Fiscali Rush

**Italiano** · [English](README.en.md)

Mini gioco pixel art per telefono, in verticale: guidi per Roma, da Jonio a Via dei Prati Fiscali, schivando i regali dei piccioni. Il gioco è in italiano e in inglese, con un selettore della lingua.

**Gioca:** https://0ne-ctrl.github.io/prati_fiscali_rush/

Si può installare come app sul telefono e funziona anche offline.

## Indice

- [Nel gioco](#nel-gioco)
- [Come si costruisce](#come-si-costruisce)
- [Struttura del codice](#struttura-del-codice)
- [Salvataggi](#salvataggi)
- [Licenze](#licenze)

## Nel gioco

### Combo da brivido

Passare vicinissimo ai guai senza farsi male dà punti extra: una cacca che cade proprio accanto alla macchina, oppure un cambio di corsia all'ultimo momento davanti a una cacca, un'auto, un autobus o una buca. I brividi a meno di 3,5 secondi l'uno dall'altro fanno combo: ognuno vale 10 punti per il numero della combo, fino a x5. Un colpo azzera la combo. I punti vanno solo nel punteggio, non nelle monete. Non contano nel giro di prova, con lo scudo attivo o contro gli attacchi dei boss. Regole in `src/game/near-miss.js`.

### Clacson

Durante la corsa il tasto a destra, sopra il marciapiede (o **H** da tastiera), suona il clacson del proprio veicolo: gli uccelli sullo schermo scappano e per 2 secondi non ne arrivano altri e nessuno sgancia (le cacche già in aria cadono lo stesso). Poi si ricarica: 14 s in modalità Rilassata, 18 s in Normale, 24 s in Romano vero. Non dà punti. La Supertromba sulla strada lo ricarica subito. Regole in `src/powerups/horn.js`, tasto in `src/ui/horn-button.js`, voci dei clacson in `src/audio/sfx.js`.

### Guida

Il gioco si spiega da solo con un'unica **guida**, fatta di schede tutte uguali (titolo, testo breve, freccia dorata sulla cosa di cui si parla): `src/ui/guide-card.js`.

- **Giro di prova** (`src/game/tutorial.js`): prima della primissima corsa, sette lezioni (sterzare, corsie, ombre delle cacche, monete e spugne, buche e traffico, vetro). La corsa continua, la scheda dice "Tocca a te" e passa alla successiva da sola quando hai fatto quello che chiede; "Salta" la chiude.
- **Suggerimenti** (`src/game/hints.js`): tutto il resto viene spiegato la prima volta che succede (boss, eventi, passeggeri, power-up, traffico, pioggia, zone...). La corsa si ferma e un tocco ovunque riparte; "Basta consigli" li spegne.

Le lezioni e i suggerimenti sono elencati in `src/data/hints.js`, con i testi `l_*` e `h_*` in `src/i18n/strings.js`. Ogni lezione completata segna come già visti i suggerimenti che rende inutili (`teaches`), quindi chi salta il giro di prova a metà riceve il resto come suggerimenti. Nelle Opzioni, sezione Guida: "Ricomincia la guida" (dimentica tutto e riparte dal giro di prova), suggerimenti SÌ/NO e quante schede sono state scoperte. Si salvano in `piccioni-tut` e `piccioni-hints`.

### Natale

Lo switch **Natale** nella schermata iniziale accende la versione natalizia (ricordata come le altre impostazioni, chiave `piccioni-xmas`): neve al posto della pioggia, luci tra i lampioni e sulle vetrine, neve sui tetti, alberelli sui marciapiedi, il grande albero di Piazza Venezia, il pandoro al posto del maritozzo, corna da renna sulle macchine, cappello da Babbo Natale sui caschi e Jingle Bells in chiptune con i sonagli. Il disegno è in `src/render/xmas.js`, i testi che cambiano in `src/i18n/xmas-strings.js` (e `TXP_XMAS` in `src/progress/strings.js`).

### Menu di debug

Aggiungi `#debug` all'indirizzo oppure tocca 7 volte il titolo: si apre un menu per saltare a una zona, provocare boss, eventi e power-up, provare i suoni, caricare un salvataggio vecchio, sfogliare o azzerare i suggerimenti, o azzerare tutto.

## Come si costruisce

```
npm ci          # una volta sola
npm run build   # src/ -> index.html
npm run dev     # server di sviluppo su http://localhost:8080 (moduli non impacchettati)
npm test        # test automatici
npm run check   # formato, lint, test, e controllo che index.html sia aggiornato
```

`index.html` nella radice è il gioco completo in un'unica pagina, quella che GitHub Pages serve: `tools/build.mjs` impacchetta `src/main.js` con esbuild e lo incolla dentro `src/shell.html`. Dopo ogni modifica ai sorgenti va rigenerato e messo nel commit.

Non passare `src/shell.html` a prettier: gli spazi tra gli elementi dei pannelli cambiano la pagina (per questo è in `.prettierignore`).

### App installabile

`manifest.webmanifest`, `sw.js` e `icons/` rendono il gioco installabile e giocabile offline. Le icone si rigenerano con `python3 tools/make-icons.py icons`. Se cambiano manifest o icone, aumenta il `?v=` del link al manifest in `src/shell.html`, altrimenti i telefoni che hanno già l'app continuano a vedere quelli vecchi.

## Struttura del codice

```
src/
  main.js      avvio: collega tutto nell'ordine giusto e fa partire il ciclo dei fotogrammi
  shell.html   pagina, CSS e pannelli; la build incolla il gioco al posto di /*__GAME__*/

  core/        mattoni senza regole di gioco: storage (localStorage), dom, util, color, events, screen
  data/        save (monete e acquisti), settings, palettes, hints (elenco della guida)
  i18n/        strings (tutti i testi IT ed EN), xmas-strings (testi di Natale), index (tr, format)

  game/        la partita: state (tutto lo stato), loop, update, flow, input, layout, damage,
               difficulty, economy, near-miss (combo da brivido), tutorial, hints,
               zone-progress, progress-setup
  world/       zone-map, zones, scenery, weather, daylight
  entities/    birds, droppings, obstacles, pickups, carwash
  powerups/    car-powers (scudo, turbo), road-powerups, horn (clacson), coffee-break
  encounters/  boss, road-events (derby, sciopero, mercato) e il loro disegno
  passengers/  passeggeri e il loro disegno
  vehicles/    vehicles (catalogo), cars, bikes (pixel art)

  render/      solo disegno: frame, backdrop, road, landmarks, trees, props, traffic, player,
               droppings, pickups, powerups, carwash, hud, outline (contorno nero), xmas
  audio/       synth, sfx, music, tunes, menu-music, ambience, engine, gearbox, engine-setup
  ui/          screens (home, fine corsa, opzioni), shop, guide-card, horn-button
  progress/    missioni giornaliere, trofei, medaglie, statistiche
  workshop/    officina, record, condivisione
  device/      installazione, vibrazione, tasto indietro e schermo sempre acceso (session.js)
  debug/       menu di debug

tests/         controlli automatici (node --test)
tools/         build.mjs, dev.mjs, make-icons.py
third_party/pixelfx/   la libreria degli effetti (MIT), inclusa nel repository
```

Come è organizzato:

- **Stato.** Tutto ciò che cambia durante una partita sta in `game/state.js`, in oggetti con nome (`run`, `world`, `player`, `shield`, `turbo`, `bossFight`...).
- **Ciclo.** `game/loop.js` chiama a ogni fotogramma `update(dt)` (`game/update.js`, un elenco di passi con nome) e poi `render/frame.js`. Le regole non disegnano e il disegno non cambia le regole.
- **Funzioni attorno alla partita.** Missioni, officina, vibrazione e motori seguono la partita tramite pochi agganci e gli eventi `pfr:boss`, `pfr:event`, `pfr:power` (`core/events.js`).
- **Testi.** Ogni frase esiste in italiano e in inglese (`i18n/strings.js`, `progress/strings.js`); un test controlla che le due lingue abbiano le stesse chiavi. I nomi di strade e luoghi di Roma restano in italiano in tutte e due.
- **Grafica.** Tutto è disegnato in un fotogramma pixelfx largo 240 pixel; gli effetti (uccelli, esplosioni, coriandoli...) vengono da pixelfx. I personaggi e gli oggetti importanti hanno un contorno nero di un pixel (`render/outline.js`).
- **Suoni.** Effetti, musica chiptune e motori sono generati con Web Audio, senza file audio.

## Salvataggi

Tutto resta nel `localStorage` del browser. Le chiavi si chiamano ancora `piccioni-*`, dal primo nome del gioco: **non vanno rinominate**, altrimenti chi gioca perde i progressi. L'elenco è in `src/core/storage.js`. I salvataggi delle versioni precedenti vengono completati al caricamento (`normaliseSave`, `normaliseProgress`, `normaliseLooks`), con i test in `tests/saves.test.js`.

## Licenze

Effetti grafici realizzati con [pixelfx](https://github.com/patch-gg/pixelfx) (MIT License, © 2026 Patch, Hugo Duprez). La parte usata è in `third_party/pixelfx/` con licenza e note, e una copia è inclusa in `index.html`.
