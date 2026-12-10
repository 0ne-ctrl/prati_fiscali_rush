// The shop: upgrades, umbrellas and the garage of vehicles.
import { engine } from "../audio/engine-setup.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl, hide, focusOn } from "../core/dom.js";
import { save, storeSave } from "../data/save.js";
import { UMB_COST, UMB_MAX, UPGRADES } from "../game/economy.js";
import { tr } from "../i18n/index.js";
import { showPrepButton } from "./prep-sheet.js";
import { showWallet } from "./screens.js";
import { CARS } from "../vehicles/vehicles.js";
import { lookPreview } from "../workshop/look.js";
import { workshopShopRow } from "../workshop/workshop-screen.js";

// the shop: upgrades, umbrellas and the garage
// ECONOMY: the numbers and how they were balanced are in game/economy.js (coins on the road + 1 per 50 m, times
// piggy bank, vehicle and difficulty). Saves keep what was already bought, at whatever price it had.
// a vehicle as it comes from the factory (stock paint, no stickers), without the strip of road under it
const carPreview = (id) => lookPreview(id, undefined, undefined, 70, 46, false);
function shopRow(name, desc, extra, btnText, can, onBuy, pic) {
  const it = makeEl("div", "item" + (pic ? " pic" : ""));
  if (pic) it.append(pic);
  const tx = makeEl("div", "tx");
  tx.append(makeEl("b", "", name), makeEl("p", "", desc));
  if (extra) tx.append(makeEl("p", "lv", extra));
  const b = makeEl("button", "buy", btnText);
  b.disabled = !can;
  b.addEventListener("click", onBuy);
  tx.append(b);
  it.append(tx);
  return it;
}
/** Drives vehicle `id` (owned): the one place the choice is saved, from the shop's garage and the "Before you start" sheet. */
export function chooseCar(id) {
  save.car = id;
  storeSave();
  initAudio();
  engine.rev(id);
}
// Pays `cost` coins for something and takes it home with take(), with the till's ring; nothing happens when it is
// not for sale any more (cost false: already at the top level) or the wallet is short.
function buy(cost, take) {
  if (cost === false || save.coins < cost) return;
  save.coins -= cost;
  take();
  storeSave();
  initAudio();
  sfx.buy();
  renderShop();
}
// what a Buy button says: "Buy · 200"
const priceTag = (cost) => tr("buy") + " \u00B7 " + cost;

export function renderShop() {
  const list = $("s-list"),
    top = list.scrollTop;
  list.textContent = "";
  showWallet();
  list.append(makeEl("h3", "", tr("upH")));
  for (const u of UPGRADES) {
    const lv = save.up[u.id],
      max = lv >= u.cost.length,
      cost = u.cost[lv];
    const pips = "\u25A0".repeat(lv) + "\u25A1".repeat(u.cost.length - lv);
    list.append(
      shopRow(
        tr("n_" + u.id),
        tr("d_" + u.id),
        tr("level") + " " + pips,
        max ? tr("maxed") : priceTag(cost),
        !max && save.coins >= cost,
        () => buy(save.up[u.id] < u.cost.length && u.cost[save.up[u.id]], () => save.up[u.id]++),
      ),
    );
  }
  list.append(
    shopRow(
      tr("n_umb"),
      tr("d_umb"),
      tr("have") + save.umb + "/" + UMB_MAX,
      save.umb >= UMB_MAX ? tr("maxed") : priceTag(UMB_COST),
      save.umb < UMB_MAX && save.coins >= UMB_COST,
      () => buy(save.umb < UMB_MAX && UMB_COST, () => save.umb++),
    ),
  );
  const garage = makeEl("h3", "", tr("carH"));
  garage.id = "s-garage";
  list.append(garage);
  for (const id of Object.keys(CARS)) {
    const c = CARS[id],
      owned = save.cars.includes(id),
      using = save.car === id;
    const text = using ? tr("using") : owned ? tr("pick") : priceTag(c.cost);
    list.append(
      shopRow(
        tr("n_" + id),
        tr("d_" + id),
        "",
        text,
        !using && (owned || save.coins >= c.cost),
        () => {
          if (!save.cars.includes(id)) {
            if (save.coins < c.cost) return;
            save.coins -= c.cost;
            save.cars.push(id);
          }
          chooseCar(id);
          renderShop();
        },
        carPreview(id),
      ),
    );
  }
  workshopShopRow(list);
  list.scrollTop = top;
}
let shopFrom = "title";
/** Opens the shop from "title", "over" or "prep" (the "Before you start" sheet: Back returns to it); "garage" opens it scrolled to the vehicles. */
export function openShop(from, section) {
  shopFrom = from;
  hide("title", "over");
  $("shop").hidden = false;
  const list = $("s-list");
  list.scrollTop = 0;
  renderShop();
  if (section === "garage") {
    const h = $("s-garage");
    list.scrollTop = h.getBoundingClientRect().top - list.getBoundingClientRect().top;
  }
  focusOn("s-back");
}
export function closeShop() {
  $("shop").hidden = true;
  $(shopFrom).hidden = false;
  $("o-wallet").textContent = save.coins; // (the game-over panel's total, whichever screen is behind: it may be reached through the sheet)
  showWallet();
  showPrepButton(); // (it names the vehicle)
}
