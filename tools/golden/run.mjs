// Golden-master runner, for checking that a refactor changes nothing: plays about 170 scripted, seeded scenarios
// (every debug button, long runs per vehicle and difficulty, a new player's first runs, a monkey pressing every
// menu button) against a built index.html, and writes what happened at every step: a hash of the picture, of the
// page, of every Web Audio call, the vibrations and the final localStorage.
//   git stash / checkout the old sources; npm run build; cp index.html /tmp/before.html
//   node tools/golden/run.mjs /tmp/before.html /tmp/before.json
//   node tools/golden/run.mjs index.html /tmp/after.json        (after the change, rebuilt)
//   node tools/golden/cmp.mjs /tmp/before.json /tmp/after.json
// Options: a name filter ("menus-", "debug-01"), --html (keep each step's page, to see what differs), --audio (keep
// the audio log), JOBS=4 pages in parallel. Run the old build twice first: the few scenarios that differ between
// two runs of the same build (buttons that reload the page, the clipboard's own timing) prove nothing either way.
// Playwright is not one of the project's dependencies: it is taken from wherever it is installed (PLAYWRIGHT can
// give the path of its index.js).
const playwright = await import(process.env.PLAYWRIGHT || "playwright"),
  chromium = playwright.chromium || playwright.default.chromium;
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [, , pageArg, outArg, ...rest] = process.argv;
const filter = rest.find((a) => !a.startsWith("--")) || "";
const keepHtml = rest.includes("--html"),
  keepAudio = rest.includes("--audio");
const initSrc = readFileSync(new URL("./init.js", import.meta.url), "utf8");
const url = "file://" + resolve(pageArg) + "#debug";

const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// a veteran's storage is made once by the baseline itself (debug menu: unlock all), then reused
const PRESETS = {
  fresh: {},
  freshEn: { "piccioni-lang": "en" },
};

async function open(browser, preset, seed, extra = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 },
    hasTouch: false,
    locale: "it-IT",
    timezoneId: "Europe/Rome",
  });
  const page = await ctx.newPage();
  await page.addInitScript(
    "window.__PRESET__=" +
      JSON.stringify({ seed, storage: preset, keepAudio, ...extra }) +
      ";window.__KEEP_HTML=" +
      keepHtml +
      ";" +
      initSrc,
  );
  await page.goto(url);
  await page.evaluate(() => window.__advance(200));
  return { ctx, page };
}
const adv = (page, ms) => page.evaluate((m) => window.__advance(m), ms);
const snap = async (page, steps, label) => {
  const s = await page.evaluate(() => window.__snap());
  steps.push({ l: label, ...s });
};
const inPlay = (page) => page.evaluate(() => !document.getElementById("pausebtn").hidden);

async function drive(page, r, held) {
  // one driving action, as a person on a keyboard or with a mouse would do it
  const k = r();
  const cab = { x: 206, y: 560 };
  if (k < 0.2) {
    if (held.key) await page.keyboard.up(held.key);
    held.key = r() < 0.5 ? "ArrowLeft" : "ArrowRight";
    await page.keyboard.down(held.key);
  } else if (k < 0.3) {
    if (held.key) await page.keyboard.up(held.key);
    held.key = null;
  } else if (k < 0.42) await page.keyboard.press(r() < 0.5 ? "ArrowUp" : "ArrowDown");
  else if (k < 0.5) await page.keyboard.press(r() < 0.5 ? "h" : " ");
  else if (k < 0.56) {
    if (held.key) await page.keyboard.up(held.key);
    held.key = null;
    await page.keyboard.press("ArrowRight");
    await adv(page, 64);
    await page.keyboard.press("ArrowRight");
  } else if (k < 0.72) {
    await page.mouse.click(cab.x, cab.y); // closes a guide card
  } else if (k < 0.82) {
    const x0 = 100 + r() * 200,
      y0 = 450 + r() * 200;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 + (r() - 0.5) * 160, y0 + (r() - 0.5) * 140, { steps: 3 });
    await adv(page, 48);
    await page.mouse.up();
  }
}

async function monkey(page, r, steps, n, { uiBias = 0.12, stepMs = 250, skip = () => false } = {}) {
  const held = { key: null };
  for (let i = 0; i < n; i++) {
    const play = await inPlay(page);
    let label;
    if (!play || r() < uiBias) {
      if (held.key) {
        await page.keyboard.up(held.key);
        held.key = null;
      }
      const bs = (await page.evaluate(() => window.__buttons())).filter((b) => !skip(b));
      if (bs.length) {
        const b = bs[Math.floor(r() * bs.length)];
        // (the list is measured again after scrolling the chosen one into view)
        const again = (await page.evaluate(() => window.__buttons())).find((x) => x.idx === b.idx) || b;
        await page.mouse.click(again.x, again.y);
        label = "click " + (b.id || b.text);
      } else {
        await page.mouse.click(206, 560);
        label = "tap";
      }
    } else {
      await drive(page, r, held);
      label = "drive";
    }
    await adv(page, stepMs);
    await snap(page, steps, i + " " + label);
  }
  if (held.key) await page.keyboard.up(held.key);
}
const clickId = async (page, id) => {
  await page.evaluate((i) => document.getElementById(i).scrollIntoView({ block: "nearest" }), id);
  const box = await page.locator("#" + id).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const noLeave = (b) => b.tag === "A" || /instbtn|sharebtn/.test(b.id);

function scenarios(veteran, nDebug) {
  const list = [];
  const add = (name, fn) => list.push({ name, fn });
  // 1. every debug button, then ten seconds of driving
  for (let k = 0; k < nDebug; k++)
    add("debug-" + String(k).padStart(3, "0"), async (browser, steps) => {
      const { ctx, page } = await open(browser, veteran, 100 + k);
      await clickId(page, "dbg-btn");
      await adv(page, 100);
      const b = await page.evaluate((k) => {
        const el = document.querySelectorAll("#dbg-list button")[k];
        if (!el) return null;
        el.scrollIntoView({ block: "center" });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: el.textContent };
      }, k);
      if (b) await page.mouse.click(b.x, b.y);
      await adv(page, 300);
      await snap(page, steps, "after " + (b && b.t));
      if (await page.evaluate(() => !document.getElementById("dbg").hidden)) await clickId(page, "dbg-close");
      await adv(page, 100);
      if (await page.evaluate(() => !document.getElementById("title").hidden)) await clickId(page, "go");
      await adv(page, 200);
      if (
        await page.evaluate(
          () => !document.getElementById("prep").hidden && !!document.getElementById("pr-play").offsetParent,
        )
      )
        await clickId(page, "pr-play");
      const r = rng(k + 1);
      await monkey(page, r, steps, 40, { uiBias: 0.03, skip: noLeave });
      return { ctx, page };
    });
  // 2. long runs at 4x with and without god mode, per vehicle / difficulty / season
  const longRun = (name, storage, seed, n, extra) =>
    add(name, async (browser, steps) => {
      const { ctx, page } = await open(browser, { ...veteran, ...storage }, seed, extra);
      await clickId(page, "go");
      await adv(page, 200);
      if (
        await page.evaluate(
          () => !document.getElementById("prep").hidden && !!document.getElementById("pr-play").offsetParent,
        )
      )
        await clickId(page, "pr-play");
      await monkey(page, rng(seed), steps, n, { uiBias: 0.02, skip: noLeave });
      return { ctx, page };
    });
  const dbg = (o) => ({ "piccioni-debug": JSON.stringify({ on: true, god: false, info: false, ts: 1, ...o }) });
  const withSave = (o) => ({ "piccioni-save": JSON.stringify({ ...JSON.parse(veteran["piccioni-save"]), ...o }) });
  const cars = JSON.parse(veteran["piccioni-save"]).cars;
  cars.forEach((c, i) =>
    longRun("god4x-" + c, { ...dbg({ god: true, ts: 4, info: i % 2 === 0 }), ...withSave({ car: c }) }, 500 + i, 240),
  );
  ["easy", "normal", "roman"].forEach((d, i) => {
    longRun("mortal-" + d, { ...dbg({ ts: 2 }), "piccioni-diff": d }, 600 + i, 260);
    longRun(
      "god4x-" + d + "-en",
      { ...dbg({ god: true, ts: 4 }), "piccioni-diff": d, "piccioni-lang": "en" },
      620 + i,
      240,
    );
  });
  longRun("xmas-god4x", { ...dbg({ god: true, ts: 4 }), "piccioni-xmas": "1" }, 640, 240);
  longRun("xmas-mortal-en", { ...dbg({ ts: 2 }), "piccioni-xmas": "1", "piccioni-lang": "en" }, 641, 240);
  longRun("noalerts-god4x", { ...dbg({ god: true, ts: 4 }), "piccioni-alerts": "0", "piccioni-motion": "1" }, 642, 240);
  longRun("sfx-only-mortal", { ...dbg({ ts: 2 }), "piccioni-audio": "1", "piccioni-vibra": "0" }, 643, 200);
  // festivals by date
  [
    ["carnevale", Date.UTC(2026, 1, 14, 10)],
    ["nataleRoma", Date.UTC(2026, 3, 21, 10)],
    ["ferragosto", Date.UTC(2026, 7, 15, 10)],
    ["december", Date.UTC(2026, 11, 24, 21)],
  ].forEach(([n, epoch], i) => longRun("date-" + n, dbg({ god: true, ts: 4 }), 660 + i, 160, { epoch }));
  for (let i = 0; i < 4; i++) longRun("god1x-" + i, dbg({ god: true }), 680 + i, 300);
  // 3. a new player: the guided first drive and the first hints, in both languages; the ladder climbing over runs
  for (const [n, p] of [
    ["fresh-it", PRESETS.fresh],
    ["fresh-en", PRESETS.freshEn],
  ])
    for (let i = 0; i < 3; i++)
      add(n + "-" + i, async (browser, steps) => {
        const { ctx, page } = await open(browser, p, 700 + i);
        await monkey(page, rng(700 + i), steps, 500, { uiBias: 0.04, skip: (b) => noLeave(b) || /dbg/.test(b.id) });
        return { ctx, page };
      });
  for (let i = 0; i < 3; i++)
    add("fresh-fast-" + i, async (browser, steps) => {
      const { ctx, page } = await open(browser, { ...PRESETS.fresh, ...dbg({ ts: 4 }) }, 720 + i);
      await monkey(page, rng(720 + i), steps, 600, { uiBias: 0.04, skip: (b) => noLeave(b) || /dbg/.test(b.id) });
      return { ctx, page };
    });
  // 4. menus: a monkey pressing whatever can be pressed (shop, options, progress, album, workshop, prep sheet...)
  for (let i = 0; i < 12; i++)
    add("menus-" + i, async (browser, steps) => {
      const preset = i % 3 === 2 ? PRESETS.fresh : { ...veteran, ...(i % 2 ? { "piccioni-lang": "en" } : {}) };
      const { ctx, page } = await open(browser, preset, 800 + i);
      await monkey(page, rng(800 + i), steps, 260, {
        uiBias: 0.5,
        stepMs: 180,
        skip: (b) =>
          noLeave(b) || b.id === "go" || b.id === "again" || b.id === "pr-play" || (i % 3 === 2 && /dbg/.test(b.id)),
      });
      return { ctx, page };
    });
  // 5. menus and play mixed, debug menu included
  for (let i = 0; i < 8; i++)
    add("mixed-" + i, async (browser, steps) => {
      const { ctx, page } = await open(browser, { ...veteran, ...(i % 2 ? { "piccioni-lang": "en" } : {}) }, 900 + i);
      await monkey(page, rng(900 + i), steps, 400, { uiBias: 0.1, skip: noLeave });
      return { ctx, page };
    });
  return list;
}

const browser = await chromium.launch();
// make the veteran preset with this very build (same clicks on both builds; it is part of what is compared)
let veteran, nDebug;
{
  const { ctx, page } = await open(browser, {}, 7);
  await clickId(page, "dbg-btn");
  await adv(page, 100);
  const press = async (re) => {
    const b = await page.evaluate((src) => {
      const el = [...document.querySelectorAll("#dbg-list button")].find((e) =>
        new RegExp(src, "i").test(e.textContent),
      );
      if (!el) return null;
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, re);
    if (!b)
      throw new Error(
        "no debug button " +
          re +
          JSON.stringify(
            await page.evaluate(() => [...document.querySelectorAll("#dbg-list button")].map((e) => e.textContent)),
          ),
      );
    await page.mouse.click(b.x, b.y);
    await adv(page, 100);
  };
  await press("^\\+1000$");
  await press("^\\+1000$");
  await press("^(sblocca tutto|unlock everything)");
  await press("^(sblocca officina|unlock workshop)");
  if (
    await page.evaluate(
      () =>
        ![...document.querySelectorAll("#dbg-list button")]
          .find((e) => /^(Tutto|All)$/.test(e.textContent))
          .classList.contains("on"),
    )
  )
    await press("^(Tutto|All)$");
  const labels = await page.evaluate(() =>
    [...document.querySelectorAll("#dbg-list button")].map((e) => e.textContent),
  );
  nDebug = labels.length;
  const fin = await page.evaluate(() => window.__final());
  veteran = fin.storage;
  veteran["piccioni-tut"] = "1";
  veteran["piccioni-best"] = "1800";
  veteran.__labels = undefined;
  writeFileSync(outArg + ".labels.json", JSON.stringify(labels, null, 1));
  await ctx.close();
}
const all = scenarios(veteran, nDebug).filter((s) => s.name.includes(filter));
const out = { veteran, scenarios: {} };
let next = 0;
const worker = async () => {
  while (next < all.length) {
    const sc = all[next++];
    const steps = [];
    const t0 = Date.now();
    try {
      const { ctx, page } = await sc.fn(browser, steps);
      const fin = await page.evaluate(() => window.__final());
      out.scenarios[sc.name] = { steps, ...fin };
      await ctx.close();
    } catch (e) {
      out.scenarios[sc.name] = { steps, crash: String(e).slice(0, 300) };
    }
    process.stderr.write(sc.name + " " + (Date.now() - t0) + "ms\n");
  }
};
await Promise.all(Array.from({ length: Number(process.env.JOBS || 4) }, worker));
await browser.close();
writeFileSync(outArg, JSON.stringify(out));
console.log("wrote", outArg, Object.keys(out.scenarios).length, "scenarios");
