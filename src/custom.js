// Prati Fiscali Rush: the workshop (paint, stickers and helmets), personal records and score sharing.
// Kept in its own file so it merges easily: game.js hands over what it needs (G) and calls the hooks
// (drawPlayer, drawLook, helmet, shop, runOver, dbg, wipe, unlock). Everything is drawn with pixelfx.
// Saves: localStorage "piccioni-custom" (workshop) and "piccioni-records" (records); nothing else changes.

const URL_GAME = "https://0ne-ctrl.github.io/prati_fiscali_rush/";

export function custom(G) {
  const { R, h, el, $, L, CARS } = G;

  // ---------- catalogue (prices are provisional: the final balance pass may change them)
  // paint: [main, dark, light]; "def" keeps each vehicle's own colours (the black 4x4, the red and white enduro bike...)
  const PAINT = {
    def: { cost: 0 },
    white: { cost: 80, c: ["#eeeeea", "#b4b4b0", "#ffffff"] },
    black: { cost: 80, c: ["#1c1d22", "#0b0b0e", "#464a55"] },
    red: { cost: 80, c: ["#c8312f", "#8a1f1d", "#ec5a4a"] },
    blue: { cost: 80, c: ["#2a5aa8", "#183a72", "#5a8ad8"] },
    green: { cost: 80, c: ["#2f6e3e", "#1c4626", "#5a9a5a"] },
    yellow: { cost: 80, c: ["#f2c230", "#c8961a", "#ffe27a"] },
    silver: { cost: 120, c: ["#a8acb4", "#6e727a", "#dde0e6"] },
    orange: { cost: 100, c: ["#e8702a", "#a84a18", "#ffa060"] },
    pink: { cost: 100, c: ["#f08ab0", "#b85a80", "#ffc0d8"] },
    purple: { cost: 100, c: ["#7a4ab0", "#4e2a78", "#a880d8"] },
    gold: { cost: 400, c: ["#d4a020", "#8a6210", "#ffe070"] },
  };
  const STICKER = {
    none: { cost: 0 },
    stripes: { cost: 50 },
    heart: { cost: 50 },
    tri: { cost: 70 },
    checks: { cost: 80 },
    flames: { cost: 100 },
    spqr: { cost: 100 },
    pigeons: { cost: 150 },
  };
  // helmets: rider gear, shared by every two-wheeler. "def" keeps each bike's own helmet (the enduro's all-red one)
  const HELMET = {
    def: { cost: 0 },
    red: { cost: 60, hm: "#d8302a", hmD: "#9a1c18" },
    white: { cost: 60, hm: "#f0f0ec", hmD: "#b8bcc2" },
    black: { cost: 70, hm: "#2a2a30", hmD: "#141418" },
    yellow: { cost: 70, hm: "#f0c030", hmD: "#a8841a" },
    blue: { cost: 70, hm: "#2a5aa8", hmD: "#183a72" },
    tri: { cost: 160, hm: "#f4f4f0", hmD: "#c4c6c8" },
    gold: { cost: 320, hm: "#e8b830", hmD: "#9a7214", visor: "#5a3a10" },
  };
  // each vehicle's own body colours [main, dark, light] (as drawn in game.js) and where stickers go: [x, y, w, h] from (cx, by)
  const BODY = {
    red: { c: ["#c8312f", "#8a1f1d", "#ec5a4a"], st: [-17, -15, 34, 6] },
    jeep: { c: ["#1c1d22", "#0b0b0e", "#464a55"], st: [-20, -17, 38, 5] },
    micro: { c: ["#f2c230", "#c8961a", "#ffe27a"], st: [-14, -14, 28, 5] },
    cabrio: { c: ["#2aa0a0", "#17686a", "#7adcd2"], st: [-19, -14, 38, 5] },
    scoot: { c: ["#8fd6bc", "#4f9a80", "#d2f4e6"], st: [-17, -16, 13, 4] },
    maxi: { c: ["#3a4c72", "#222e48", "#7088b4"], st: [-19, -16, 15, 5] },
    guzzi: { c: ["#d6282a", "#8e1416"], st: [-12, -16, 11, 4] },
  };

  // ---------- texts
  Object.assign(G.TX.it, {
    cu_ws: "Officina",
    cu_wsDesc: "Vernice, adesivi e casco per i tuoi mezzi.",
    cu_wsBtn: "Personalizza",
    cu_paint: "Vernice",
    cu_sticker: "Adesivo",
    cu_helmet: "Casco",
    cu_helmetNote: "Il casco vale per tutti i mezzi a due ruote.",
    cu_need: "Servono {n} monete",
    cu_inUse: "Mezzo in uso",
    cu_tap: "Tocca un colore o un adesivo per provarlo.",
    cp_def: "Di serie",
    cp_white: "Bianco",
    cp_black: "Nero",
    cp_red: "Rosso",
    cp_blue: "Blu",
    cp_green: "Verde",
    cp_yellow: "Giallo",
    cp_silver: "Argento",
    cp_orange: "Arancio",
    cp_pink: "Rosa",
    cp_purple: "Viola",
    cp_gold: "Oro",
    cs_none: "Nessuno",
    cs_stripes: "Strisce",
    cs_heart: "Cuore",
    cs_tri: "Tricolore",
    cs_checks: "Scacchi",
    cs_flames: "Fiamme",
    cs_spqr: "SPQR",
    cs_pigeons: "Piccioni",
    ch_def: "Di serie",
    ch_red: "Rosso",
    ch_white: "Bianco",
    ch_black: "Nero opaco",
    ch_yellow: "Giallo",
    ch_blue: "Blu",
    ch_tri: "Tricolore",
    ch_gold: "Oro",
    cu_recs: "Record",
    cu_top: "Migliori corse",
    cu_byCar: "Per mezzo",
    cu_byZone: "Per zona di partenza",
    cu_byDiff: "Per difficoltà",
    cu_recDiff: "Record in modalità {d}!",
    cu_none: "Nessuna corsa ancora: vai a guidare!",
    cu_noRun: "Nessuna corsa",
    cu_locked: "Zona non ancora raggiunta",
    cu_abs: "Record assoluto",
    cu_from: "da ",
    cu_pts: "punti",
    cu_share: "Condividi",
    cu_shareHint: "Tieni premuto sull'immagine per salvarla, oppure:",
    cu_shareLink: "Condividi link",
    cu_save: "Salva immagine",
    cu_copy: "Copia testo",
    cu_copied: "Copiato!",
    cu_shareText: "Ho fatto {s} punti a Prati Fiscali Rush ({m} m, {d} cacche schivate)! Riesci a battermi?",
    cu_cardPts: "PUNTI",
    cu_cardDodged: "SCHIVATE",
    cu_cardFrom: "DA ",
    cu_cardBeat: "RIESCI A BATTERMI?",
    cu_cardBest: "NUOVO RECORD!",
    cu_recCar: "Record con questo mezzo!",
    cu_recZone: "Record partendo da {z}!",
    cu_recTop: "{n}° nella tua classifica",
    cu_dg: "Officina e record",
    cu_dgUnlock: "Sblocca officina",
    cu_dgReset: "Azzera officina",
    cu_dgFake: "Corse finte",
    cu_dgRecs: "Azzera record",
    cu_dgCard: "Prova condivisione",
  });
  Object.assign(G.TX.en, {
    cu_ws: "Workshop",
    cu_wsDesc: "Paint, stickers and a helmet for your rides.",
    cu_wsBtn: "Customise",
    cu_paint: "Paint",
    cu_sticker: "Sticker",
    cu_helmet: "Helmet",
    cu_helmetNote: "The helmet goes with every two-wheeler.",
    cu_need: "You need {n} coins",
    cu_inUse: "Your current ride",
    cu_tap: "Tap a colour or a sticker to try it on.",
    cp_def: "Factory",
    cp_white: "White",
    cp_black: "Black",
    cp_red: "Red",
    cp_blue: "Blue",
    cp_green: "Green",
    cp_yellow: "Yellow",
    cp_silver: "Silver",
    cp_orange: "Orange",
    cp_pink: "Pink",
    cp_purple: "Purple",
    cp_gold: "Gold",
    cs_none: "None",
    cs_stripes: "Stripes",
    cs_heart: "Heart",
    cs_tri: "Tricolour",
    cs_checks: "Checkers",
    cs_flames: "Flames",
    cs_spqr: "SPQR",
    cs_pigeons: "Pigeons",
    ch_def: "Stock",
    ch_red: "Red",
    ch_white: "White",
    ch_black: "Matte black",
    ch_yellow: "Yellow",
    ch_blue: "Blue",
    ch_tri: "Tricolour",
    ch_gold: "Gold",
    cu_recs: "Records",
    cu_top: "Best runs",
    cu_byCar: "By vehicle",
    cu_byZone: "By starting zone",
    cu_byDiff: "By difficulty",
    cu_recDiff: "Best in {d} mode!",
    cu_none: "No runs yet: go for a drive!",
    cu_noRun: "No runs yet",
    cu_locked: "Zone not reached yet",
    cu_abs: "All-time best",
    cu_from: "from ",
    cu_pts: "points",
    cu_share: "Share",
    cu_shareHint: "Long-press the picture to save it, or:",
    cu_shareLink: "Share link",
    cu_save: "Save picture",
    cu_copy: "Copy text",
    cu_copied: "Copied!",
    cu_shareText: "I scored {s} points in Prati Fiscali Rush ({m} m, {d} droppings dodged)! Can you beat me?",
    cu_cardPts: "POINTS",
    cu_cardDodged: "DODGED",
    cu_cardFrom: "FROM ",
    cu_cardBeat: "CAN YOU BEAT ME?",
    cu_cardBest: "NEW BEST!",
    cu_recCar: "Best ever with this ride!",
    cu_recZone: "Best ever from {z}!",
    cu_recTop: "#{n} in your top 10",
    cu_dg: "Workshop and records",
    cu_dgUnlock: "Unlock workshop",
    cu_dgReset: "Reset workshop",
    cu_dgFake: "Fake runs",
    cu_dgRecs: "Reset records",
    cu_dgCard: "Test sharing",
  });
  const fmt = (k, o) => L(k).replace(/\{(\w)\}/g, (_, x) => o[x]);

  // ---------- saves
  const CS0 = () => ({ own: { paint: ["def"], sticker: ["none"], helmet: ["def"] }, look: {}, helmet: "def" });
  let CS = CS0();
  try {
    const s = JSON.parse(localStorage.getItem("piccioni-custom") || "null");
    if (s) {
      CS = Object.assign(CS0(), s);
      CS.own = Object.assign(CS0().own, s.own);
    }
  } catch (e) {}
  const RC0 = () => ({ top: [], car: {}, zone: {}, diff: {} });
  let RC = RC0();
  try {
    const s = JSON.parse(localStorage.getItem("piccioni-records") || "null");
    if (s) RC = Object.assign(RC0(), s);
  } catch (e) {}
  const saveCS = () => {
    try {
      localStorage.setItem("piccioni-custom", JSON.stringify(CS));
    } catch (e) {}
  };
  const saveRC = () => {
    try {
      localStorage.setItem("piccioni-records", JSON.stringify(RC));
    } catch (e) {}
  };
  const owns = (kind, id) => CS.own[kind].includes(id);
  const lookOf = (id) => ({ paint: "def", sticker: "none", ...(CS.look[id] || {}) });

  // ---------- drawing the player's vehicle in its own look
  const mapCache = {};
  function paintMap(id, paint) {
    const pc = PAINT[paint]?.c,
      body = BODY[id];
    if (!pc || !body) return null;
    const key = id + ":" + paint;
    if (!mapCache[key]) {
      const m = new Map();
      body.c.forEach((src, i) => m.set(h(src), h(pc[i])));
      mapCache[key] = m;
    }
    return mapCache[key];
  }
  // the painter's colour arguments are packed RGBA numbers (always above 0xffffff), so a wrapper can swap them
  const mapArg = (x) => {
    const m = G.RMAP;
    return m && typeof x === "number" && x > 0xffffff && m.has(x) ? m.get(x) : x;
  };
  const wrapP = (p) =>
    new Proxy(p, {
      get(t, k) {
        const v = t[k];
        return typeof v === "function" ? (...a) => v.apply(t, a.map(mapArg)) : v;
      },
    });
  let drawingPlayer = false,
    helmetNow = "def";
  function drawLook(id, p, cx, by, a, look = lookOf(id), helmet = CS.helmet) {
    const v = CARS[id],
      m = paintMap(id, look.paint),
      keep = G.RMAP;
    G.RMAP = m;
    drawingPlayer = true;
    helmetNow = v.bike ? helmet : "def";
    try {
      v.draw(m ? wrapP(p) : p, cx, by, a);
    } finally {
      G.RMAP = keep;
      drawingPlayer = false;
      helmetNow = "def";
    }
    drawSticker(id, look, cx, by);
  }
  const drawPlayer = (p, cx, by, a) => drawLook(G.SAVE.car, p, cx, by, a);
  // called by game.js's rider() with the paint swap turned off, so a helmet keeps its colours
  function helmet(o) {
    if (!drawingPlayer || helmetNow === "def" || !HELMET[helmetNow]) return o;
    const d = HELMET[helmetNow];
    return Object.assign({}, o, { hm: h(d.hm), hmD: h(d.hmD), visor: d.visor ? h(d.visor) : o.visor, peak: null });
  }
  function helmetPost(p, o) {
    if (!drawingPlayer || helmetNow !== "tri") return;
    // green, white and red bands over the back of the shell, above the visor
    const [ex, ey] = o.head,
      cols = [h("#2a9a4a"), h("#2a9a4a"), h("#f4f4f0"), h("#d8282a"), h("#d8282a")];
    for (let dx = -4; dx <= 0; dx++)
      for (let dy = -4; dy <= 2; dy++)
        if (dx * dx + dy * dy <= 17 && (dy < -1 || dx < -1)) R(ex + dx, ey + dy, 1, 1, cols[dx + 4]);
  }
  const lum = (c) => {
    const n = parseInt(c.slice(1), 16);
    return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
  };
  const HEART = [".#.#.", "#####", ".###.", "..#.."],
    BIRD = [".##.", "####", ".#.."];
  const SPQR = [".##.##...#..##.", "#...#.#.#.#.#.#", ".#..##..#.#.##.", "..#.#...##..#.#", "##..#....##.#.#"];
  function drawSticker(id, look, cx, by) {
    const s = look.sticker,
      a = BODY[id]?.st;
    if (!a || !s || s === "none") return;
    const x0 = cx + a[0],
      y0 = by + a[1],
      w = a[2],
      hh = a[3];
    const main = PAINT[look.paint]?.c?.[0] || BODY[id].c[0],
      light = lum(main) > 150;
    const ink = h(light ? "#1a1214" : "#fff4dc");
    const px = (x, y, c) => {
      if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + hh) R(x, y, 1, 1, c);
    };
    const rows = (pat, x, y, c) => pat.forEach((r, j) => [...r].forEach((ch, i) => ch === "#" && px(x + i, y + j, c)));
    if (s === "stripes") {
      const ys = hh >= 4 ? [y0 + 1, y0 + hh - 2] : [y0 + 1];
      for (const y of ys) for (let x = x0; x < x0 + w; x++) px(x, y, ink);
    } else if (s === "checks") {
      for (let y = y0; y < y0 + Math.min(hh, 4); y++)
        for (let x = x0; x < x0 + w; x++)
          px(x, y, (((x - x0) >> 1) + ((y - y0) >> 1)) & 1 ? h("#1a1214") : h("#f4f4f0"));
    } else if (s === "flames") {
      // tongues of fire licking back from the front of the body
      const Y1 = h("#ffe066"),
        O = h("#ff8a1a"),
        RD = h("#d8301a");
      for (let j = 0; j < hh; j++) {
        const len = Math.round(w * (0.3 + 0.28 * (1 + Math.sin(j * 1.9 + 0.6))));
        for (let k = 0; k < len; k++) px(x0 + w - 1 - k, y0 + j, k < len * 0.4 ? Y1 : k < len * 0.75 ? O : RD);
      }
    } else if (s === "tri") {
      const fx = x0 + 2,
        fy = y0 + Math.max(0, (hh - 4) >> 1),
        cols = [h("#2a9a4a"), h("#f4f4f0"), h("#d8282a")];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) px(fx + i, fy + j, cols[i >> 1]);
    } else if (s === "heart") {
      const c =
        id === "red" || look.paint === "red" || (look.paint === "def" && id === "guzzi") ? h("#fff4dc") : h("#e8303a");
      rows(HEART, x0 + ((w - 5) >> 1), y0 + Math.max(0, (hh - 4) >> 1), c);
    } else if (s === "spqr") {
      const c = light ? h("#7a1a12") : h("#ffd860");
      rows(SPQR, x0 + ((w - 15) >> 1), y0 + Math.max(0, (hh - 5) >> 1), c);
    } else if (s === "pigeons") {
      // kill marks, like a fighter's: three pigeons dodged
      for (let i = 0; i < 3; i++) rows(BIRD, x0 + w - 5 - i * 5, y0 + Math.max(0, (hh - 3) >> 1), ink);
    }
  }

  // ---------- styles and screens, added to the page from here so the shell stays as it was
  const css = document.createElement("style");
  css.textContent = `
.cu-btn{font:400 12px Silkscreen,ui-monospace,monospace;min-height:44px;padding:10px 14px;background:transparent;color:var(--ink);border:2px solid #e3a948;cursor:pointer}
.cu-btn.gold{background:rgba(227,169,72,.18);color:var(--gold)}
.tutb.cu-btn{min-height:36px;padding:6px 12px}
.cu-prev{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;position:sticky;top:0;z-index:1;background:rgb(36,16,12);padding-bottom:2px}
.cu-prev canvas{width:210px;height:138px;image-rendering:pixelated;flex:none}
.cu-arrow{font:700 18px Silkscreen,ui-monospace,monospace;min-width:44px;min-height:44px;background:transparent;color:var(--gold);border:2px solid #8a5a2a;cursor:pointer}
.cu-name{margin:0;text-align:center;font-size:13px;color:var(--gold)}
.cu-name small{display:block;font-size:10px;color:#ffe6b0}
.chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.chip{display:flex;flex-direction:column;align-items:center;gap:3px;font:400 10px/1.2 Silkscreen,ui-monospace,monospace;min-height:58px;padding:5px 2px;background:rgba(255,244,220,.07);color:var(--ink);border:2px solid #8a5a2a;cursor:pointer}
.chip .sw{width:26px;height:14px;border:2px solid #2b1410;image-rendering:pixelated}
.chip .pr{color:var(--gold);font-size:9px}
.chip.lock .sw{opacity:.75}
.chip.on{border-color:var(--gold);background:rgba(255,216,96,.22)}
.chip.try{border-color:#fff;border-style:dashed}
.cu-bar{width:100%;max-width:340px;display:flex;gap:8px;align-items:center;justify-content:center;min-height:44px}
.cu-bar[hidden]{display:none}
.cu-bar p{margin:0;font-size:11px;color:#ffe6b0}
.rec{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:8px;align-items:center;background:rgba(255,244,220,.07);border:2px solid #8a5a2a;padding:6px 8px;text-align:left}
.rec.pic{grid-template-columns:70px minmax(0,1fr) auto}
.rec canvas{width:70px;height:46px;image-rendering:pixelated}
.rec.new{border-color:var(--gold);background:rgba(255,216,96,.18)}
.rec .n{color:#ffe6b0;font-size:13px}
.rec .s{color:var(--gold);font-size:16px;font-weight:700;text-align:right}
.rec p{margin:0;font-size:10px;line-height:1.45;color:var(--ink)}
.rec b{color:var(--gold);font-size:12px}
.cu-empty{font-size:11px;color:#ffe6b0;margin:4px 0;text-align:left}
#cu-img{max-width:100%;max-height:52vh;image-rendering:pixelated;border:3px solid #e3a948;-webkit-touch-callout:default;user-select:auto;-webkit-user-select:auto;touch-action:auto}
#share .row{max-width:340px}
`;
  document.head.append(css);
  const cab = $("cab");
  const panel = (id, titleKey, bodyId, extra = "") => {
    const d = el("div", "ov shop");
    d.id = id;
    d.hidden = true;
    d.innerHTML = `<div class="shop-h"><h2 data-t="${titleKey}"></h2><p class="wallet"><span class="coin"></span><b class="cu-wallet">0</b></p></div><div class="list" id="${bodyId}"></div>${extra}<button class="big" data-t="back"></button>`;
    d.addEventListener("pointerdown", (e) => e.stopPropagation());
    cab.insertBefore(d, $("pause"));
    return d;
  };
  const wsP = panel(
    "cust",
    "cu_ws",
    "cu-list",
    `<div class="cu-bar" id="cu-bar" hidden><p id="cu-need"></p><button class="buy" id="cu-buy"></button></div>`,
  );
  const recP = panel("recs", "cu_recs", "rec-list");
  const shP = el("div", "ov shop");
  shP.id = "share";
  shP.hidden = true;
  shP.innerHTML = `<div class="shop-h"><h2 data-t="cu_share"></h2></div><img id="cu-img" alt=""><p class="small" data-t="cu_shareHint"></p>
<div class="row"><button class="cu-btn gold" id="cu-sh-link" data-t="cu_shareLink"></button><button class="cu-btn" id="cu-sh-save" data-t="cu_save"></button><button class="cu-btn" id="cu-sh-copy" data-t="cu_copy"></button></div><button class="big" data-t="back"></button>`;
  shP.addEventListener("pointerdown", (e) => e.stopPropagation());
  cab.insertBefore(shP, $("pause"));
  // buttons on the title and game-over screens (the home screen tidy-up may move them)
  const btn = (cls, key, id) => {
    const b = el("button", cls);
    b.dataset.t = key;
    b.id = id;
    return b;
  };
  // the home and game-over screens already have tiles for these; add them only if the page lacks them
  if (!$("recbtn")) $("tutbtn").after(btn("cu-btn tutb", "cu_recs", "recbtn"));
  if (!$("sharebtn")) {
    const overRow = el("div", "row");
    overRow.append(btn("cu-btn gold", "cu_share", "sharebtn"), btn("cu-btn", "cu_recs", "recbtn2"));
    $("shopbtn2").after(overRow);
  }
  const oRec = el("p", "small");
  oRec.id = "o-rec";
  $("o-best").after(oRec);

  let from = "title";
  const OVS = ["title", "over", "shop", "cust", "recs", "share"];
  function openPanel(d, src) {
    from = src;
    for (const id of OVS) $(id).hidden = true;
    d.hidden = false;
    for (const w of d.querySelectorAll(".cu-wallet")) w.textContent = G.SAVE.coins;
  }
  function closePanel(d) {
    d.hidden = true;
    $(from).hidden = false;
    if (from === "shop") G.renderShop();
    if (from === "over") $("o-wallet").textContent = G.SAVE.coins;
    G.showWallet();
  }
  for (const d of [wsP, recP, shP])
    d.querySelector(".big").addEventListener("click", () => {
      G.SND.click();
      closePanel(d);
    });

  // ---------- the workshop
  let wsCar = "red",
    tryK = null,
    tryId = null;
  function preview(id, look, hm, w = 70, hh = 46, road = true) {
    const keep = G.F,
      c = document.createElement("canvas"),
      f = G.createFrame(w, hh);
    G.F = f;
    const p = G.painterFor(f).place(0, 0);
    if (road) {
      R(0, hh - 6, w, 6, h("#55525a"));
      R(0, hh - 6, w, 1, h("#625f68"));
      for (let x = 2; x < w; x += 12) R(x, hh - 3, 6, 1, h("#efe9da"));
    }
    drawLook(id, p, Math.round(w / 2) + 1, hh - 5, 0.6, look, hm);
    const img = new ImageData(w, hh);
    G.composite(f, img.data, null);
    G.F = keep;
    c.width = w;
    c.height = hh;
    c.getContext("2d").putImageData(img, 0, 0);
    return c;
  }
  function swatch(kind, id) {
    const c = document.createElement("canvas");
    c.className = "sw";
    c.width = 13;
    c.height = 7;
    const x = c.getContext("2d");
    if (kind === "paint") {
      const cc = PAINT[id].c || BODY[wsCar].c;
      x.fillStyle = cc[0];
      x.fillRect(0, 0, 13, 7);
      x.fillStyle = cc[2] || cc[0];
      x.fillRect(0, 0, 13, 1);
      x.fillStyle = cc[1];
      x.fillRect(0, 5, 13, 2);
    } else if (kind === "helmet") {
      const d = HELMET[id],
        hm = d.hm || { maxi: "#f0f0ec", scoot: "#d8302a" }[wsCar] || "#d6282a";
      x.fillStyle = "#3a2418";
      x.fillRect(0, 0, 13, 7);
      x.fillStyle = hm;
      x.fillRect(3, 0, 7, 7);
      x.fillRect(2, 1, 9, 5);
      x.fillStyle = d.visor || "#1a2430";
      x.fillRect(7, 2, 4, 2);
      if (id === "tri") {
        x.fillStyle = "#2a9a4a";
        x.fillRect(2, 1, 2, 5);
        x.fillStyle = "#d8282a";
        x.fillRect(5, 0, 2, 3);
      }
    } else {
      // a sticker on a plain grey panel
      const keep = G.F,
        f = G.createFrame(13, 7);
      G.F = f;
      R(0, 0, 13, 7, h("#8a8e96"));
      drawSticker("_sw", { sticker: id, paint: "silver" }, 0, 0);
      const img = new ImageData(13, 7);
      G.composite(f, img.data, null);
      G.F = keep;
      x.putImageData(img, 0, 0);
    }
    return c;
  }
  BODY._sw = { c: ["#8a8e96"], st: [0, 0, 13, 7] };
  function wsRender() {
    const list = $("cu-list"),
      top = list.scrollTop;
    list.textContent = "";
    for (const w of wsP.querySelectorAll(".cu-wallet")) w.textContent = G.SAVE.coins;
    const owned = Object.keys(CARS).filter((id) => G.SAVE.cars.includes(id));
    if (!owned.includes(wsCar)) wsCar = G.SAVE.car;
    const look = lookOf(wsCar),
      hm = CS.helmet;
    if (tryK === "paint") look.paint = tryId;
    else if (tryK === "sticker") look.sticker = tryId;
    const bike = !!CARS[wsCar].bike;
    // vehicle picker and big preview
    const pv = el("div", "cu-prev"),
      prev = el("button", "cu-arrow", "◀"),
      next = el("button", "cu-arrow", "▶");
    const step = (d) => {
      const i = owned.indexOf(wsCar);
      wsCar = owned[(i + d + owned.length) % owned.length];
      tryK = null;
      G.SND.click();
      wsRender();
    };
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    prev.disabled = next.disabled = owned.length < 2;
    pv.append(prev, preview(wsCar, look, tryK === "helmet" ? tryId : hm), next);
    list.append(pv);
    const nm = el("p", "cu-name", L("n_" + wsCar));
    if (wsCar === G.SAVE.car) nm.append(el("small", "", L("cu_inUse")));
    list.append(nm);
    const section = (kind, cat, cur, titleKey, prefix) => {
      list.append(el("h3", "", L(titleKey)));
      const g = el("div", "chips");
      for (const id of Object.keys(cat)) {
        const has = owns(kind, id),
          isTry = tryK === kind && tryId === id;
        const b = el(
          "button",
          "chip" + (has ? "" : " lock") + (cur === id && !isTry && tryK !== kind ? " on" : "") + (isTry ? " try" : ""),
        );
        b.append(swatch(kind, id), el("span", "", L(prefix + id)));
        if (!has) b.append(el("span", "pr", "● " + cat[id].cost));
        b.addEventListener("click", () => {
          if (has) {
            if (kind === "helmet") CS.helmet = id;
            else {
              CS.look[wsCar] = { ...lookOf(wsCar), [kind]: id };
            }
            tryK = null;
            saveCS();
            G.SND.pick();
          } else {
            tryK = kind;
            tryId = id;
            G.SND.click();
          }
          wsRender();
        });
        g.append(b);
      }
      list.append(g);
    };
    section("paint", PAINT, lookOf(wsCar).paint, "cu_paint", "cp_");
    section("sticker", STICKER, lookOf(wsCar).sticker, "cu_sticker", "cs_");
    if (bike) {
      section("helmet", HELMET, CS.helmet, "cu_helmet", "ch_");
      list.append(el("p", "dhint", L("cu_helmetNote")));
    } else list.append(el("p", "dhint", L("cu_tap")));
    // buy bar for the colour being tried
    const bar = $("cu-bar");
    if (tryK) {
      const cat = { paint: PAINT, sticker: STICKER, helmet: HELMET }[tryK],
        cost = cat[tryId].cost,
        can = G.SAVE.coins >= cost;
      const pre = { paint: "cp_", sticker: "cs_", helmet: "ch_" }[tryK];
      bar.hidden = false;
      $("cu-need").textContent = can ? "" : fmt("cu_need", { n: cost });
      $("cu-buy").textContent = L("buy") + " " + L(pre + tryId) + " · " + cost;
      $("cu-buy").disabled = !can;
    } else bar.hidden = true;
    list.scrollTop = top;
  }
  $("cu-buy").addEventListener("click", () => {
    if (!tryK) return;
    const cat = { paint: PAINT, sticker: STICKER, helmet: HELMET }[tryK],
      cost = cat[tryId].cost;
    if (G.SAVE.coins < cost) return;
    G.SAVE.coins -= cost;
    G.store();
    if (!owns(tryK, tryId)) CS.own[tryK].push(tryId);
    if (tryK === "helmet") CS.helmet = tryId;
    else CS.look[wsCar] = { ...lookOf(wsCar), [tryK]: tryId };
    tryK = null;
    saveCS();
    G.initAudio();
    G.SND.buy();
    wsRender();
  });
  function openWorkshop(src) {
    G.initAudio();
    G.SND.click();
    wsCar = G.SAVE.car;
    tryK = null;
    openPanel(wsP, typeof src === "string" ? src : "shop");
    $("cu-list").scrollTop = 0;
    wsRender();
  }
  if ($("wsbtn")) $("wsbtn").addEventListener("click", () => openWorkshop("title"));
  // in the shop: a row that opens the workshop, at the top of the garage
  function shop(list) {
    const it = el("div", "item pic");
    it.append(preview(G.SAVE.car, lookOf(G.SAVE.car), CS.helmet, 70, 46, false));
    const tx = el("div", "tx");
    tx.append(el("b", "", L("cu_ws")), el("p", "", L("cu_wsDesc")));
    const b = el("button", "buy", L("cu_wsBtn"));
    b.addEventListener("click", openWorkshop);
    tx.append(b);
    it.append(tx);
    const gh = [...list.querySelectorAll("h3")].find((x) => x.textContent === L("carH"));
    if (gh) gh.after(it);
    else list.append(it);
  }

  // ---------- records: best runs, best per vehicle and per starting zone, on this device
  let lastRun = null;
  function runOver(r) {
    const run = {
      s: r.s,
      m: r.m,
      d: r.d,
      c: G.SAVE.car,
      z: G.startZone(),
      t: Date.now(),
      df: r.df || "normal",
      px: r.px || 0,
    };
    // only beating an earlier score is news (the first run with a vehicle or from a zone sets the mark quietly)
    const pc = RC.car[run.c],
      pz = RC.zone[run.z];
    if (!pc || run.s > pc.s) RC.car[run.c] = { s: run.s, m: run.m, t: run.t };
    if (!pz || run.s > pz.s) RC.zone[run.z] = { s: run.s, m: run.m, t: run.t };
    const pd = RC.diff[run.df];
    if (!pd || run.s > pd.s) RC.diff[run.df] = { s: run.s, m: run.m, t: run.t };
    RC.top.push(run);
    RC.top.sort((a, b) => b.s - a.s || a.t - b.t);
    RC.top = RC.top.slice(0, 10);
    saveRC();
    lastRun = {
      ...run,
      best: r.best,
      rank: RC.top.indexOf(run) + 1,
      carRec: !!pc && run.s > pc.s,
      zoneRec: !!pz && run.s > pz.s,
      diffRec: !!pd && run.s > pd.s && run.df !== "normal",
      snap: snapshot(),
    };
    recText();
    buildCard();
  }
  function recText() {
    if (!lastRun) return;
    const r = lastRun,
      bits = [];
    if (!r.best) {
      if (r.carRec) bits.push(L("cu_recCar"));
      else if (r.zoneRec) bits.push(fmt("cu_recZone", { z: L("zn" + r.z) }));
      else if (r.diffRec) bits.push(fmt("cu_recDiff", { d: L("df_" + r.df) }));
      else if (r.rank > 1 && r.rank <= 10 && RC.top.length > 2) bits.push(fmt("cu_recTop", { n: r.rank }));
    }
    oRec.textContent = bits.join(" · ");
    oRec.hidden = !bits.length;
  }
  const date = (t) =>
    new Date(t).toLocaleDateString(G.lang === "it" ? "it-IT" : "en-GB", { day: "2-digit", month: "2-digit" });
  function recRender() {
    const list = $("rec-list");
    list.textContent = "";
    for (const w of recP.querySelectorAll(".cu-wallet")) w.textContent = G.SAVE.coins;
    const row = (n, title, sub, score, pic, isNew) => {
      const r = el("div", "rec" + (pic ? " pic" : "") + (isNew ? " new" : ""));
      r.append(pic || el("span", "n", n));
      const tx = el("div", "");
      tx.append(el("b", "", title));
      if (sub) tx.append(el("p", "", sub));
      r.append(tx, el("span", "s", score));
      return r;
    };
    list.append(el("h3", "", L("cu_top")));
    if (!RC.top.length) list.append(el("p", "cu-empty", L("cu_none")));
    RC.top.forEach((x, i) =>
      list.append(
        row(
          i + 1 + ".",
          L("n_" + x.c),
          x.m +
            " m · " +
            L("cu_from") +
            L("zn" + x.z) +
            (x.df && x.df !== "normal" ? " · " + L("df_" + x.df) : "") +
            " · " +
            date(x.t),
          String(x.s),
          null,
          lastRun && x.t === lastRun.t,
        ),
      ),
    );
    list.append(el("h3", "", L("cu_byCar")));
    for (const id of Object.keys(CARS)) {
      const r = RC.car[id];
      list.append(
        row(
          "",
          L("n_" + id),
          r ? r.m + " m · " + date(r.t) : L("cu_noRun"),
          r ? String(r.s) : "–",
          preview(id, lookOf(id), CS.helmet, 70, 46, false),
          lastRun && r && r.t === lastRun.t,
        ),
      );
    }
    list.append(el("h3", "", L("cu_byZone")));
    G.ZONES.forEach((z, i) => {
      const r = RC.zone[i],
        open = i <= (G.SAVE.zone | 0);
      list.append(
        row(
          "",
          L("zn" + i),
          r ? r.m + " m · " + date(r.t) : open ? L("cu_noRun") : L("cu_locked"),
          r ? String(r.s) : "–",
          null,
          lastRun && r && r.t === lastRun.t,
        ),
      );
    });
    recDiff(list, row);
  }
  // continued in recRender: one line per difficulty
  function recDiff(list, row) {
    list.append(el("h3", "", L("cu_byDiff")));
    for (const d of ["easy", "normal", "roman"]) {
      const r = RC.diff[d];
      list.append(
        row(
          "",
          L("df_" + d),
          r ? r.m + " m · " + date(r.t) : L("cu_noRun"),
          r ? String(r.s) : "–",
          null,
          lastRun && r && r.t === lastRun.t,
        ),
      );
    }
  }
  function openRecs(src) {
    G.initAudio();
    G.SND.click();
    openPanel(recP, src);
    $("rec-list").scrollTop = 0;
    recRender();
  }
  $("recbtn").addEventListener("click", () => openRecs("title"));
  $("recbtn2").addEventListener("click", () => openRecs("over"));

  // ---------- sharing: a picture of the moment you got splatted, with the score, for the phone's share sheet
  // translucent pixels over nothing show the cabinet's dark brown behind them, as on screen
  const mixInk = (c, a) =>
    ((255 << 24) |
      (((((c >>> 16) & 255) * a + 0x10 * (1 - a)) | 0) << 16) |
      (((((c >>> 8) & 255) * a + 0x14 * (1 - a)) | 0) << 8) |
      (((c & 255) * a + 0x2b * (1 - a)) | 0)) >>>
    0;
  function snapshot() {
    const f = G.F;
    return { w: f.w, h: f.h, c: f.color.slice() };
  }
  const CW = 240,
    CH = 346,
    CK = 4;
  let cardCanvas = null,
    cardFile = null,
    cardUrl = "";
  function drawCard(r) {
    const keep = G.F,
      f = G.createFrame(CW, CH);
    G.F = f;
    const p = G.painterFor(f).place(0, 0),
      ink = h("#2b1410"),
      gold = h("#ffd860"),
      cream = h("#fff4dc"),
      terra = h("#b8552e");
    R(0, 0, CW, CH, ink);
    R(3, 3, CW - 6, CH - 6, terra);
    R(5, 5, CW - 10, 1, h("#e3a948"));
    R(5, CH - 6, CW - 10, 1, h("#e3a948"));
    p.text("PRATI FISCALI RUSH", CW / 2, 10, gold, { font: "big", scale: 2, align: "center", shadow: h("#8a2c14") });
    p.text("JONIO - ROMA", CW / 2, 28, h("#ffe6b0"), { align: "center" });
    // the last frame of the run, without the score bar
    const sh = 196,
      sy = 37,
      s = r.snap;
    R(5, sy - 1, CW - 10, sh + 2, ink);
    if (s) {
      const top = Math.max(22, s.h - sh);
      for (let y = 0; y < sh && top + y < s.h; y++)
        for (let x = 6; x < CW - 6; x++) {
          const c = s.c[(top + y) * s.w + x],
            a = (c >>> 24) / 255;
          f.color[(sy + y) * CW + x] = a >= 1 ? c : mixInk(c, a);
        }
    }
    if (r.best) {
      const t = L("cu_cardBest"),
        w = p.measure(t, { font: "big" })[0] + 12;
      R(6, sy + 8, w, 13, h("#c8202a"));
      R(6, sy + 21, w, 1, h("#8a1218"));
      p.text(t, 12, sy + 11, cream, { font: "big" });
    }
    p.text(String(r.s), CW / 2, 243, gold, { font: "big", scale: 3, align: "center", outline: ink });
    p.text(L("cu_cardPts"), CW / 2, 270, h("#ffe6b0"), { align: "center" });
    p.text(r.m + " M - " + r.d + " " + L("cu_cardDodged"), CW / 2, 282, cream, { align: "center" });
    p.text(
      (
        L("n_" + r.c) +
        " - " +
        L("cu_cardFrom") +
        L("zn" + r.z) +
        (r.df && r.df !== "normal" ? " - " + L("df_" + r.df) : "")
      ).toUpperCase(),
      CW / 2,
      292,
      cream,
      { align: "center" },
    );
    p.text(L("cu_cardBeat"), CW / 2, 308, gold, { font: "big", align: "center", shadow: h("#8a2c14") });
    p.text("0NE-CTRL.GITHUB.IO/PRATI_FISCALI_RUSH", CW / 2, 328, h("#ffe6b0"), { align: "center" });
    const img = new ImageData(CW, CH);
    G.composite(f, img.data, null);
    G.F = keep;
    const small = document.createElement("canvas");
    small.width = CW;
    small.height = CH;
    small.getContext("2d").putImageData(img, 0, 0);
    const big = document.createElement("canvas");
    big.width = CW * CK;
    big.height = CH * CK;
    const bx = big.getContext("2d");
    bx.imageSmoothingEnabled = false;
    bx.drawImage(small, 0, 0, CW * CK, CH * CK);
    return big;
  }
  // made as soon as the run ends, so the share button can open the share sheet straight from the tap
  function buildCard() {
    if (!lastRun) return;
    cardCanvas = drawCard(lastRun);
    cardFile = null;
    try {
      cardUrl = cardCanvas.toDataURL("image/png");
    } catch (e) {
      cardUrl = "";
    }
    const mine = cardCanvas;
    try {
      cardCanvas.toBlob((b) => {
        if (b && mine === cardCanvas)
          cardFile = new File([b], "prati-fiscali-rush-" + lastRun.s + ".png", { type: "image/png" });
      }, "image/png");
    } catch (e) {}
  }
  const shareText = () => fmt("cu_shareText", { s: lastRun.s, m: lastRun.m, d: lastRun.d });
  function openShareFallback(src) {
    openPanel(shP, src);
    $("cu-img").src = cardUrl;
    $("cu-img").alt = shareText();
    $("cu-sh-link").hidden = !navigator.share;
  }
  $("sharebtn").addEventListener("click", async () => {
    if (!lastRun) return;
    G.initAudio();
    G.SND.click();
    const data = { files: cardFile ? [cardFile] : [], title: "Prati Fiscali Rush", text: shareText() + " " + URL_GAME };
    if (cardFile && navigator.canShare && navigator.canShare({ files: data.files })) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    openShareFallback("over");
  });
  $("cu-sh-link").addEventListener("click", async () => {
    try {
      await navigator.share({ title: "Prati Fiscali Rush", text: shareText(), url: URL_GAME });
    } catch (e) {}
  });
  $("cu-sh-save").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = cardUrl;
    a.download = "prati-fiscali-rush-" + lastRun.s + ".png";
    document.body.append(a);
    a.click();
    a.remove();
    G.SND.pick();
  });
  $("cu-sh-copy").addEventListener("click", async () => {
    const t = shareText() + " " + URL_GAME,
      b = $("cu-sh-copy");
    let ok = false;
    try {
      await navigator.clipboard.writeText(t);
      ok = true;
    } catch (e) {
      try {
        const ta = document.createElement("textarea");
        ta.value = t;
        document.body.append(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch (e2) {}
    }
    if (ok) {
      b.textContent = L("cu_copied");
      G.SND.pick();
      setTimeout(() => (b.textContent = L("cu_copy")), 1500);
    }
  });
  // the card and the record line are in the chosen language: remake them when it changes
  for (const b of document.querySelectorAll(".lang"))
    b.addEventListener("click", () =>
      setTimeout(() => {
        recText();
        if (lastRun && !$("over").hidden) buildCard();
      }, 0),
    );

  // ---------- debug menu entries
  function dbg(grid) {
    const done = () => {
      G.initAudio();
      G.SND.buy();
      G.dbgRender();
    };
    grid(L("cu_dg"), [
      [
        L("cu_dgUnlock"),
        () => {
          unlock();
          done();
        },
      ],
      [
        L("cu_dgReset"),
        () => {
          CS = CS0();
          saveCS();
          done();
        },
      ],
      [
        L("cu_dgFake"),
        () => {
          const ids = Object.keys(CARS);
          for (let i = 0; i < 8; i++) {
            const run = {
              s: 200 + ((Math.random() * 3800) | 0),
              m: 0,
              d: (Math.random() * 90) | 0,
              c: ids[i % ids.length],
              z: i % G.ZONES.length,
              t: Date.now() - i * 86400000 * 1.3,
            };
            run.m = Math.round(run.s * 0.8);
            RC.top.push(run);
            if (!RC.car[run.c] || run.s > RC.car[run.c].s) RC.car[run.c] = { s: run.s, m: run.m, t: run.t };
            if (!RC.zone[run.z] || run.s > RC.zone[run.z].s) RC.zone[run.z] = { s: run.s, m: run.m, t: run.t };
          }
          RC.top.sort((a, b) => b.s - a.s);
          RC.top = RC.top.slice(0, 10);
          saveRC();
          done();
        },
      ],
      [
        L("cu_dgRecs"),
        () => {
          RC = RC0();
          lastRun = null;
          saveRC();
          done();
        },
      ],
      [
        L("cu_dgCard"),
        () => {
          lastRun = {
            s: 1234,
            m: 987,
            d: 42,
            c: G.SAVE.car,
            z: G.startZone(),
            t: Date.now(),
            best: true,
            rank: 1,
            snap: snapshot(),
          };
          if (G.st !== "over" && G.st !== "title") return;
          buildCard();
          $("dbg").hidden = true;
          G.dbgShowBtn();
          openShareFallback(G.st);
        },
      ],
    ]);
  }
  function unlock() {
    CS.own = { paint: Object.keys(PAINT), sticker: Object.keys(STICKER), helmet: Object.keys(HELMET) };
    saveCS();
  }
  function wipe() {
    CS = CS0();
    RC = RC0();
    lastRun = null;
    try {
      localStorage.removeItem("piccioni-custom");
      localStorage.removeItem("piccioni-records");
    } catch (e) {}
  }

  return { drawPlayer, drawLook, helmet, helmetPost, shop, runOver, dbg, wipe, unlock };
}
