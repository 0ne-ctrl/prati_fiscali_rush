// Prati Fiscali Rush: a pixel-art driving game on the streets of Rome, for phones held upright.
// This is the entry point: it wires the modules together, in an order that matters (see boot), and starts the
// frame loop. Everything is drawn into a pixelfx frame; pixelfx is MIT licensed (see third_party/pixelfx).
import { initDevice } from "./device/device.js";
import { initSession } from "./device/session.js";
import { initEngine } from "./audio/engine-setup.js";
import { initAudioUnlock } from "./audio/synth.js";
import { initMenuMusic } from "./audio/menu-music.js";
import { resize } from "./core/screen.js";
import { initDebugMenu, initDebugState } from "./debug/debug-menu.js";
import { spawnBird } from "./entities/birds.js";
import { initInput } from "./game/input.js";
import { frame } from "./game/loop.js";
import { initFeatureLinks, initProgress } from "./game/progress-setup.js";
import { initAlbum } from "./ui/album.js";
import { zone } from "./game/state.js";
import { initGuideCard } from "./ui/guide-card.js";
import { initHornButton } from "./ui/horn-button.js";
import { initPrepSheet } from "./ui/prep-sheet.js";
import { applyLang, initButtons } from "./ui/screens.js";
import { initWorkshop } from "./workshop/index.js";
import { initDialogue } from "./story/dialogue.js";
import { initStoryScreens } from "./story/screen.js";
import { startZone, zoneIndexAt, zoneStart } from "./world/zones.js";

function boot() {
  initAudioUnlock();
  initMenuMusic();
  initEngine();
  initDebugState();
  initDebugMenu();
  initInput();
  initButtons();
  initGuideCard();
  initHornButton();
  initDevice();
  initSession();
  initProgress();
  initFeatureLinks();
  initWorkshop();
  initPrepSheet();
  initAlbum();
  initDialogue();
  initStoryScreens();
  applyLang();
  addEventListener("resize", resize);
  resize();
  zone.offset = zoneStart(startZone());
  zone.current = zone.previous = zoneIndexAt(0);
  for (let i = 0; i < 3; i++) spawnBird(false);
  requestAnimationFrame(frame);
}
boot();
