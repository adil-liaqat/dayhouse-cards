// The energy graph in a browser: one size, zoom, reading values, other days, bars, settings.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { close, open } from "./page.mjs";

after(close);
const GRAPH = {
  solar_power: ["sensor.solar_power_1", "sensor.solar_power_2"],
  battery_level: "sensor.battery_level",
  battery_power: "sensor.battery_power",
  battery_voltage: "sensor.battery_voltage",
  grid_power: "sensor.grid_power",
  grid_voltage: "sensor.grid_voltage",
  grid_connected: "binary_sensor.grid_connected",
  home_power: "sensor.home_power",
  appliances: ["sensor.water_pump_power", "sensor.air_conditioner_power"],
  peak: true,
  peak_start: "17:30",
  peak_end: "21:30",
};
const EVERYTHING = {
  ...GRAPH,
  sun_path: true,
  lines: ["solar", "home", "battery", "grid", "level", "voltage", "grid_voltage", "sensor.water_pump_power"],
};
const run = (name, check) =>
  test(name, async () => {
    const page = await open();
    await page.evaluate(() => {
      window.press = (card, selector) =>
        q(card, selector).dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      moment("2026-12-23", 910);
    });
    await check(page);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

for (const [name, config] of Object.entries({ usual: GRAPH, "every line": EVERYTHING })) {
  run(`one size, and every text in its place: ${name}`, async (page) => {
    const problems = await page.evaluate(async (config) => {
      const found = [];
      const look = (card, place, heights) => {
        const frame = q(card, "ha-card");
        const box = frame.getBoundingClientRect();
        heights.add(box.height.toFixed(1));
        if (/undefined|NaN|\[object|Infinity/.test(frame.innerHTML)) {
          found.push(`${place}: a wrong value`);
        }
        for (const text of card.shadowRoot.querySelectorAll(
          ".plot text, .legend span, .nav button, .ranges button",
        )) {
          const { left, right, bottom, width } = text.getBoundingClientRect();
          if (width && (left < box.left || right > box.right || bottom > box.bottom)) {
            found.push(`${place}: "${text.textContent}" outside`);
          }
          if (text.matches("button") && text.scrollWidth > text.clientWidth + 1) {
            found.push(`${place}: "${text.textContent}" cut`);
          }
        }
      };
      for (const width of [260, 300, 340, 360, 420, 520, 800]) {
        const heights = new Set();
        for (const minute of [1, 380, 910, 1185, 1439]) {
          moment("2026-12-23", minute);
          const card = graph(config, { width });
          look(card, `${width}px ${minute} loading`, heights);
          await wait(5);
          look(card, `${width}px ${minute}`, heights);
          press(card, '[data-act="range"][data-v="hours"]');
          look(card, `${width}px ${minute} 3 hours`, heights);
          press(card, '[data-act="move"]');
          await wait(5);
          look(card, `${width}px ${minute} yesterday`, heights);
          press(card, '[data-act="level"][data-v="year"]');
          look(card, `${width}px ${minute} months loading`, heights);
          await wait(5);
          look(card, `${width}px ${minute} months`, heights);
          press(card, '.column[data-v="11"]');
          await wait(5);
          look(card, `${width}px ${minute} days`, heights);
          card.parentElement.remove();
        }
        if (heights.size > 1) {
          found.push(`${width}px has heights ${[...heights]}`);
        }
      }
      return found;
    }, config);
    assert.deepEqual([...new Set(problems)].slice(0, 10), [], `${problems.length} problems`);
  });
}

run("fits a box of any height, and the graph keeps its room", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const found = [];
    for (const width of [300, 380, 700]) {
      for (let height = 200; height <= 800; height += 50) {
        const card = graph(config, { width, height });
        await wait(5);
        const frame = q(card, "ha-card");
        const chart = q(card, ".chart").clientHeight;
        if (frame.offsetHeight !== height || frame.scrollHeight > frame.clientHeight + 1 || chart < 80) {
          found.push(
            `${width}x${height} is ${frame.offsetHeight}, content ${frame.scrollHeight}, graph ${chart}`,
          );
        }
        card.parentElement.remove();
      }
    }
    return found;
  }, GRAPH);
  assert.deepEqual(problems, []);
});

run("the slider with the mouse: an end, the window, a new window, the keyboard", async (page) => {
  await page.evaluate(async (config) => {
    window.card = graph(config, { width: 560 });
    await wait();
    window.said = () => txt(card, ".title small");
    window.placeOf = (minute) => {
      const { left, top, width, height } = q(card, ".slider").getBoundingClientRect();
      return [left + (minute / 1440) * width, top + height / 2];
    };
  }, GRAPH);
  const drag = async (from, to) => {
    const [start, end] = await page.evaluate(([a, b]) => [placeOf(a), placeOf(b)], [from, to]);
    await page.mouse.move(...start);
    await page.mouse.down();
    await page.mouse.move((start[0] + end[0]) / 2, end[1], { steps: 3 });
    await page.mouse.move(...end, { steps: 3 });
    await page.mouse.up();
    return page.evaluate(() => said());
  };
  assert.match(await drag(1440, 720), /^12:00 AM – 1[12]:\d\d [AP]M$/);
  assert.match(await drag(360, 480), /^(1:5|2:0)\d AM – (1:5|2:0)\d PM$/);
  assert.match(await drag(1000, 1300), /^4:[34]\d PM – 9:[34]\d PM$/);
  const keys = await page.evaluate(async () => {
    press(card, '[data-act="range"][data-v="morning"]');
    const edge = q(card, '[data-edge="to"]');
    edge.focus();
    edge.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const { activeElement } = card.shadowRoot;
    const result = [said(), activeElement === edge, edge.getAttribute("aria-valuetext")];
    press(card, '[data-act="range"][data-v="day"]');
    return [...result, said()];
  });
  assert.deepEqual(keys, ["6:00 AM – 12:15 PM", true, "12:15 PM", "whole day"]);
});

run("values follow the mouse, and every reading is there when zoomed in", async (page) => {
  await page.evaluate(async (config) => {
    window.card = graph(config, { width: 560 });
    await wait();
  }, GRAPH);
  const readAt = async (share) => {
    const box = await page.evaluate(() => {
      const { left, top, width } = q(card, ".chart").getBoundingClientRect();
      return { left, top, width };
    });
    await page.mouse.move(box.left + 36 + (box.width - 45) * share, box.top + 60);
    return page.evaluate(() => txt(card, ".tip"));
  };
  assert.match(await readAt(0.502), /^12:00 PM – 12:05 PM Solar 3\.\d\d kW Home \d+ W$/);
  assert.match(await readAt(0.42), /^10:0\d AM – 10:\d\d AM No data 9:41 AM – 10:26 AM$/);
  assert.match(await readAt(0.46), /^11:00 AM – 11:05 AM Power cut Solar/);
  await page.evaluate(() => press(card, '[data-act="range"][data-v="hours"]'));
  assert.match(await readAt(0.5), /^1:4\d PM Solar \d\.\d\d kW Home/);
  await page.mouse.move(5, 790);
  assert.equal(await page.evaluate(() => q(card, ".chart").matches(".reading")), false);
});

run(
  "two fingers zoom around the point between them, and one finger leaves the page to scroll",
  async (page) => {
    const result = await page.evaluate(async (config) => {
      const card = graph(config, { width: 560 });
      await wait();
      const chart = () => q(card, ".chart"); // drawn anew when the history arrives
      const { left, top } = chart().getBoundingClientRect();
      const touch = (type, ...places) => {
        const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
        event.touches = places.map((x) => ({ clientX: left + x, clientY: top + 50 }));
        chart().dispatchEvent(event);
        return event.defaultPrevented;
      };
      const pointer = (type, x, y) =>
        chart().dispatchEvent(
          new PointerEvent(type, {
            pointerId: 7,
            pointerType: "touch",
            bubbles: true,
            clientX: left + x,
            clientY: top + y,
          }),
        );
      const taken = [touch("touchstart", 200), touch("touchstart", 200, 300), touch("touchmove", 150, 350)];
      touch("touchend");
      const zoomed = txt(card, ".title small");
      pointer("pointerdown", 200, 20);
      pointer("pointermove", 202, 60);
      await wait(200);
      const whileScrolling = chart().matches(".reading");
      pointer("pointerup", 202, 90);
      pointer("pointerdown", 200, 20);
      pointer("pointermove", 230, 22);
      const reading = chart().matches(".reading");
      pointer("pointerup", 230, 22);
      card.setConfig({ ...config, pinch: false });
      await wait();
      return { taken, zoomed, whileScrolling, reading, isOff: !touch("touchstart", 200, 300) };
    }, GRAPH);
    assert.deepEqual(
      { ...result, zoomed: "" },
      {
        taken: [false, true, true],
        zoomed: "",
        whileScrolling: false,
        reading: true,
        isOff: true,
      },
    );
    assert.match(result.zoomed, /^5:\d\d AM – 5:\d\d PM$/);
  },
);

run("other days, an old day from the statistics, and a chosen date", async (page) => {
  const result = await page.evaluate(async (config) => {
    const card = graph({ ...config, title: "Energy" });
    await wait();
    const title = () => txt(card, ".title b");
    const titles = [title()];
    const back = () => press(card, '[data-act="move"][data-v="-1"]');
    const isLast = [q(card, '[data-act="move"][data-v="1"]').disabled];
    back();
    await wait();
    titles.push(title());
    isLast.push(q(card, '[data-act="move"][data-v="1"]').disabled);
    back();
    await wait();
    titles.push(title());
    const input = q(card, "input[type=date]");
    input.value = "2026-11-02";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await wait();
    titles.push(title());
    const oldLine = Boolean(q(card, '[data-line="solar"]'));
    card.setConfig({ ...config, past_days: false });
    await wait();
    titles.push(title());
    return { titles, isLast, oldLine, arrows: card.shadowRoot.querySelectorAll('[data-act="move"]').length };
  }, GRAPH);
  assert.deepEqual(result, {
    titles: ["Energy", "Yesterday", "Mon, Dec 21", "Mon, Nov 2", "Today"],
    isLast: [true, false],
    oldLine: true,
    arrows: 0,
  });
});

run("months, the days of one, and a day from there", async (page) => {
  const result = await page.evaluate(async (config) => {
    const card = graph(config, { width: 560 });
    await wait();
    const heads = [];
    const note = async () => {
      await wait();
      heads.push(`${txt(card, ".title b")}, ${txt(card, ".title small")}`);
    };
    press(card, '[data-act="level"][data-v="year"]');
    await note();
    const shown = () => [
      ...new Set([...card.shadowRoot.querySelectorAll("[data-bar]")].map((bar) => bar.dataset.bar)),
    ];
    const bars = [shown()];
    press(card, '.chip[data-v="solar"]');
    bars.push(shown());
    press(card, '.column[data-v="10"]');
    await note();
    press(card, '[data-act="move"][data-v="1"]');
    await note();
    const future = card.shadowRoot.querySelectorAll(".column").length;
    press(card, '.column[data-v="4"]');
    await note();
    faults.noMeters = true;
    const plain = graph({ solar_power: config.solar_power }, { width: 560 });
    press(plain, '[data-act="level"][data-v="year"]');
    await wait();
    faults.noMeters = false;
    return { heads, bars, future, without: Boolean(q(plain, ".plot text")) };
  }, GRAPH);
  assert.deepEqual(result, {
    heads: [
      "12 months, Jan – Dec 2026",
      "November 2026, each day",
      "December 2026, each day",
      "Sat, Dec 5, whole day",
    ],
    bars: [
      ["solar", "home", "bought", "sold"],
      ["home", "bought", "sold"],
    ],
    future: 23,
    without: true,
  });
});

run("lines are switched, remembered on the device, and start anew with other settings", async (page) => {
  const result = await page.evaluate(async (config) => {
    const lines = (card) =>
      [...card.shadowRoot.querySelectorAll("[data-line]")].map((line) => line.dataset.line).sort();
    const chips = (card) => card.shadowRoot.querySelectorAll(".chip:not(.more)").length;
    const card = graph(config);
    await wait();
    const seen = [lines(card)];
    press(card, '.chip[data-v="home"]');
    seen.push(lines(card), chips(card));
    press(card, '[data-act="more"]');
    q(card, 'dialog [data-k="grid"]').click();
    q(card, 'dialog [data-k="data_gaps"]').click();
    q(card, 'dialog [data-v="0"]').click();
    seen.push(lines(card), chips(card), Boolean(q(card, ".gap")));
    const again = graph(config);
    await wait();
    seen.push(lines(again), Boolean(q(again, ".gap")));
    const other = graph({ ...config, lines: ["battery"] });
    const forgets = graph({ ...config, remember: false });
    await wait();
    seen.push(lines(other), lines(forgets));
    q(card, 'dialog [data-do="reset"]').click();
    seen.push(lines(card), localStorage.getItem("dayhouse-graph"));
    return seen;
  }, GRAPH);
  assert.deepEqual(result, [
    ["home", "solar"],
    ["solar"],
    2,
    ["grid", "solar"],
    3,
    false,
    ["grid", "solar"],
    false,
    ["battery"],
    ["home", "solar"],
    ["home", "solar"],
    "{}",
  ]);
});

run("today goes on by itself: new readings, and the new day after midnight", async (page) => {
  const result = await page.evaluate(async (config) => {
    moment("2026-12-23", 1430);
    const card = graph(config);
    await wait();
    const { length } = calls.history;
    moment("2026-12-23", 1435);
    card.hass = makeHass();
    await wait();
    const added = calls.history.at(-1);
    const minutes = (new Date(added.end_time) - new Date(added.start_time)) / 60000;
    moment("2026-12-24", 3);
    card.hass = makeHass();
    await wait();
    const newDay = new Date(calls.history.at(-1).start_time);
    const line = q(card, '[data-line="home"]').getBBox();
    const asked = calls.history.length - length;
    moment("2026-12-24", 600);
    card.hass = makeHass();
    await wait();
    moment("2026-12-24", 300); // the clock is set back: later readings must go
    card.hass = makeHass();
    await wait();
    const to = q(card, '[data-line="home"]').getBBox().width < 100 ? "early" : "late";
    return {
      asked,
      to,
      minutes: Math.round(minutes),
      day: `${newDay.getDate()} ${newDay.getHours()}`,
      isShort: line.width < 10,
      title: txt(card, ".title b"),
    };
  }, GRAPH);
  assert.deepEqual(result, { asked: 2, to: "early", minutes: 5, day: "24 0", isShort: true, title: "Today" });
});

run("nothing chosen, copying from the house, and a history that fails", async (page) => {
  const result = await page.evaluate(async (config) => {
    const empty = txt(graph({}), ".none b");
    const editor = document.createElement("dayhouse-graph-card-editor");
    let filled = null;
    document.body.append(editor);
    editor.addEventListener("config-changed", (event) => {
      filled = event.detail.config;
    });
    editor.setConfig({ type: "custom:dayhouse-graph-card" });
    editor.hass = makeHass();
    q(editor, '[data-from="house"]').click();
    await wait();
    const missing = txt(editor, ".found").slice(0, 52);
    dashboard.views = [
      {
        cards: [{ type: "grid", cards: [{ ...config, type: "custom:dayhouse-house-card", roof: "slate" }] }],
      },
    ];
    q(editor, '[data-from="house"]').click();
    await wait();
    const Card = customElements.get("dayhouse-graph-card");
    const stub = await Card.getStubConfig(makeHass());
    faults.historyFails = true;
    const failed = graph(config);
    await wait();
    const message = q(failed, ".message").textContent;
    faults.historyFails = false;
    return {
      empty,
      missing,
      type: filled.type,
      roof: filled.roof,
      grid: filled.grid_power,
      stub: stub.peak_start,
      message,
    };
  }, GRAPH);
  assert.deepEqual(result, {
    empty: "No energy sensors yet",
    missing: "There is no Energy house card on this dashboard.".padEnd(52, " Cop"),
    type: "custom:dayhouse-graph-card",
    roof: undefined,
    grid: "sensor.grid_power",
    stub: "17:30",
    message: "Home Assistant did not give the history",
  });
});

run("text is easy to read in both themes", async (page) => {
  const problems = await page.evaluate(async (config) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const pixel = (...colors) => {
      context.clearRect(0, 0, 1, 1);
      for (const color of colors) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      }
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const luminance = (color) => {
      const [r, g, b] = color.map((value) => {
        const part = value / 255;
        return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const found = [];
    for (const isLight of [false, true]) {
      theme(isLight);
      const card = graph(config, { width: 560 });
      await wait();
      press(card, '[data-act="more"]');
      const background = isLight ? "#f0f0f0" : "#2a2a2a"; // a tile
      const texts =
        ".plot text,.title b,.title small,.chip span,.chip small,.legend span,.marks span,.ranges button:enabled,dialog span,dialog small,dialog h3,.tip b";
      for (const text of card.shadowRoot.querySelectorAll(texts)) {
        const style = getComputedStyle(text);
        const color = text.closest("svg") ? style.fill : style.color;
        const [light, dark] = [pixel(background), pixel(background, color)]
          .map(luminance)
          .sort((a, b) => b - a);
        const ratio = (light + 0.05) / (dark + 0.05);
        if (ratio < 4.5) {
          found.push(`${isLight ? "light" : "dark"} "${text.textContent}" ${ratio.toFixed(2)}`);
        }
      }
      card.parentElement.remove();
    }
    return found;
  }, EVERYTHING);
  assert.deepEqual([...new Set(problems)], []);
});

run("every setting on the settings screen changes the graph", async (page) => {
  const { unchanged, count } = await page.evaluate(async (config) => {
    const base = { type: "custom:dayhouse-graph-card", ...config };
    const editor = document.createElement("dayhouse-graph-card-editor");
    document.body.append(editor);
    let current = base;
    const start = () => {
      current = base;
      editor.hass = makeHass();
      editor.setConfig(base);
    };
    editor.addEventListener("config-changed", (event) => {
      current = event.detail.config;
    });
    const look = async () => {
      moment("2026-12-23", 910); // the clock runs on, and the line of now with it
      const card = graph(current, { width: 560 });
      for (
        let tries = 0;
        tries < 100 && (!tries || q(card, ".message")?.textContent === "Loading…");
        tries++
      ) {
        await wait(5);
      }
      const pictures = [];
      const note = () => pictures.push(q(card, "ha-card").outerHTML.replace(/dayhouse-graph-\d+/g, ""));
      note();
      press(card, '[data-act="more"]');
      pictures.push(q(card, "dialog").innerHTML);
      q(card, "dialog .dn").click();
      card._zoomTo({ from: 600, to: 660 });
      note();
      card.parentElement.remove();
      return pictures.join();
    };
    const unchanged = [];
    let count = 0;
    start();
    const usual = await look();
    for (const section of editor.shadowRoot.querySelectorAll("section")) {
      start();
      if (!section.hasAttribute("open")) {
        section.firstElementChild.click();
      }
      const names = new Set([...section.querySelectorAll("[data-n]")].map((control) => control.dataset.n));
      for (const name of names) {
        start();
        const controls = [...section.querySelectorAll(`[data-n="${name}"]`)];
        const control = controls.find(({ dataset, checked }) => dataset.option && checked) || controls.pop();
        if (control.type === "checkbox") {
          control.click();
        } else {
          const others = [...(control.options || [])]
            .map(({ value }) => value)
            .filter((value) => value !== control.value);
          control.value = { time: "14:05", text: "Another name" }[control.type] || others.pop();
          control.dispatchEvent(
            new Event(control.tagName === "SELECT" ? "change" : "input", { bubbles: true }),
          );
        }
        count++;
        if ((await look()) === usual) {
          unchanged.push(name);
        }
      }
    }
    return { unchanged, count };
  }, EVERYTHING);
  assert.ok(count >= 25, `${count} settings`);
  // fingers and the device are tested above; without the connected sensor the voltage shows the same power cut
  assert.deepEqual(unchanged.sort(), ["grid_connected", "pinch", "remember"]);
});

run("what the lines say: charging, buying, levels and volts", async (page) => {
  const said = await page.evaluate(async (config) => {
    const card = graph(config, { width: 560 });
    await wait();
    const readAt = (minute) => {
      card._readAt(card._shown.frame.x(minute));
      return txt(card, ".tip");
    };
    return [readAt(120), readAt(800)];
  }, EVERYTHING);
  assert.match(said[0], /In use \d+ W Buying \d+ W Battery \d+% Battery 5\d\.\d V Grid 2\d\d V$/);
  assert.match(said[1], /Charging 1\.\d+ kW Selling [\d.]+ k?W Water pump \d+ W Battery \d+% /);
});

run("values of a bar with the mouse, and everything with the keyboard", async (page) => {
  await page.evaluate(async (config) => {
    window.card = graph(config, { width: 560 });
    await wait();
    press(card, '[data-act="level"][data-v="year"]');
    await wait();
  }, GRAPH);
  const chart = await page.evaluate(() => {
    const { left, top, right } = q(card, ".chart").getBoundingClientRect();
    return { left, top, right };
  });
  const tip = () => page.evaluate(() => txt(card, ".tip"));
  await page.mouse.move(chart.right - 12, chart.top + 60);
  assert.match(
    await tip(),
    /^December 2026 Solar [\d.]+ kWh Home [\d.]+ kWh Bought [\d.]+ kWh Sold [\d.]+ kWh$/,
  );
  await page.mouse.move(5, 790);
  await page.evaluate(() => q(card, ".chart").focus());
  await page.keyboard.press("ArrowLeft");
  assert.match(await tip(), /^December 2026/);
  await page.keyboard.press("ArrowLeft");
  assert.match(await tip(), /^November 2026/);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(50);
  assert.equal(await page.evaluate(() => txt(card, ".title b")), "November 2026");
  await page.evaluate(async () => {
    press(card, '[data-act="level"][data-v="day"]');
    await wait();
    q(card, ".chart").focus();
  });
  await page.keyboard.press("ArrowLeft");
  assert.match(await tip(), /^2:50 PM – 2:55 PM Solar/);
  await page.keyboard.press("Shift+ArrowLeft");
  assert.match(await tip(), /^1:50 PM – 1:55 PM Solar/);
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => q(card, ".chart").matches(".reading")), false);
});

run("bars without meters come from the power, and a failure is said", async (page) => {
  const result = await page.evaluate(async (config) => {
    const months = async () => {
      const card = graph({ solar_power: config.solar_power, home_power: config.home_power });
      await wait();
      press(card, '[data-act="level"][data-v="year"]');
      await wait();
      const bars = [...card.shadowRoot.querySelectorAll("[data-bar]")].map((bar) => bar.dataset.bar);
      return [...new Set(bars)].join() || q(card, ".message").textContent;
    };
    faults.noMeters = true;
    const fromPower = await months();
    faults.historyFails = true;
    return [fromPower, await months()];
  }, GRAPH);
  assert.deepEqual(result, ["solar,home", "Home Assistant did not give the statistics"]);
});
