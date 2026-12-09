// The workshop screen: a preview of the vehicle and chips to try, buy and pick paints,
// stickers and helmets.
import { composite, createFrame, hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { fill, view } from "../core/screen.js";
import { save, storeSave } from "../data/save.js";
import { format, tr } from "../i18n/index.js";
import { CARS } from "../vehicles/vehicles.js";
import { BODY, HELMET, PAINT, STICKER, STOCK_HELMET } from "./catalogue.js";
import { drawSticker, lookPreview } from "./look.js";
import { openPanel } from "./panels.js";
import { lookOf, owns, storeLooks, workshopData } from "./store.js";

// the workshop
let shownCar = "red",
  tryKind = null,
  tryId = null;
function swatch(kind, id) {
  const c = document.createElement("canvas");
  c.className = "sw";
  c.width = 13;
  c.height = 7;
  const x = c.getContext("2d");
  if (kind === "paint") {
    const cc = PAINT[id].c || BODY[shownCar].c;
    x.fillStyle = cc[0];
    x.fillRect(0, 0, 13, 7);
    x.fillStyle = cc[2] || cc[0];
    x.fillRect(0, 0, 13, 1);
    x.fillStyle = cc[1];
    x.fillRect(0, 5, 13, 2);
  } else if (kind === "helmet") {
    const d = HELMET[id],
      stock = STOCK_HELMET[shownCar] || STOCK_HELMET.guzzi,
      hm = d.hm || stock.hm;
    x.fillStyle = "#3a2418";
    x.fillRect(0, 0, 13, 7);
    x.fillStyle = hm;
    x.fillRect(3, 0, 7, 7);
    x.fillRect(2, 1, 9, 5);
    x.fillStyle = d.visor || "#1a2430";
    x.fillRect(7, 2, 4, 2);
    if (!d.hm) {
      x.fillStyle = stock.hmT;
      x.fillRect(3, 0, 7, 2);
      x.fillRect(2, 1, 9, 1);
    }
    if (id === "tri") {
      x.fillStyle = "#2a9a4a";
      x.fillRect(2, 1, 2, 5);
      x.fillStyle = "#d8282a";
      x.fillRect(5, 0, 2, 3);
    }
  } else {
    // a sticker on a plain grey panel
    const keep = view.frame,
      f = createFrame(13, 7);
    view.frame = f;
    fill(0, 0, 13, 7, hex("#8a8e96"));
    drawSticker("_sw", { sticker: id, paint: "silver" }, 0, 0);
    const img = new ImageData(13, 7);
    composite(f, img.data, null);
    view.frame = keep;
    x.putImageData(img, 0, 0);
  }
  return c;
}
function renderWorkshop() {
  const list = $("cu-list"),
    top = list.scrollTop;
  list.textContent = "";
  for (const w of $("cust").querySelectorAll(".cu-wallet")) w.textContent = save.coins;
  const owned = Object.keys(CARS).filter((id) => save.cars.includes(id));
  if (!owned.includes(shownCar)) shownCar = save.car;
  const look = lookOf(shownCar),
    hm = workshopData.looks.helmet;
  if (tryKind === "paint") look.paint = tryId;
  else if (tryKind === "sticker") look.sticker = tryId;
  const bike = !!CARS[shownCar].bike;
  // vehicle picker and big preview
  const pv = makeEl("div", "cu-prev"),
    prev = makeEl("button", "cu-arrow", "◀"),
    next = makeEl("button", "cu-arrow", "▶");
  const step = (d) => {
    const i = owned.indexOf(shownCar);
    shownCar = owned[(i + d + owned.length) % owned.length];
    tryKind = null;
    sfx.click();
    renderWorkshop();
  };
  prev.setAttribute("aria-label", tr("cu_prevAria"));
  next.setAttribute("aria-label", tr("cu_nextAria"));
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  prev.disabled = next.disabled = owned.length < 2;
  pv.append(prev, lookPreview(shownCar, look, tryKind === "helmet" ? tryId : hm), next);
  list.append(pv);
  const nm = makeEl("p", "cu-name", tr("n_" + shownCar));
  if (shownCar === save.car) nm.append(makeEl("small", "", tr("cu_inUse")));
  list.append(nm);
  const section = (kind, cat, cur, titleKey, prefix) => {
    list.append(makeEl("h3", "", tr(titleKey)));
    const g = makeEl("div", "chips");
    for (const id of Object.keys(cat)) {
      const has = owns(kind, id),
        isTry = tryKind === kind && tryId === id;
      const b = makeEl(
        "button",
        "chip" + (has ? "" : " lock") + (cur === id && !isTry && tryKind !== kind ? " on" : "") + (isTry ? " try" : ""),
      );
      b.append(swatch(kind, id), makeEl("span", "", tr(prefix + id)));
      if (!has) b.append(makeEl("span", "pr", "● " + cat[id].cost));
      b.addEventListener("click", () => {
        if (has) {
          if (kind === "helmet") workshopData.looks.helmet = id;
          else {
            workshopData.looks.look[shownCar] = { ...lookOf(shownCar), [kind]: id };
          }
          tryKind = null;
          storeLooks();
          sfx.pick();
        } else {
          tryKind = kind;
          tryId = id;
          sfx.click();
        }
        renderWorkshop();
      });
      g.append(b);
    }
    list.append(g);
  };
  section("paint", PAINT, lookOf(shownCar).paint, "cu_paint", "cp_");
  section("sticker", STICKER, lookOf(shownCar).sticker, "cu_sticker", "cs_");
  if (bike) {
    section("helmet", HELMET, workshopData.looks.helmet, "cu_helmet", "ch_");
    list.append(makeEl("p", "dhint", tr("cu_helmetNote")));
  } else list.append(makeEl("p", "dhint", tr("cu_tap")));
  // buy bar for the colour being tried
  const bar = $("cu-bar");
  if (tryKind) {
    const cat = { paint: PAINT, sticker: STICKER, helmet: HELMET }[tryKind],
      cost = cat[tryId].cost,
      can = save.coins >= cost;
    const pre = { paint: "cp_", sticker: "cs_", helmet: "ch_" }[tryKind];
    bar.hidden = false;
    $("cu-need").textContent = can ? "" : format("cu_need", { n: cost });
    $("cu-buy").textContent = tr("buy") + " " + tr(pre + tryId) + " · " + cost;
    $("cu-buy").disabled = !can;
  } else bar.hidden = true;
  list.scrollTop = top;
}
function openWorkshop(src) {
  initAudio();
  sfx.click();
  shownCar = save.car;
  tryKind = null;
  openPanel($("cust"), typeof src === "string" ? src : "shop");
  $("cu-list").scrollTop = 0;
  renderWorkshop();
}
export function initWorkshopScreen() {
  $("cu-buy").addEventListener("click", () => {
    if (!tryKind) return;
    const cat = { paint: PAINT, sticker: STICKER, helmet: HELMET }[tryKind],
      cost = cat[tryId].cost;
    if (save.coins < cost) return;
    save.coins -= cost;
    storeSave();
    if (!owns(tryKind, tryId)) workshopData.looks.own[tryKind].push(tryId);
    if (tryKind === "helmet") workshopData.looks.helmet = tryId;
    else workshopData.looks.look[shownCar] = { ...lookOf(shownCar), [tryKind]: tryId };
    tryKind = null;
    storeLooks();
    initAudio();
    sfx.buy();
    renderWorkshop();
  });
  $("wsbtn").addEventListener("click", () => openWorkshop("title"));
}
// in the shop: a row that opens the workshop, at the top of the garage
export function workshopShopRow(list) {
  const it = makeEl("div", "item pic");
  it.append(lookPreview(save.car, lookOf(save.car), workshopData.looks.helmet, 70, 46, false));
  const tx = makeEl("div", "tx");
  tx.append(makeEl("b", "", tr("cu_ws")), makeEl("p", "", tr("cu_wsDesc")));
  const b = makeEl("button", "buy", tr("cu_wsBtn"));
  b.addEventListener("click", openWorkshop);
  tx.append(b);
  it.append(tx);
  const gh = [...list.querySelectorAll("h3")].find((x) => x.textContent === tr("carH"));
  if (gh) gh.after(it);
  else list.append(it);
}
