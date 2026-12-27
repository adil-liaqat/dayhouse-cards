// The marks on the days of the calendar: the band of the weekend, and the day under the mouse.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { C, LOOKS } from "./calendar-looks.mjs";
import { close, open } from "./page.mjs";
after(close);
const run = (name, check) =>
  test(name, async () => {
    const page = await open();
    await check(page);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

// Where the bands and the letters of the days are, with the days that have a softer colour
const weekendOf = (page, config, width = 380) =>
  page.evaluate(
    async ({ config, width }) => {
      moment("2026-12-23", 792);
      const card = cal(config, { width });
      await wait(20);
      const edges = (element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return [left, right, top, bottom].map(Math.round);
      };
      const all = (selector) => [...card.shadowRoot.querySelectorAll(selector)];
      return {
        bands: all(".weekend-band").map(edges),
        letters: all(".dw").map(edges),
        firstDay: edges(all(".dc")[0]),
        lastDay: edges(all(".dc").at(-1)),
        soft: all(".dc.we").length,
      };
    },
    { config, width },
  );

run("the band lies behind the weekend but not its names, in cards of any width", async (page) => {
  for (const width of [183, 300, 600]) {
    const { bands, letters, firstDay, lastDay, soft } = await weekendOf(
      page,
      { ...C, week_start: "monday" },
      width,
    );
    assert.equal(bands.length, 1, `${width}px`);
    assert.deepEqual(bands[0], [letters[5][0], letters[6][1], firstDay[2], lastDay[3]], `${width}px`);
    assert.equal(soft, 0);
  }
});

run("two bands when the week begins with Sunday, and none when switched off", async (page) => {
  const sunday = await weekendOf(page, { ...C, week_start: "sunday" });
  assert.deepEqual(
    sunday.bands.map(([left, right]) => [left, right]),
    [0, 6].map((column) => sunday.letters[column].slice(0, 2)),
  );
  const off = await weekendOf(page, { ...C, highlight_weekend: false });
  assert.deepEqual([off.bands.length, off.soft > 0], [0, true]);
});

run("the weekend in the week", async (page) => {
  for (const [name, selector] of [
    ["week as a list", ".plan-row"],
    ["week with hours", ".column"],
  ]) {
    const marked = await page.evaluate(
      async ({ config, selector }) => {
        moment("2026-12-16", 792);
        const card = cal(config);
        await wait(20);
        return [...card.shadowRoot.querySelectorAll(selector)].map(
          (day) => getComputedStyle(day).backgroundColor !== "rgba(0, 0, 0, 0)",
        );
      },
      { config: { ...C, ...LOOKS[name], holidays: "", week_start: "monday" }, selector },
    );
    assert.deepEqual(marked, [false, false, false, false, false, true, true], name);
  }
});

const lookAt = (page, selector) =>
  page.evaluate((selector) => {
    const day = [...document.querySelectorAll("dayhouse-calendar-card")]
      .at(-1)
      .shadowRoot.querySelector(selector);
    const { left, top, width, height } = day.getBoundingClientRect();
    const { backgroundImage, backgroundColor, boxShadow } = getComputedStyle(day);
    return { x: left + width / 2, y: top + height / 2, backgroundImage, backgroundColor, boxShadow };
  }, selector);

run("the mouse marks a day and leaves its colour", async (page) => {
  const month = ['[data-v="2026-12-16"]', '[data-v="2026-12-19"]', ".dc.hol", ".dc.today"];
  for (const [config, selectors] of [
    [C, month],
    [{ ...C, ...LOOKS["week as a list"] }, [".plan-row:nth-child(2)"]],
    [{ ...C, ...LOOKS["week with hours"] }, [".head"]],
  ]) {
    await page.evaluate(async (config) => {
      document.querySelectorAll("dayhouse-calendar-card").forEach((card) => card.remove());
      moment("2026-12-23", 792);
      cal(config);
      await wait(20);
    }, config);
    for (const selector of selectors) {
      await page.mouse.move(890, 790);
      const before = await lookAt(page, selector);
      await page.mouse.move(before.x, before.y);
      const under = await lookAt(page, selector);
      assert.equal(before.backgroundImage, "none", selector);
      assert.match(under.backgroundImage, /gradient/, selector);
      assert.notEqual(under.boxShadow, before.boxShadow, selector);
      assert.equal(under.backgroundColor, before.backgroundColor, selector);
    }
  }
});

run("without the window of a day, the mouse marks nothing", async (page) => {
  await page.evaluate(
    async (config) => {
      moment("2026-12-23", 792);
      cal(config);
      await wait(20);
    },
    { ...C, day_details: false },
  );
  const { x, y } = await lookAt(page, ".dc.today");
  await page.mouse.move(x, y);
  assert.equal((await lookAt(page, ".dc.today")).backgroundImage, "none");
});

run("the highlight of the weekend can be grey, in the month and in the week", async (page) => {
  const colorOf = (config, selector) =>
    page.evaluate(
      async ({ config, selector }) => {
        moment("2026-12-16", 792);
        const card = cal(config);
        await wait(20);
        const canvas = document.createElement("canvas").getContext("2d");
        canvas.fillStyle = getComputedStyle(q(card, selector)).backgroundColor;
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data];
      },
      { config: { ...C, holidays: "", ...config }, selector },
    );
  for (const [look, selector] of [
    [{}, ".weekend-band"],
    [LOOKS["week as a list"], ".plan-row.is-weekend"],
    [LOOKS["week with hours"], ".column.is-weekend"],
  ]) {
    const [red, , blue, opacity] = await colorOf({ ...look, weekend_color: "grey" }, selector);
    assert.ok(Math.abs(red - blue) < 25 && opacity > 0, `${selector}: ${red}, ${blue}, ${opacity}`);
    const usual = await colorOf(look, selector);
    assert.ok(usual[2] - usual[0] > 40, `${selector}: ${usual}`);
  }
});
