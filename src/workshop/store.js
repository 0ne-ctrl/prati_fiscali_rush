// What the workshop remembers: the looks bought and chosen (KEYS.workshop) and the records (KEYS.records).
import { KEYS, forget, readJson, writeJson } from "../core/storage.js";
import { HELMET, PAINT, STICKER } from "./catalogue.js";

/**
 * Looks: what has been bought and what each vehicle wears.
 *  own     ids owned, per kind ("def" paint, "none" sticker and "def" helmet are free)
 *  look    per vehicle id: { paint, sticker }
 *  helmet  the helmet worn on every two-wheeler
 */
export function freshLooks() {
  return { own: { paint: ["def"], sticker: ["none"], helmet: ["def"] }, look: {}, helmet: "def" };
}

/** Records: the ten best runs, and the best run per vehicle, starting zone and difficulty. */
export function freshRecords() {
  return { top: [], car: {}, zone: {}, diff: {} };
}

/** Stored looks with anything missing filled in (saves from before a kind of item existed lack its list). */
export function normaliseLooks(stored) {
  if (!stored) return freshLooks();
  const looks = Object.assign(freshLooks(), stored);
  looks.own = Object.assign(freshLooks().own, stored.own);
  return looks;
}

export function normaliseRecords(stored) {
  const records = freshRecords();
  if (!stored || typeof stored !== "object") return records;
  // a part that is not what it should be (a damaged save) starts empty instead of breaking the end of a run
  if (Array.isArray(stored.top)) records.top = stored.top.filter((r) => r && typeof r === "object");
  for (const k of ["car", "zone", "diff"])
    if (stored[k] && typeof stored[k] === "object" && !Array.isArray(stored[k])) records[k] = stored[k];
  return records;
}

export const workshopData = {
  looks: normaliseLooks(readJson(KEYS.workshop)),
  records: normaliseRecords(readJson(KEYS.records)),
  lastRun: null, // the run that just ended (records.js), kept for the record line and the share picture
};

export const storeLooks = () => writeJson(KEYS.workshop, workshopData.looks);
export const storeRecords = () => writeJson(KEYS.records, workshopData.records);

/** Whether the player owns this paint, sticker or helmet. */
export const owns = (kind, id) => workshopData.looks.own[kind].includes(id);

/** The paint and sticker a vehicle wears (the vehicle's own colours and no sticker unless chosen otherwise). */
export const lookOf = (vehicleId) => ({ paint: "def", sticker: "none", ...(workshopData.looks.look[vehicleId] || {}) });

/** Debug: own everything in the catalogue. */
export function unlockWorkshop() {
  workshopData.looks.own = { paint: Object.keys(PAINT), sticker: Object.keys(STICKER), helmet: Object.keys(HELMET) };
  storeLooks();
}

/** Debug: forget looks and records. */
export function wipeWorkshop() {
  workshopData.looks = freshLooks();
  workshopData.records = freshRecords();
  workshopData.lastRun = null;
  forget(KEYS.workshop, KEYS.records);
}
