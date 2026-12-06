// Records on this device: the ten best runs, and the best per vehicle, starting zone and
// difficulty.
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { save } from "../data/save.js";
import { settings } from "../data/settings.js";
import { format, tr } from "../i18n/index.js";
import { CARS } from "../vehicles/vehicles.js";
import { lookPreview } from "./look.js";
import { openPanel } from "./panels.js";
import { buildCard, snapshot } from "./share.js";
import { lookOf, storeRecords, workshopData } from "./store.js";
import { ZONES, startZone } from "../world/zones.js";

export function recordRun(r) {
  const run = {
    s: r.s,
    m: r.m,
    d: r.d,
    c: save.car,
    z: startZone(),
    t: Date.now(),
    df: r.df || "normal",
    px: r.px || 0,
  };
  // only beating an earlier score is news (the first run with a vehicle or from a zone sets the mark quietly)
  const pc = workshopData.records.car[run.c],
    pz = workshopData.records.zone[run.z];
  if (!pc || run.s > pc.s) workshopData.records.car[run.c] = { s: run.s, m: run.m, t: run.t };
  if (!pz || run.s > pz.s) workshopData.records.zone[run.z] = { s: run.s, m: run.m, t: run.t };
  const pd = workshopData.records.diff[run.df];
  if (!pd || run.s > pd.s) workshopData.records.diff[run.df] = { s: run.s, m: run.m, t: run.t };
  workshopData.records.top.push(run);
  workshopData.records.top.sort((a, b) => b.s - a.s || a.t - b.t);
  workshopData.records.top = workshopData.records.top.slice(0, 10);
  storeRecords();
  workshopData.lastRun = {
    ...run,
    best: r.best,
    rank: workshopData.records.top.indexOf(run) + 1,
    carRec: !!pc && run.s > pc.s,
    zoneRec: !!pz && run.s > pz.s,
    diffRec: !!pd && run.s > pd.s && run.df !== "normal",
    snap: snapshot(),
  };
  showRecordLine();
  buildCard();
}
export function showRecordLine() {
  if (!workshopData.lastRun) return;
  const r = workshopData.lastRun,
    bits = [];
  if (!r.best) {
    if (r.carRec) bits.push(tr("cu_recCar"));
    else if (r.zoneRec) bits.push(format("cu_recZone", { z: tr("zn" + r.z) }));
    else if (r.diffRec) bits.push(format("cu_recDiff", { d: tr("df_" + r.df) }));
    else if (r.rank > 1 && r.rank <= 10 && workshopData.records.top.length > 2)
      bits.push(format("cu_recTop", { n: r.rank }));
  }
  $("o-rec").textContent = bits.join(" · ");
  $("o-rec").hidden = !bits.length;
}
const shortDate = (t) =>
  new Date(t).toLocaleDateString(settings.lang === "it" ? "it-IT" : "en-GB", { day: "2-digit", month: "2-digit" });
function renderRecords() {
  const list = $("rec-list");
  list.textContent = "";
  for (const w of $("recs").querySelectorAll(".cu-wallet")) w.textContent = save.coins;
  const row = (n, title, sub, score, pic, isNew) => {
    const r = makeEl("div", "rec" + (pic ? " pic" : "") + (isNew ? " new" : ""));
    r.append(pic || makeEl("span", "n", n));
    const tx = makeEl("div", "");
    tx.append(makeEl("b", "", title));
    if (sub) tx.append(makeEl("p", "", sub));
    r.append(tx, makeEl("span", "s", score));
    return r;
  };
  list.append(makeEl("h3", "", tr("cu_top")));
  if (!workshopData.records.top.length) list.append(makeEl("p", "cu-empty", tr("cu_none")));
  workshopData.records.top.forEach((x, i) =>
    list.append(
      row(
        i + 1 + ".",
        tr("n_" + x.c),
        x.m +
          " m · " +
          tr("cu_from") +
          tr("zn" + x.z) +
          (x.df && x.df !== "normal" ? " · " + tr("df_" + x.df) : "") +
          " · " +
          shortDate(x.t),
        String(x.s),
        null,
        workshopData.lastRun && x.t === workshopData.lastRun.t,
      ),
    ),
  );
  list.append(makeEl("h3", "", tr("cu_byCar")));
  for (const id of Object.keys(CARS)) {
    const r = workshopData.records.car[id];
    list.append(
      row(
        "",
        tr("n_" + id),
        r ? r.m + " m · " + shortDate(r.t) : tr("cu_noRun"),
        r ? String(r.s) : "–",
        lookPreview(id, lookOf(id), workshopData.looks.helmet, 70, 46, false),
        workshopData.lastRun && r && r.t === workshopData.lastRun.t,
      ),
    );
  }
  list.append(makeEl("h3", "", tr("cu_byZone")));
  ZONES.forEach((z, i) => {
    const r = workshopData.records.zone[i],
      open = i <= (save.zone | 0);
    list.append(
      row(
        "",
        tr("zn" + i),
        r ? r.m + " m · " + shortDate(r.t) : open ? tr("cu_noRun") : tr("cu_locked"),
        r ? String(r.s) : "–",
        null,
        workshopData.lastRun && r && r.t === workshopData.lastRun.t,
      ),
    );
  });
  renderDifficultyRecords(list, row);
}
// continued in recRender: one line per difficulty
function renderDifficultyRecords(list, row) {
  list.append(makeEl("h3", "", tr("cu_byDiff")));
  for (const d of ["easy", "normal", "roman"]) {
    const r = workshopData.records.diff[d];
    list.append(
      row(
        "",
        tr("df_" + d),
        r ? r.m + " m · " + shortDate(r.t) : tr("cu_noRun"),
        r ? String(r.s) : "–",
        null,
        workshopData.lastRun && r && r.t === workshopData.lastRun.t,
      ),
    );
  }
}
function openRecords(src) {
  initAudio();
  sfx.click();
  openPanel($("recs"), src);
  $("rec-list").scrollTop = 0;
  renderRecords();
}
export function initRecordsScreen() {
  $("recbtn").addEventListener("click", () => openRecords("title"));
  $("recbtn2").addEventListener("click", () => openRecords("over"));
}
