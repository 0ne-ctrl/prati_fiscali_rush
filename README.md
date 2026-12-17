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

Il clacson si compra nel negozio (Potenziamenti): il livello 1 (200 monete) monta il tasto, il 2 (500) e il 3 (1.000) lo ricaricano in 0,8 e 0,65 del tempo. Finché non lo compri il tasto non c'è e la sua scheda della guida non compare; la Supertromba sulla strada funziona lo stesso (e se hai il clacson lo ricarica). Durante la corsa il tasto a destra, sopra il marciapiede (o **barra spaziatrice** / **H** da tastiera), suona il clacson del proprio veicolo: gli uccelli sullo schermo scappano e per 2 secondi non ne arrivano altri e nessuno sgancia (le cacche già in aria cadono lo stesso). Poi si ricarica: 14 s in modalità Rilassata, 18 s in Normale, 24 s in Romano vero. Non dà punti. La Supertromba sulla strada lo ricarica subito. Regole in `src/powerups/horn.js`, tasto in `src/ui/horn-button.js`, voci dei clacson in `src/audio/sfx.js`.

### Bruciare il rosso

Al semaforo rosso la macchina frena da sola alla linea e aspetta il verde. Ferma alla linea (due frecce gialle davanti al muso), uno **swipe deciso in avanti** (da tastiera **→ due volte**, svelto) la fa passare col rosso: utile per uscire da sotto gli uccelli. Intanto dalla traversa oltre il semaforo escono le macchine che hanno il verde e tagliano le due corsie verso di te (prima la lontana, poi la vicina): prenderne una è un incidente, sfiorarla è un brivido. Non ne escono di nuove dopo che sei partito, né negli ultimi istanti prima del tuo verde, quindi basta partire appena una ti passa davanti. Se a quel semaforo c'è **Er Vigile** è la sua multa più salata (30 monete; il clacson costa 10, il turbo 20), salvo emergenza con passeggero a bordo. C'è dalla prima corsa (arriva con i semafori); la prima volta lo spiega una scheda della guida, a un semaforo diverso da quello del suggerimento sul rosso. Codice in `src/encounters/red-run.js`.

### Guida

Il gioco si spiega da solo con un'unica **guida**, fatta di schede tutte uguali (titolo, testo breve, freccia dorata sulla cosa di cui si parla): `src/ui/guide-card.js`.

- **Giro di prova** (`src/game/tutorial.js`): prima della primissima corsa, sette lezioni (sterzare, corsie, ombre delle cacche, monete e spugne, buche e traffico, vetro). La corsa continua, la scheda dice "Tocca a te" e passa alla successiva da sola quando hai fatto quello che chiede; "Salta" la chiude.
- **Suggerimenti** (`src/game/hints.js`): tutto il resto viene spiegato la prima volta che succede (boss, eventi, passeggeri, power-up, traffico, pioggia, zone...). La corsa si ferma e un tocco ovunque riparte; "Basta consigli" li spegne.

Le lezioni e i suggerimenti sono elencati in `src/data/hints.js`, con i testi `l_*` e `h_*` in `src/i18n/strings.js`. Ogni lezione completata segna come già visti i suggerimenti che rende inutili (`teaches`), quindi chi salta il giro di prova a metà riceve il resto come suggerimenti. Nelle Opzioni, sezione Guida: "Ricomincia la guida" (dimentica tutto e riparte dal giro di prova), suggerimenti SÌ/NO e quante schede sono state scoperte. Si salvano in `piccioni-tut` e `piccioni-hints`.

**Avvisi eventi** (`src/game/alerts.js`, `src/game/alert-watch.js`, elenco in `src/data/alerts.js`): dopo la prima scheda, quando arriva qualcosa che ancora non si vede o su cui decidere, un cartellino prende per un attimo il posto della targa della via (icona + 2-3 parole: "LAVORI TRA 40 M", "BOSS TRA 70 M", "ER VIGILE AVANTI", "GABBIANO LADRO!", "PASSI COL ROSSO?"...), in caratteri grandi se ci stanno. Niente avvisi per ciò che è già sotto gli occhi (power-up sulla strada, pioggia). Uno alla volta, per priorità: gli altri aspettano il loro turno (i pericoli finché la cosa è ancora in arrivo, poi più brevi); così il centro dello schermo resta a banner, contatore e piccioni. "!" solo per un pericolo già addosso, "?" per una scelta. Tacciono finché la scheda della stessa cosa deve ancora uscire, anche se uscirà in una corsa successiva (tranne i pericoli, che si annunciano comunque). Ogni avviso mostrato manda l'evento `pfr:alert` con `danger` (per un suono). Opzioni → Guida: "Avvisi eventi" SÌ/NO (`piccioni-alerts`); spenti, tornano i vecchi banner.

### La città si sveglia

Chi comincia non trova tutto subito: nelle prime corse ci sono solo le basi (piccioni e cacche, monete, spugne, maritozzo, traffico, buche, semafori), poi la città si sveglia un gradino alla volta, con una o due novità. Ogni gradino si conquista con una **sfida della città**, da fare in una sola corsa, che cresce col giocatore; in alternativa vale anche **una missione del giorno completata**. In ogni caso arriva al massimo un gradino per corsa, a fine corsa (le missioni avanzate restano da parte, fino a 3, per le corse dopo). La sfida in corso si vede nella scheda a fine corsa (con il record) e in Progressi → Missioni; quando la vinci in corsa compare "SFIDA DELLA CITTÀ VINTA!".

| Gradino | Sfida della città        | Novità                                      |
| ------- | ------------------------ | ------------------------------------------- |
| 1       | percorri 500 m           | scudo e moka turbo                          |
| 2       | schiva 20 cacche         | combo da brivido, autolavaggio              |
| 3       | raccogli 30 monete       | passeggeri                                  |
| 4       | percorri 1,2 km          | Supertromba, tettuccio, super calamita      |
| 5       | schiva 20 cacche di fila | nasone, figurine di Roma                    |
| 6       | combo da brivido x4      | derby, sciopero e mercato; feste            |
| 7       | percorri 2 km            | boss di fine zona                           |
| 8       | schiva 50 cacche         | modalità Coatto, scommessa col cugino       |
| 9       | mangia 2 maritozzi       | gabbiano ladro, passeggeri con carattere    |
| 10      | arriva in una nuova zona | Er Vigile, lavori Acea e domenica ecologica |
| 11      | fai 3.000 punti          | sfizi                                       |

Il clacson non è sulla scala: si compra nel negozio (vedi sopra).

Quello che si sblocca viene annunciato con la scheda "Novità in città" a fine corsa e con una riga all'inizio della corsa dopo; la prima volta che si incontra, il suggerimento della guida lo spiega. Le missioni del giorno non chiedono cose ancora chiuse e i trofei relativi dicono fra quante sfide arrivano. Chi giocava già prima (qualche corsa, trofei, zone raggiunte, acquisti) trova tutto sbloccato subito. Regole e scala in `src/progress/unlocks.js` (chiave `piccioni-unlocks`), annunci in `src/ui/city-news.js`; nel menu di debug "La città si sveglia" sblocca tutto, ricomincia la scala o sale di un gradino. Un salvataggio della vecchia scala a corse perde solo il gradino del clacson.

### Prima di partire

Nella schermata iniziale un solo pulsante, **Prima di partire**, con il riassunto della prossima corsa (per esempio "Normale · +20% · scommessa 20"), apre un unico pannello con tre sezioni: difficoltà, sfizi e scommessa col cugino. Tutto vale appena lo tocchi, quindi Indietro (anche quello di Android) chiude senza annullare una scommessa fatta. Sfizi e scommessa, finché sono chiusi, dicono entro quante corse arrivano. Codice in `src/ui/prep-sheet.js`.

### Modalità storia

Il pulsante **Storia** nella schermata iniziale apre "Er Cielo de Roma", la storia a capitoli: per ora c'è il capitolo 1, gli altri sette sono elencati come "in arrivo". Un capitolo è una scena iniziale, una corsa con un obiettivo e una scena finale. Nelle scene la macchina è parcheggiata, Tarcisio (il piccione parcheggiatore abusivo) è sul marciapiede e parla in un riquadro in alto, una lettera alla volta con la sua voce; un tocco mostra la battuta intera o passa alla successiva, "Salta" chiude la scena. Durante la corsa le battute compaiono un po' più in basso e vanno avanti da sole.

**Capitolo 1, Casa** (Via dei Prati Fiscali, mattina, musica "Casa" in Do maggiore a 112 BPM): consegna 5 maritozzi raccogliendoli per strada, con 3 parabrezza uguali per tutti (gli acquisti del negozio, il veicolo e la difficoltà non contano). Il capitolo mette un maritozzo sulla strada ogni 110-150 m, oltre a quelli normali. Lungo la strada: un tubare sospetto dai tetti, un cartellone "QUI SI PAGA TUTTO. PURE IL CIELO." e un nasone: bevendo (corsia vicina) la partita è salvata, cioè se perdi riprovi con i maritozzi consegnati fin lì. Le monete raccolte si incassano come in ogni corsa, la prima vittoria vale 150 monete in più; niente sfizi, scommessa o record. Se perdi, Tarcisio commenta (una frase diversa per le prime tre volte) e "Riprova" riparte senza la scena iniziale.

I capitoli sono dati, in `src/story/chapters.js` (scene, obiettivo, eventi lungo la strada per distanza, musica, premio), con i testi IT/EN in `src/story/strings.js`: un capitolo nuovo è una voce in più lì, più il suo tema in `STORY_TUNES` (`src/audio/tunes.js`). Le regole sono in `src/story/story.js`, il riquadro dei dialoghi in `src/story/dialogue.js`, i disegni (Tarcisio, cartellone, contatore) in `src/story/draw.js`, l'elenco e il pannello di fine capitolo in `src/story/screen.js`. Capitoli vinti e sconfitte si salvano in `piccioni-story`. Il protagonista non parla mai e nessuna battuta ne indica il genere. Nel menu di debug, sezione Storia: capitolo 1 con le scene o solo la corsa, "Vinci ora", "Azzera storia".

### Natale

Lo switch **Natale** nella schermata iniziale accende la versione natalizia (ricordata come le altre impostazioni, chiave `piccioni-xmas`): neve al posto della pioggia, luci tra i lampioni e sulle vetrine, neve sui tetti, alberelli sui marciapiedi, il grande albero di Piazza Venezia, il pandoro al posto del maritozzo, corna da renna sulle macchine, cappello da Babbo Natale sui caschi e Jingle Bells in chiptune con i sonagli. Il disegno è in `src/render/xmas.js`, i testi che cambiano in `src/i18n/xmas-strings.js` (e `TXP_XMAS` in `src/progress/strings.js`).

### Novità della revisione di dicembre

- **Modalità Coatto** (`src/powerups/coatto.js`): a combo da brivido x5 partono 5 secondi di stereo a palla, luci al neon e monete doppie.
- **Passeggeri con carattere** (`src/passengers/quirks.js`): l'influencer paga i brividi, il politico per Montecitorio paga solo se arrivi in tempo, il pellegrino per San Pietro odia il clacson.
- **Er Vigile** (`src/encounters/vigile.js`): sotto il cartello "divieto di clacson" a certi semafori; bruciargli il rosso costa la multa più salata, clacson o turbo davanti a lui una più leggera, salvo emergenza con passeggero a bordo.
- **Er nasone** (`src/world/nasone.js`): passandoci accanto nella corsia vicina lava una cacca dal vetro.
- **La scommessa col cugino** (`src/progress/bet.js`): prima della corsa (pannello "Prima di partire") punti 10, 20 o 50 monete su un obiettivo; vinci il doppio.
- **Il gabbiano ladro** (`src/encounters/gull-thief.js`): punta il maritozzo o le monete; clacson o cambio corsia lo scacciano.
- **Eventi stradali** (`src/encounters/city-events.js`): Lavori Acea (corsia chiusa che cambia lato) e Domenica ecologica (niente auto, più uccelli e runner).
- **Sfizi** (`src/game/dares.js`): handicap facoltativi prima della corsa (sempre notte, pioggia, clacson rotto, senza tergicristalli, senza ombre) che aumentano le monete.
- **Figurine di Roma** (`src/progress/stickers.js`, `src/ui/album.js`): 16 figurine da trovare sulla strada; i doppioni diventano monete.
- **Feste** (`src/world/festivals.js`): Carnevale (frappe), Natale di Roma (21 aprile) e Ferragosto (grattachecca) si accendono da sole in base alla data, con lo switch nella schermata iniziale.
- **Musica**: loop nella schermata iniziale che si aggancia alla musica della corsa sul 3-2-1, tema leggero per negozio e officina, strati extra durante i boss e le combo (`src/audio/music.js`, `src/audio/tunes.js`). La musica della corsa è adattiva (`src/audio/music-layers.js`, strumenti in `src/audio/instruments.js`): nei veri picchi di pericolo (cacche che cadono proprio sull'auto, una pioggia di cacche vicine, il boss) entra uno shaker e il basso spinge (con isteresi, niente sfarfallio; acceso per circa un ottavo di una corsa da veterano); all'ultimo parabrezza batte un cuore per qualche battuta, e di nuovo a ogni picco di pericolo, e il suono si chiude un po'; ogni zona veste la melodia a modo suo (eco sul Lungotevere, tamburello a Piazza Venezia, ottoni e tamburo di marcia ai Fori), di notte la melodia ha l'eco, con la pioggia un pad morbido e un filtro, col turbo un'ottava sopra, col passeggero un "pa" in levare; il mercato ha la fisarmonica, i lavori incudine e martello pneumatico, la domenica ecologica gli uccellini, il derby i battimani. Brevi frasi nella tonalità del momento rispondono sul tempo (al prossimo ottavo, battito o battuta) ai soli momenti che contano e non hanno già un loro effetto: nuova zona, boss battuto, evento superato, figurina, scommessa, combo da brivido grandi (x5, x10, x25...), avvisi di pericolo; una alla volta e a qualche secondo l'una dall'altra, salvo una più importante. Con la musica spenta gli avvisi di pericolo hanno un breve segnale tra gli effetti. La musica si abbassa un attimo (ducking) sotto colpi, clacson, multa e fischietto (abbassamenti ravvicinati si sommano, prevale il più profondo); gli effetti ripetuti variano un po' di intonazione, le monete salgono di nota se prese di fila, i suoni del veicolo vengono da dove sta sullo schermo (mai tutto da un lato) e un limitatore tiene basso il numero di voci (`src/audio/synth.js`, `src/audio/sfx.js`). Il loop parte al primo tocco ovunque, anche sullo sfondo vuoto, o subito all'apertura se il browser lo permette, e riparte quando torni nell'app (`src/audio/synth.js`, `src/audio/menu-music.js`).
- Tasto indietro di Android gestito (`src/device/session.js`), schermo sempre acceso in corsa, opzione "Riduci movimento", pulsante "Installa" nelle Opzioni.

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

### Controllare che un refactor non cambi nulla

`tools/golden/` gioca circa 170 partite automatiche e riproducibili (ogni pulsante del menu di debug, corse lunghe per veicolo e difficoltà, le prime corse di un giocatore nuovo, tutti i pulsanti dei menu) su una `index.html` e registra a ogni passo immagine, pagina, chiamate audio, vibrazioni e salvataggio finale. Si registra la build di prima e quella di dopo e si confrontano:

```
node tools/golden/run.mjs /tmp/prima.html /tmp/prima.json
node tools/golden/run.mjs index.html /tmp/dopo.json
node tools/golden/cmp.mjs /tmp/prima.json /tmp/dopo.json
```

Serve Playwright con Chromium (non è tra le dipendenze del progetto; `PLAYWRIGHT=/percorso/di/playwright/index.js` se non è installato qui). Dettagli in cima a `tools/golden/run.mjs`.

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
               difficulty, economy, near-miss (combo da brivido), tutorial, hints, alerts, dares,
               zone-progress, progress-setup, extras (le funzioni più recenti, agganciate alla partita da un solo posto)
  world/       zone-map, zones, scenery, weather, daylight
  entities/    birds, droppings, obstacles, pickups, carwash
  powerups/    car-powers (scudo, turbo), road-powerups, horn (clacson), coffee-break
  encounters/  boss, road-events (derby, sciopero, mercato) e il loro disegno, red-run (bruciare il rosso)
  passengers/  passeggeri e il loro disegno
  vehicles/    vehicles (catalogo), cars, bikes (pixel art)

  render/      solo disegno: frame, backdrop, road, landmarks, trees, props, traffic, player,
               droppings, pickups, powerups, carwash, hud, outline (contorno nero), xmas
  audio/       synth, sfx, sfx-extras, music, music-layers, instruments, tunes, menu-music, ambience, engine, gearbox, engine-setup
  ui/          screens (home, fine corsa, opzioni), shop, guide-card, horn-button, prep-sheet ("Prima di partire"),
               city-news ("Novità in città")
  progress/    missioni giornaliere, trofei, medaglie, statistiche, unlocks (la città si sveglia)
  story/       modalità storia: chapters (i capitoli come dati), strings (testi IT/EN), story (regole), dialogue,
               draw, screen, save
  workshop/    officina, record, condivisione
  device/      installazione, vibrazione, tasto indietro e schermo sempre acceso (session.js)
  debug/       menu di debug

tests/         controlli automatici (node --test)
tools/         build.mjs, dev.mjs, make-icons.py, golden/ (confronto prima/dopo di un refactor, vedi sotto)
third_party/pixelfx/   la libreria degli effetti (MIT), inclusa nel repository
```

Come è organizzato:

- **Stato.** Tutto ciò che cambia durante una partita sta in `game/state.js`, in oggetti con nome (`run`, `world`, `player`, `shield`, `turbo`, `bossFight`...).
- **Ciclo.** `game/loop.js` chiama a ogni fotogramma `update(dt)` (`game/update.js`, un elenco di passi con nome) e poi `render/frame.js`. Le regole non disegnano e il disegno non cambia le regole.
- **Funzioni attorno alla partita.** Missioni, officina, vibrazione e motori seguono la partita tramite pochi agganci e gli eventi `pfr:boss`, `pfr:event`, `pfr:power` (`core/events.js`).
- **Testi.** Ogni frase esiste in italiano e in inglese (`i18n/strings.js`, `progress/strings.js`); un test controlla che le due lingue abbiano le stesse chiavi. I nomi di strade e luoghi di Roma restano in italiano in tutte e due.
- **Grafica.** Tutto è disegnato in un fotogramma pixelfx largo 240 pixel; gli effetti (uccelli, esplosioni, coriandoli...) vengono da pixelfx. I personaggi e gli oggetti importanti hanno un contorno nero di un pixel (`render/outline.js`); la stessa sagoma copre la luce che sta dietro, e fari e lampioni sono coni con la loro chiazza a terra (`render/lights.js`).
- **Suoni.** Effetti, musica chiptune e motori sono generati con Web Audio, senza file audio.
- **Funzioni condivise.** Le piccole cose che servono a tanti moduli sono scritte una volta sola; prima di scriverne un'altra, guarda qui:
  - `core/util.js`: `rnd`, `pick`, `randomSeed` (il seme di un effetto), `randomLane`, `clamp`, `lerp`, `keepIf`.
  - `core/dom.js`: `$`, `makeEl`, `hide`, `focusOn`, `choiceButton` (una voce di una scelta).
  - `core/screen.js`: `fill`, `painter`, e per le figure dei menu `drawInNewFrame`, `frameImage`, `imageCanvas`.
  - `core/color.js`: `hexColours` (una tabella di stringhe `"#rrggbb"` come colori del fotogramma), `mixColor`.
  - `i18n/index.js`: `tr`, `format`, `locale`, `formatNumber`, `formatDistance`.
  - `game/state.js`: `driving()` (in strada o nel 3-2-1), `addFx`.
  - `entities/pickups.js`: `placeItem`, `placeCoinRow`; `entities/obstacles.js`: `makeObstacle`, `makeTrafficLight`, `makeCarWash`, `clearLightsAndWashes`.
  - `audio/synth.js`: `tone`, `noise`, `honk`, e `noiseVoice`, l'unico modo in cui si costruisce un colpo di rumore.
  - `render/player.js`: `drawCarTimerBar`; `render/hud.js`: `drawHudTimerBar`; `game/near-miss.js`: `showBigCounter`.
  - `debug/debug-menu.js`: `debugInRun(fn)` per un pulsante di debug che provoca qualcosa sulla strada.

## Salvataggi

Tutto resta nel `localStorage` del browser. Le chiavi si chiamano ancora `piccioni-*`, dal primo nome del gioco: **non vanno rinominate**, altrimenti chi gioca perde i progressi. L'elenco è in `src/core/storage.js`. I salvataggi delle versioni precedenti vengono completati al caricamento (`normaliseSave`, `normaliseProgress`, `normaliseLooks`), con i test in `tests/saves.test.js`.

## Licenze

Effetti grafici realizzati con [pixelfx](https://github.com/patch-gg/pixelfx) (MIT License, © 2026 Patch, Hugo Duprez). La parte usata è in `third_party/pixelfx/` con licenza e note, e una copia è inclusa in `index.html`.
