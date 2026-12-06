import { HELMET, PAINT, STICKER } from "./catalogue.js";

export const workshopData = {
  looks: loadLooks(),
  records: loadRecords(),
  lastRun: null,
};

// ---------- saves
export function freshLooks() {
  return { own: { paint: ["def"], sticker: ["none"], helmet: ["def"] }, look: {}, helmet: "def" };
}
function loadLooks() {
  let cs = freshLooks();
  try {
    const s = JSON.parse(localStorage.getItem("piccioni-custom") || "null");
    if (s) {
      cs = Object.assign(freshLooks(), s);
      cs.own = Object.assign(freshLooks().own, s.own);
    }
  } catch (e) {}
  return cs;
}
export function freshRecords() {
  return { top: [], car: {}, zone: {}, diff: {} };
}
function loadRecords() {
  let rc = freshRecords();
  try {
    const s = JSON.parse(localStorage.getItem("piccioni-records") || "null");
    if (s) rc = Object.assign(freshRecords(), s);
  } catch (e) {}
  return rc;
}
export const storeLooks = () => {
  try {
    localStorage.setItem("piccioni-custom", JSON.stringify(workshopData.looks));
  } catch (e) {}
};
export const storeRecords = () => {
  try {
    localStorage.setItem("piccioni-records", JSON.stringify(workshopData.records));
  } catch (e) {}
};
export const owns = (kind, id) => workshopData.looks.own[kind].includes(id);
export const lookOf = (id) => ({ paint: "def", sticker: "none", ...(workshopData.looks.look[id] || {}) });
export function unlockWorkshop() {
  workshopData.looks.own = { paint: Object.keys(PAINT), sticker: Object.keys(STICKER), helmet: Object.keys(HELMET) };
  storeLooks();
}
export function wipeWorkshop() {
  workshopData.looks = freshLooks();
  workshopData.records = freshRecords();
  workshopData.lastRun = null;
  try {
    localStorage.removeItem("piccioni-custom");
    localStorage.removeItem("piccioni-records");
  } catch (e) {}
}
