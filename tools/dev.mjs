// A tiny static server for development: serves the game straight from the source modules (no bundling),
// so a browser refresh shows your change and errors point at the real file and line.
//   npm run dev   then open http://localhost:8080/ (add #debug for the debug menu)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT) || 8080;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

createServer(async (req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  try {
    if (url === "/" || url === "/index.html") {
      // the page shell, loading the modules instead of the inlined bundle
      const shell = await readFile(root + "src/shell.html", "utf8");
      const page = shell.replace(
        /<script>\s*\/\*__GAME__\*\/\s*<\/script>/,
        '<script type="module" src="src/main.js"></script>',
      );
      res.writeHead(200, { "content-type": TYPES[".html"], "cache-control": "no-store" });
      res.end(page);
      return;
    }
    const file = normalize(join(root, url));
    if (!file.startsWith(root)) throw new Error("outside the project");
    const body = await readFile(file);
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(port, () => console.log("Prati Fiscali Rush (source modules) on http://localhost:" + port + "/"));
