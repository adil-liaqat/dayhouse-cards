// The demo page: each card is shown alone, with its own settings.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, openDemo } from "./page.mjs";

after(close);

test("each tab shows one card and only its settings", async () => {
  const page = await openDemo();
  const shown = await page.evaluate(async () => {
    const isVisible = (element) => element.getClientRects().length > 0;
    const names = (id) =>
      [...document.getElementById(id).children].filter(isVisible).map(({ localName }) => localName);
    const tabs = document.getElementById("cards");
    const out = {};
    // there and back, because a settings screen is made when its card is shown for the first time
    for (const index of [0, 1, 2, 3, 2, 1, 0]) {
      const name = tabs.children[index].textContent;
      tabs.children[index].click();
      await new Promise((resolve) => setTimeout(resolve, 50));
      out[name] = [...(out[name] || []), names("stage"), names("edit")];
    }
    return out;
  });
  for (const [name, card] of Object.entries({
    "Prayer times": "prayer",
    Calendar: "calendar",
    "Energy house": "house",
    "Energy graph": "graph",
  })) {
    const visits = card === "graph" ? 1 : 2;
    const visit = [[`dayhouse-${card}-card`], [`dayhouse-${card}-card-editor`]];
    assert.deepEqual(shown[name], Array(visits).fill(visit).flat(), name);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
});
