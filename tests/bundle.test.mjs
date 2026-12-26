import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));

test("the built file loads and has the version of the package", () => {
  const window = {};
  const reg = new Map();
  const customElements = { get: (k) => reg.get(k), define: (k, v) => reg.set(k, v) };
  vm.runInNewContext(readFileSync("dist/dayhouse-cards.js", "utf8"), {
    window,
    customElements,
    HTMLElement: class {},
    console,
  });
  assert.equal(window.dayhouseCardsVersion, pkg.version);
});
