// Compares two golden files: node cmp.mjs a.json b.json
import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, "utf8")));
let bad = 0,
  ok = 0,
  errs = 0;
if (JSON.stringify(a.veteran) !== JSON.stringify(b.veteran)) console.log("veteran preset differs");
for (const name of Object.keys(a.scenarios)) {
  const x = a.scenarios[name],
    y = b.scenarios[name];
  if (!y) {
    console.log(name, "missing in b");
    bad++;
    continue;
  }
  let why = "";
  if (x.crash || y.crash) why = "crash: " + (x.crash || "") + " / " + (y.crash || "");
  const n = Math.min(x.steps.length, y.steps.length);
  for (let i = 0; i < n && !why; i++) {
    const s = x.steps[i],
      t = y.steps[i];
    const d = ["c", "d", "a", "v"].filter((k) => s[k] !== t[k]);
    if (d.length || s.l !== t.l) why = "step " + i + " (" + s.l + " / " + t.l + ") differs in " + d.join(",");
  }
  if (!why && x.steps.length !== y.steps.length) why = "step count";
  if (!why)
    for (const k of ["storage", "vib", "audio", "audioN", "errors"])
      if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) why += " final " + k;
  if (x.errors && x.errors.length) errs++;
  if (why) {
    bad++;
    console.log("DIFF", name, why);
  } else ok++;
}
console.log(ok + " same, " + bad + " different, " + errs + " scenarios with page errors (in a)");
process.exit(bad ? 1 : 0);
