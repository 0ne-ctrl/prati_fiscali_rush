// Lint rules: the recommended set (unused or undefined names, duplicate imports...). Formatting is Prettier's job.
import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["index.html", "third_party/**", "node_modules/**"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: globals.browser },
    rules: { "no-duplicate-imports": "error", "no-empty": ["error", { allowEmptyCatch: true }] },
  },
  { files: ["sw.js"], languageOptions: { globals: globals.serviceworker } },
  { files: ["tools/**", "tests/**", "eslint.config.js"], languageOptions: { globals: globals.node } },
  // (the golden-master harness runs half in Node and half inside the page)
  {
    files: ["tools/golden/**"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { "no-empty": ["error", { allowEmptyCatch: true }] },
  },
];
