import { initDevice } from "./device/device.js";
import { initEngine } from "./audio/engine-setup.js";
import { initAudioUnlock } from "./audio/synth.js";
import { resize } from "./core/screen.js";
import { initDebugMenu, initDebugState } from "./debug/debug-menu.js";
import { spawnBird } from "./entities/birds.js";
import { initInput } from "./game/input.js";
import { frame } from "./game/loop.js";
import { initFeatureLinks, initProgress } from "./game/progress-setup.js";
import { zone } from "./game/state.js";
import { applyLang, initButtons } from "./ui/screens.js";
import { initWorkshop } from "./workshop/index.js";
import { startZone, zoneIndexAt, zoneStart } from "./world/zones.js";

function boot() {
  initAudioUnlock();
  initEngine();
  initDebugState();
  initDebugMenu();
  initInput();
  initButtons();
  initDevice();
  initProgress();
  initFeatureLinks();
  initWorkshop();
  applyLang();
  addEventListener("resize", resize);
  resize();
  zone.offset = zoneStart(startZone());
  zone.current = zone.previous = zoneIndexAt(0);
  for (let i = 0; i < 3; i++) spawnBird(false);
  requestAnimationFrame(frame);
}
boot();
