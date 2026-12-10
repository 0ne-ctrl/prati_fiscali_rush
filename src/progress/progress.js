// Prati Fiscali Rush: player progress. Daily missions, trophies and lifetime statistics.
// Kept apart from the game itself: the game calls progress.ev("...") when something happens, progress.tick(dt)
// every frame, progress.runStart() / progress.runEnd() around a run (see game/progress-setup.js); everything else (counting, saving, the Progress screen,
// rewards, its own Italian and English text) lives here. Saved in localStorage "piccioni-progress".
// The medals are drawn with pixelfx, like everything else in the game.
import { TXP, TXP_XMAS } from "./strings.js";
import {
  DAY0,
  MISSIONS,
  M_ALL,
  M_REWARD,
  STAT0,
  TROPHIES,
  T_REWARD,
  T_SPECIAL,
  missionReward,
  normaliseProgress,
} from "./catalogue.js";
import { medal } from "./medal.js";
import { hashStr, pickDailyMissions, rng } from "./daily.js";
import { KEYS, forget, readJson, writeJson } from "../core/storage.js";

const $ = (id) => document.getElementById(id);

export function makeProgress(A) {
  // A: the game's side. lang(), xmas(), state(), addCoins(n), toast(text, colour, big), celebrate(big), snd(name),
  //    zoneName(i), zoneCount, reached(), allCars(), allUpgrades(), carName(id)
  //    loaded(P): the stored progress has been read; unlocked(id), stepsLeft(id), cityGoal(), cityGoalCheck(nums), cityMissionDone(): the city's ladder
  //    (progress/unlocks.js)
  const P = normaliseProgress(readJson(KEYS.progress));
  A.loaded?.(P);
  // missions and trophies about something the player has not met yet (a feature still closed on the ladder)
  const allowed = (need) => !A.unlocked || A.unlocked(need);
  const save = () => writeJson(KEYS.progress, P);
  // what a mission pays today: its base reward, more for a player whose longest run is longer
  const mPay = (base) => missionReward(base, P.s.bestM);
  const T = (k, v) => {
    let s = (A.xmas?.() && TXP_XMAS[A.lang()][k]) || A.words?.(k) || (TXP[A.lang()][k] ?? k);
    if (v) for (const n in v) s = s.split("{" + n + "}").join(v[n]);
    return s;
  };
  const num = (n) => Math.floor(n).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB");
  const dist = (m) =>
    m >= 1000
      ? (Math.floor(m / 100) / 10).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB") + " km"
      : Math.floor(m) + " m";
  const fmtN = (n, fmt) => (fmt === "m" ? dist(n) : num(n));

  // days
  const dateOf = (shift) => {
    const d = new Date();
    d.setDate(d.getDate() + shift);
    return (
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
    );
  };
  const today = () => dateOf(P.shift | 0);
  const dayBefore = (date) => {
    const [y, m, d] = date.split("-").map(Number),
      t = new Date(y, m - 1, d - 1);
    return (
      t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0")
    );
  };
  const zonesOpen = () => Math.min(A.zoneCount - 1, A.reached() | 0);
  function checkDay() {
    const d = today();
    if (P.day && P.day.date === d) return;
    P.day = DAY0(d);
    P.day.list = pickDailyMissions(d, zonesOpen(), [], allowed);
    save();
  }
  const mDef = (it) => MISSIONS.find((m) => m.id === it.id);
  const mTarget = (it) => mDef(it).n[it.tier];
  // the run's own numbers, for missions measured "in one run"
  let run = null,
    last = null,
    checkT = 0,
    saveT = 0,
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

  // counting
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
      nearMax: 0,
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
        run.nearMax = Math.max(run.nearMax, S.nearCombo || 0);
        P.s.nearC = Math.max(P.s.nearC, run.nearMax);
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
      // the running totals are written every couple of seconds, not at every check: writing is slow on some phones
      saveT -= 0.3;
      if (P.dirty && (saveT <= 0 || !counting())) {
        P.dirty = false;
        saveT = 2;
        save();
      }
    }
  }
  // record the run's bests for "in one run" missions, then pay out anything newly reached
  function check() {
    if (!P.day) return;
    let changed = false;
    if (run && counting()) {
      for (const it of P.day.list) {
        const m = mDef(it);
        if (m.scope === "run") {
          const v = runVal(m.key);
          if (v > (P.day.best[it.id] || 0)) P.day.best[it.id] = v;
        }
      }
      // the city's challenge (progress/unlocks.js): won now, the novelty comes at game over
      if (A.cityGoalCheck?.(run)) notify(T("popCity"), "#ffd860", true);
    }
    for (const it of P.day.list) {
      if (it.done || mProgress(it) < mTarget(it)) continue;
      it.done = true;
      changed = true;
      P.s.missions++;
      A.cityMissionDone?.(); // (a mission counts as a city challenge won too)
      const n = mPay(M_REWARD[it.tier]);
      A.addCoins(n);
      earnedRun.push(T("oM", { s: mText(it), n }));
      notify(T("popM", { n }), "#a8ffb0", false);
    }
    if (!P.day.all && P.day.list.length && P.day.list.every((it) => it.done)) {
      P.day.all = true;
      changed = true;
      const all = mPay(M_ALL);
      A.addCoins(all);
      // the day before the missions' own day (a run that crosses midnight still completes yesterday's missions)
      const y = dayBefore(P.day.date);
      P.ds.cur = P.ds.last === y ? P.ds.cur + 1 : P.ds.last === P.day.date ? P.ds.cur : 1;
      P.ds.last = P.day.date;
      P.ds.best = Math.max(P.ds.best, P.ds.cur);
      earnedRun.push(T("oAll", { n: all }));
      notify(T("popAll", { n: all }), "#ffd860", true);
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

  // the Progress screen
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
    cityCard(list); // (first: for a new player it is what the next runs are about)
    list.append(el("h3", "", T("mHead")), el("p", "phint", T("mHint")));
    for (const it of P.day.list) {
      const m = mDef(it),
        v = mProgress(it),
        card = el("div", "item mis" + (it.done ? " done" : ""));
      const tx = el("div", "tx");
      tx.append(el("p", "lv", T("tier" + it.tier) + " · +" + mPay(M_REWARD[it.tier])), el("b", "", mText(it)));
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
    list.append(el("p", "phint", P.day.all ? T("mAllDone", { n: mPay(M_ALL) }) : T("mAll", { n: mPay(M_ALL) })));
    if (!P.day.swapped && !P.day.all) list.append(el("p", "phint", T("mRerollHint")));
    if (P.ds.cur > 0) list.append(el("p", "phint", T("dayStreak", { n: P.ds.cur })));
    list.append(el("p", "phint", T("mNew", { t: untilMidnight() })));
  }
  // the city's challenge (progress/unlocks.js): what to do for the next novelty, while some are still to come
  function cityCard(list) {
    const g = A.cityGoal?.();
    if (!g) return;
    list.append(el("h3", "", T("cHead")), el("p", "phint", T("cHint")));
    const card = el("div", "item mis" + (g.met || g.credit ? " done" : "")),
      tx = el("div", "tx");
    tx.append(el("b", "", g.text));
    if (g.met || g.credit) tx.append(el("p", "ok", "✔ " + T("cDone")));
    else tx.append(bar(g.best, g.n, g.fmt));
    card.append(tx);
    list.append(card);
  }
  function swap(it) {
    if (P.day.swapped || it.done) return;
    const avoid = P.day.list.map((x) => x.id),
      r = rng(hashStr("swap-" + P.day.date + it.id));
    const pool = MISSIONS.filter(
      (m) =>
        (!m.zone || zonesOpen() > 0) &&
        (!m.need || allowed(m.need)) &&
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
      if (!have && tr.need && !allowed(tr.need)) {
        // not in the city yet: when it comes, rather than a bar that cannot move
        const n = A.stepsLeft(tr.need);
        tx.append(el("p", "lv", T(n === 1 ? "tSoon1" : "tSoon", { n })));
      } else if (!max) {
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
        ["s_near", num(s.near)],
        ["s_nearC", num(s.nearC)],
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

  // debug menu: complete a mission, move to a new day, unlock every trophy, reset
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

  // nothing is lost when the game is put away in the middle of a run
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && P.dirty) {
      P.dirty = false;
      save();
    }
  });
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
      forget(KEYS.progress);
      Object.assign(P, { s: STAT0(), tr: {}, day: null, ds: { cur: 0, best: 0, last: "" }, unseen: 0, shift: 0 });
      checkDay();
      badge();
    },
  };
}
