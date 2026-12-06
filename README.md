# Prati Fiscali Rush

Mini gioco pixel art per telefono (verticale): guida per Roma, tra Jonio e Via dei Prati Fiscali, schivando i regali dei piccioni. Italiano e inglese, con selettore in gioco.

A pixel-art phone game (portrait): drive through Rome, from Jonio to Via dei Prati Fiscali, dodging pigeon droppings. Italian and English, switchable in game.

**Gioca / Play:** https://0ne-ctrl.github.io/prati_fiscali_rush/

## Struttura / Layout

- `index.html` – il gioco completo in un'unica pagina (servito da GitHub Pages) / the whole game in one page.
- `src/game.js`, `src/shell.html` – sorgenti; `game.js` importa pixelfx e viene impacchettato con esbuild dentro `shell.html` per creare `index.html` / sources, bundled with esbuild into `index.html`.
- `src/device.js` – vibrazione (`buzz()`), installazione e aggiornamenti / vibration, install and updates.
- `manifest.webmanifest`, `sw.js`, `icons/` – gioco installabile e giocabile offline; le icone si rigenerano con `python3 tools/make-icons.py icons` / installable, offline web app; icons rebuilt with that script.
- `src/progress.js` – missioni giornaliere, trofei e statistiche (salvati in `piccioni-progress`) / daily missions, trophies and stats.
- `src/custom.js` – officina (vernici, adesivi, caschi), record e condivisione (`piccioni-custom`, `piccioni-records`) / workshop, records and sharing.
- `src/engine.js` – il suono del motore di ogni mezzo / engine sound per vehicle.
- Debug: `#debug` nell'indirizzo o 7 tocchi sul titolo / debug menu: `#debug` or 7 taps on the title.
- Suoni e musica chiptune generati con Web Audio, nessun file audio / sound and chiptune music made with Web Audio, no audio files.
- I salvataggi (monete, potenziamenti, auto, lingua, audio) restano nel `localStorage` del browser / saves live in the browser's localStorage.

## Licenze / Credits

Effetti grafici realizzati con [pixelfx](https://github.com/patch-gg/pixelfx) (MIT License, © 2026 Patch, Hugo Duprez). Licenza e note in `third_party/pixelfx/`. Una copia di pixelfx è inclusa nel file `index.html`.
