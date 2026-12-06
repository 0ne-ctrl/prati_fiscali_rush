// The workshop feature: paint, stickers and helmets for the vehicles, local records, and the
// picture shared after a run.
import { initPanels } from "./panels.js";
import { initRecordsScreen } from "./records.js";
import { initShareScreen } from "./share.js";
import { initWorkshopScreen } from "./workshop-screen.js";

export function initWorkshop() {
  initPanels();
  initWorkshopScreen();
  initRecordsScreen();
  initShareScreen();
}
