// The three full-screen panels of the workshop feature (workshop, records, share): opening one
// hides the screen it came from, and Back returns there.
import { sfx } from "../audio/sfx.js";
import { $ } from "../core/dom.js";
import { save } from "../data/save.js";
import { showWallet } from "../ui/screens.js";
import { renderShop } from "../ui/shop.js";

// the workshop, records and share screens (their markup is in shell.html)
let panelFrom = "title";
const OVS = ["title", "over", "shop", "cust", "recs", "share"];
export function openPanel(d, src) {
  panelFrom = src;
  for (const id of OVS) $(id).hidden = true;
  d.hidden = false;
  for (const w of d.querySelectorAll(".cu-wallet")) w.textContent = save.coins;
}
function closePanel(d) {
  d.hidden = true;
  $(panelFrom).hidden = false;
  if (panelFrom === "shop") renderShop();
  if (panelFrom === "over") $("o-wallet").textContent = save.coins;
  showWallet();
}
export function initPanels() {
  for (const d of [$("cust"), $("recs"), $("share")]) {
    d.addEventListener("pointerdown", (e) => e.stopPropagation());
    d.querySelector(".big").addEventListener("click", () => {
      sfx.click();
      closePanel(d);
    });
  }
}
