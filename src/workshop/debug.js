// The workshop's entries in the debug menu.
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { save } from "../data/save.js";
import { renderDebugMenu, showDebugButton } from "../debug/debug-menu.js";
import { game } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { CARS } from "../vehicles/vehicles.js";
import { buildCard, openShareFallback, snapshot } from "./share.js";
import { freshLooks, freshRecords, storeLooks, storeRecords, unlockWorkshop, workshopData } from "./store.js";
import { ZONES, startZone } from "../world/zones.js";

// debug menu entries
export function workshopDebugGrid(grid) {
  const done = () => {
    initAudio();
    sfx.buy();
    renderDebugMenu();
  };
  grid(tr("cu_dg"), [
    [
      tr("cu_dgUnlock"),
      () => {
        unlockWorkshop();
        done();
      },
    ],
    [
      tr("cu_dgReset"),
      () => {
        workshopData.looks = freshLooks();
        storeLooks();
        done();
      },
    ],
    [
      tr("cu_dgFake"),
      () => {
        const ids = Object.keys(CARS);
        for (let i = 0; i < 8; i++) {
          const run = {
            s: 200 + ((Math.random() * 3800) | 0),
            m: 0,
            d: (Math.random() * 90) | 0,
            c: ids[i % ids.length],
            z: i % ZONES.length,
            t: Date.now() - i * 86400000 * 1.3,
          };
          run.m = Math.round(run.s * 0.8);
          workshopData.records.top.push(run);
          if (!workshopData.records.car[run.c] || run.s > workshopData.records.car[run.c].s)
            workshopData.records.car[run.c] = { s: run.s, m: run.m, t: run.t };
          if (!workshopData.records.zone[run.z] || run.s > workshopData.records.zone[run.z].s)
            workshopData.records.zone[run.z] = { s: run.s, m: run.m, t: run.t };
        }
        workshopData.records.top.sort((a, b) => b.s - a.s);
        workshopData.records.top = workshopData.records.top.slice(0, 10);
        storeRecords();
        done();
      },
    ],
    [
      tr("cu_dgRecs"),
      () => {
        workshopData.records = freshRecords();
        workshopData.lastRun = null;
        storeRecords();
        done();
      },
    ],
    [
      tr("cu_dgCard"),
      () => {
        workshopData.lastRun = {
          s: 1234,
          m: 987,
          d: 42,
          c: save.car,
          z: startZone(),
          t: Date.now(),
          best: true,
          rank: 1,
          snap: snapshot(),
        };
        if (game.screen !== "over" && game.screen !== "title") return;
        buildCard();
        $("dbg").hidden = true;
        showDebugButton();
        openShareFallback(game.screen);
      },
    ],
  ]);
}
