// Makes one file of all cards for HACS, and the scripts of the demo page and the browser tests.
import { build } from "esbuild";

const common = {
  bundle: true,
  format: "iife",
  target: "es2022",
  charset: "utf8",
  loader: { ".css": "text" },
  legalComments: "none",
};

await Promise.all([
  build({
    ...common,
    entryPoints: ["src/index.js"],
    outfile: "dist/dayhouse-cards.js",
    logLevel: "info",
  }),
  build({
    ...common,
    entryPoints: { demo: "demo/demo.js", "test-tools": "tests/browser/tools.js" },
    outdir: "demo/build",
  }),
]);
