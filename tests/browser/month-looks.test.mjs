// The looks of the month: lines between the weeks, bars for the events, and Ramadan as one band.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { C, LINES } from "./calendar-looks.mjs";
import { close, open } from "./page.mjs";
after(close);
const run = (name, check) =>
  test(name, async () => {
    const page = await open();
    await check(page);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

// In each day the number, the bar and the end of the day must follow each other
const placesOf = (page, config, { width, height, day = "2026-12-23" }) =>
  page.evaluate(
    async ({ config, width, height, day }) => {
      moment(day, 792);
      const card = cal(config, { width, height });
      await wait(20);
      const month = q(card, ".mg");
      const wrong = [...month.querySelectorAll(".dc")].filter((place) => {
        const [own, number, bar] = [place, q0(place, "span"), q0(place, ".event-bar")].map((element) =>
          element.getBoundingClientRect(),
        );
        const isInside = number.top >= own.top - 0.5 && bar.bottom <= own.bottom + 0.5;
        return !isInside || bar.top < number.bottom - 0.5 || bar.width > own.width;
      });
      return {
        wrong: wrong.map((place) => place.innerText),
        pieces: month.querySelectorAll(".event-bar b").length,
      };
    },
    { config, width, height, day },
  );

run("the bars stay under the numbers in cards of any size", async (page) => {
  await page.evaluate(() => {
    globalThis.q0 = (element, selector) => element.querySelector(selector);
  });
  for (const width of [183, 300, 380, 600]) {
    for (const height of [undefined, 260, 330, 420]) {
      for (const day of ["2026-12-23", "2027-05-18", "2027-08-10"]) {
        const { wrong } = await placesOf(page, { ...C, ...LINES }, { width, height, day });
        assert.deepEqual(wrong, [], `${width} x ${height}, ${day}`);
      }
    }
  }
  const { pieces } = await placesOf(page, { ...C, ...LINES }, { width: 380 });
  assert.ok(pieces > 3, `${pieces} pieces`);
});

const bandOf = (page, config, day) =>
  page.evaluate(
    async ({ config, day }) => {
      moment(day, 792);
      const card = cal(config, { width: 380 });
      await wait(20);
      const all = (selector) => [...card.shadowRoot.querySelectorAll(selector)];
      const rect = (element) => element.getBoundingClientRect();
      const fasts = all(".dc.fast:not(.today)");
      const isCovered = (place) =>
        all(".fast-band").some(
          (band) =>
            rect(band).left <= rect(place).left + 1 &&
            rect(band).right >= rect(place).right - 1 &&
            Math.abs(rect(band).top - rect(place).top) < 3 &&
            Math.abs(rect(band).bottom - rect(place).bottom) < 3,
        );
      return {
        bands: all(".fast-band").length,
        fasts: fasts.length,
        covered: fasts.filter(isCovered).length,
        colored: fasts.filter((place) => getComputedStyle(place).backgroundColor !== "rgba(0, 0, 0, 0)")
          .length,
      };
    },
    { config, day },
  );

run("one band lies behind every day of Ramadan", async (page) => {
  for (const look of [LINES, { ramadan_style: "band" }, { ramadan_style: "band", event_style: "bars" }]) {
    const { bands, fasts, covered, colored } = await bandOf(page, { ...C, ...look }, "2027-02-23");
    assert.ok(bands >= 3 && fasts > 15, `${bands} bands, ${fasts} fasts`);
    assert.equal(covered, fasts);
    assert.equal(colored, 0);
  }
  const usual = await bandOf(page, C, "2027-02-23");
  assert.equal(usual.bands, 0);
  assert.equal(usual.colored, usual.fasts);
});

run("lines between the weeks, with dots as well", async (page) => {
  const lines = await page.evaluate(async (config) => {
    moment("2026-12-23", 792);
    const card = cal({ ...config, week_lines: true }, { width: 380 });
    await wait(20);
    const places = [...card.shadowRoot.querySelectorAll(".dc")];
    return {
      lines: places.filter((place) => getComputedStyle(place).borderTopWidth === "1px").length,
      days: places.length,
      bars: card.shadowRoot.querySelectorAll(".event-bar").length,
      dots: card.shadowRoot.querySelectorAll(".dc u").length,
    };
  }, C);
  assert.equal(lines.lines, lines.days);
  assert.equal(lines.bars, 0);
  assert.ok(lines.dots > 0);
});

run("the names of the days have three letters where they fit", async (page) => {
  const namesAt = (width, look) =>
    page.evaluate(
      async ({ config, width }) => {
        moment("2026-12-23", 792);
        const card = cal(config, { width });
        await wait(20);
        return [...card.shadowRoot.querySelectorAll(".dw")].map((name) => name.textContent).join(" ");
      },
      { config: { ...C, week_start: "monday", ...look }, width },
    );
  for (const look of [{}, LINES]) {
    const short = { ...look, weekday_names: "short" };
    assert.equal(await namesAt(380, short), "Mon Tue Wed Thu Fri Sat Sun");
    assert.equal(await namesAt(183, short), "M T W T F S S");
    assert.equal(await namesAt(380, look), "M T W T F S S");
  }
});

run(
  "the name of today is blue, and a grey weekend is thinner and lighter than the other days",
  async (page) => {
    const stylesOf = (look) =>
      page.evaluate(
        async (config) => {
          moment("2026-12-23", 792);
          const card = cal(config, { width: 380 });
          await wait(20);
          const styleOf = (element) => {
            const { color, fontWeight } = getComputedStyle(element);
            return `${color} ${fontWeight}`;
          };
          const names = [...card.shadowRoot.querySelectorAll(".dw")];
          return {
            names: names.map(styleOf),
            today: names.findIndex((name) => name.matches(".is-today")),
            weekday: styleOf(q(card, '[data-v="2026-12-16"]')),
            weekend: styleOf(q(card, '[data-v="2026-12-19"]')),
          };
        },
        { ...C, week_start: "monday", ...look },
      );
    const { names, today, weekday, weekend } = await stylesOf({ names_style: "today", soft_weekend: true });
    assert.equal(today, 2);
    assert.equal(new Set(names).size, 3, "weekdays, today and the weekend");
    assert.match(weekend, / 400$/);
    assert.notEqual(weekend, weekday);
    const usual = await stylesOf({});
    assert.equal(new Set(usual.names).size, 1);
    assert.equal(usual.weekend, usual.weekday);
  },
);
