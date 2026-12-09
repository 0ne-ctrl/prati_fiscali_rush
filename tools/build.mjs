// Builds the game into one self-contained page.
//   node tools/build.mjs          bundle src/main.js and write index.html
//   node tools/build.mjs --check  fail if the committed index.html is not what the sources build to
// The bundle (game + the pixelfx files it imports) is inlined into src/shell.html where it says /*__GAME__*/,
// so GitHub Pages serves a single file and nothing else has to load before the game starts.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const MARKER = "/*__GAME__*/";

const bundle = await build({
  entryPoints: [root + "src/main.js"],
  bundle: true,
  format: "iife",
  minify: true,
  write: false,
  logLevel: "warning",
});
const shell = await readFile(root + "src/shell.html", "utf8");
if (!shell.includes(MARKER)) throw new Error("src/shell.html has no " + MARKER + " marker");
// (a function as the replacement, so "$" sequences in the bundle are not read as replacement patterns)
const BUILD_TAG = '<meta name="pfr-build" content="dev">';
if (!shell.includes(BUILD_TAG)) throw new Error("src/shell.html has no " + BUILD_TAG);
const unstamped = shell.replace(MARKER, () => bundle.outputFiles[0].text);
// the build id (device/device.js compares it with the newest page to notice an update): a hash of the page itself,
// so the same sources always build to the same page and `--check` stays stable
const buildId = createHash("sha1").update(unstamped).digest("hex").slice(0, 10);
const page = unstamped.replace(BUILD_TAG, () => BUILD_TAG.replace("dev", buildId));

if (process.argv.includes("--check")) {
  const current = await readFile(root + "index.html", "utf8").catch(() => "");
  if (current !== page) {
    console.error("index.html is out of date: run `npm run build` and commit the result.");
    process.exit(1);
  }
  console.log("index.html is up to date.");
} else {
  await writeFile(root + "index.html", page);
  console.log("index.html written (" + Math.round(page.length / 1024) + " kB).");
}
