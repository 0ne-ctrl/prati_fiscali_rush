import { composite, createFrame, hex, painterFor } from "../../third_party/pixelfx/src/core/index.js";
import { custom as makeWorkshop } from "../custom.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { W, fill, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { settings } from "../data/settings.js";
import { renderDebugMenu, showDebugButton } from "../debug/debug-menu.js";
import { game } from "./state.js";
import { tr } from "../i18n/index.js";
import { STRINGS } from "../i18n/strings.js";
import { showWallet } from "../ui/screens.js";
import { renderShop } from "../ui/shop.js";
import { CARS } from "../vehicles/vehicles.js";
import { ZONES, startZone } from "../world/zones.js";

// the workshop, records and sharing (custom.js)
export let workshop = null;
export function initCustom() {
  workshop = makeWorkshop({
    W,
    R: fill,
    h: hex,
    el: makeEl,
    $,
    L: tr,
    TX: STRINGS,
    C: COL,
    CARS,
    SAVE: save,
    ZONES,
    store: storeSave,
    createFrame,
    composite,
    painterFor,
    SND: sfx,
    initAudio,
    showWallet,
    renderShop,
    startZone,
    dbgRender: renderDebugMenu,
    dbgShowBtn: showDebugButton,
    get F() {
      return view.frame;
    },
    set F(v) {
      view.frame = v;
    },
    get RMAP() {
      return view.paintMap;
    },
    set RMAP(v) {
      view.paintMap = v;
    },
    get lang() {
      return settings.lang;
    },
    get st() {
      return game.screen;
    },
  });
}
