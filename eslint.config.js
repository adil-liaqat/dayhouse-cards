import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/", "demo/build/", "_site/", "node_modules/"] },
  js.configs.recommended,
  {
    rules: {
      // Rules that keep the code easy to read
      curly: ["error", "all"],
      "one-var": ["error", "never"],
      "no-nested-ternary": "error",
      "prefer-const": "error",
      "prefer-template": "error",
      "object-shorthand": "error",
      eqeqeq: "error",
      "max-depth": ["error", 4],
      "max-params": ["error", 6],
      complexity: ["error", 16],
      "no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
  { files: ["src/**/*.js"], languageOptions: { globals: globals.browser } },
  { files: ["scripts/**", "tests/**", "*.js"], languageOptions: { globals: globals.node } },
  {
    // The demo pages, the browser tests and the pictures run small pieces of code inside a page
    files: ["demo/**/*.js", "tests/browser/**", "scripts/pictures.mjs"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { "no-undef": "off", "no-unused-vars": "off" },
  },
  // Tests go through many cases in nested loops
  { files: ["tests/**"], rules: { complexity: "off", "max-depth": "off" } },
];
