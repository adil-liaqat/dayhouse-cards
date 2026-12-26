import assert from "node:assert/strict";
import test from "node:test";
import { energyStates, MOMENTS } from "../demo/sample-energy.js";
import { barPeriods, BarStore } from "../src/cards/graph/meters.js";
import { DEFAULTS, normalize } from "../src/cards/graph/config.js";
import { buildDay } from "../src/cards/graph/day-model.js";
import { SECTIONS, toConfig, toForm } from "../src/cards/graph/editor-data.js";
import { peakHours } from "../src/shared/energy-settings.js";
import { DayHistory } from "../src/cards/graph/history.js";
import { availableLines } from "../src/cards/graph/lines.js";
import { highestPoint } from "../src/cards/graph/points.js";
import { addUp, averageSlots, energyBetween, findGaps, valueAt } from "../src/cards/graph/readings.js";
import { between, moveEdge, rangeButtons, slideTo, zoomAround } from "../src/cards/graph/zoom.js";

const isUnknown = (state) => state === "unavailable";
const everyMinute = (from, to, value) =>
  Array.from({ length: to - from }, (_, index) => [from + index, String(value)]);
const HASS = { states: energyStates(MOMENTS.sunny) };
const day = (rows, config, end = 1440) => {
  const settings = normalize(config);
  const lines = availableLines(settings, HASS);
  return buildDay({ config: settings, hass: HASS, lines, history: { rows, isHourly: false }, end });
};
const lineOf = (model, id) => model.lines.find((line) => line.id === id);

test("averages count how long a value lasted", () => {
  const readings = [
    [0, 1],
    [4, 6],
    [5, 2],
    [10, null],
  ];
  const slots = averageSlots(readings, 20);
  assert.deepEqual(
    slots.map((slot) => slot?.average ?? null),
    [2, 2, null, null],
  );
  assert.deepEqual(energyBetween(slots, 0, 20), { above: 20 / 60, below: 0 });
  assert.deepEqual([valueAt(readings, 4.5), valueAt(readings, -1), valueAt(readings, 12)], [6, null, null]);
});

test("several sensors are added up at every moment one of them reports", () => {
  const first = {
    sign: 1,
    readings: [
      [0, 2],
      [3, 4],
    ],
  };
  const second = {
    sign: -1,
    readings: [
      [1, 1],
      [5, null],
    ],
  };
  assert.deepEqual(addUp([first, second]), [
    [0, 2],
    [1, 1],
    [3, 3],
    [5, null],
  ]);
});

test("the signs of battery and grid, also turned around, and a home that is worked out", () => {
  const rows = {
    "sensor.solar_power_1": [[0, "3000"]],
    "sensor.battery_power": [[0, "-1000"]],
    "sensor.grid_power": [[0, "-500"]],
  };
  const config = {
    solar_power: ["sensor.solar_power_1"],
    battery_power: "sensor.battery_power",
    grid_power: "sensor.grid_power",
  };
  const at = (settings, id) => lineOf(day(rows, settings, 5), id).slots[0].average;
  assert.deepEqual([at(config, "battery"), at(config, "grid"), at(config, "home")], [1, -0.5, 1.5]);
  const turned = { ...config, battery_invert: true, grid_invert: true };
  assert.deepEqual([at(turned, "battery"), at(turned, "grid")], [-1, 0.5]);
});

test("a gap is where nothing was known, not where solar rests at night", () => {
  const watched = (rows, neverRests) => ({ rows, neverRests });
  const home = [...everyMinute(0, 100, 400), ...everyMinute(150, 200, 400)];
  const silence = findGaps([watched(home, true)], isUnknown, 200);
  assert.deepEqual(silence, [{ from: 100, to: 150 }]);
  const night = [[0, "0"], ...everyMinute(400, 900, 800), [900, "0"]];
  assert.deepEqual(findGaps([watched(night, false)], isUnknown, 1440), []);
  assert.deepEqual(findGaps([watched([[0, "0"], ...everyMinute(600, 700, 5)], true)], isUnknown, 700), []);
  const off = [...everyMinute(0, 60, 300), [60, "unavailable"], ...everyMinute(80, 100, 300)];
  assert.deepEqual(findGaps([watched(off, true)], isUnknown, 100), [{ from: 60, to: 80 }]);
  const partly = findGaps([watched(off, true), watched(everyMinute(0, 100, 7), true)], isUnknown, 100);
  assert.deepEqual(partly, []);
  const slow = Array.from({ length: 20 }, (_, index) => [index * 15, "500"]); // one reading every 15 minutes
  assert.deepEqual(findGaps([watched(slow, true)], isUnknown, 290), []);
});

test("power cuts from the connected sensor, else from the voltage", () => {
  const connected = {
    "binary_sensor.grid_connected": [
      [0, "on"],
      [60, "off"],
      [70, "unavailable"],
      [90, "on"],
    ],
  };
  assert.deepEqual(day(connected, { grid_connected: "binary_sensor.grid_connected" }).cuts, [
    { from: 60, to: 90 },
  ]);
  const voltage = {
    "sensor.grid_voltage": [
      [0, "230"],
      [30, "0"],
      [45, "231"],
    ],
  };
  assert.deepEqual(day(voltage, { grid_voltage: "sensor.grid_voltage" }).cuts, [{ from: 30, to: 45 }]);
});

test("the highest point, and the middle of a flat top", () => {
  const view = { from: 0, to: 1440 };
  const points = [
    [10, 1],
    [20, 3],
    [30, 2],
  ];
  assert.deepEqual(highestPoint(points, view), { minute: 20, value: 3, from: 20, to: 20 });
  const flat = [
    [10, 1],
    [20, 3],
    [40, 3],
    [60, 2.999],
    [70, 1],
  ];
  assert.deepEqual(highestPoint(flat, view), { minute: 40, value: 3, from: 20, to: 60 });
  assert.equal(highestPoint([[5, null]], view), null);
});

test("zoom keeps to the day and to a quarter of an hour", () => {
  const view = { from: 600, to: 720 };
  assert.deepEqual(moveEdge(view, "from", 900), { from: 705, to: 720 });
  assert.deepEqual(moveEdge(view, "to", 2000), { from: 600, to: 1440 });
  assert.deepEqual(slideTo(view, 1400), { from: 1320, to: 1440 });
  assert.deepEqual(zoomAround(660, 0.5, 60), { from: 630, to: 690 });
  assert.deepEqual(zoomAround(660, 0.5, 5000), { from: 0, to: 1440 });
  assert.equal(between(600, 605), null);
  assert.deepEqual(between(662, 601), { from: 600, to: 660 });
  const buttons = rangeButtons({ start: 1110, end: 1350 }, 910);
  assert.deepEqual(
    buttons.filter(({ isAhead }) => isAhead).map(({ id }) => id),
    ["evening", "peak"],
  );
  assert.deepEqual(buttons[1].view, { from: 730, to: 910 });
  assert.equal(rangeButtons(null, 910).length, 6);
  assert.deepEqual(rangeButtons({ start: 1320, end: 120 }, 1400)[5].view, { from: 1320, to: 1440 });
});

const settled = () => new Promise((resolve) => setTimeout(resolve));

test("an old day comes from the statistics, and a failed one is said", async () => {
  const start = new Date(2026, 0, 5);
  const asked = [];
  const hass = {
    callWS: async ({ type }) => {
      asked.push(type);
      return type.startsWith("history")
        ? {}
        : { "sensor.a": [{ start: Number(start) + 36e5, end: Number(start) + 72e5, mean: 700 }] };
    },
  };
  const history = new DayHistory(() => {});
  assert.equal(history.get(hass, ["sensor.a"], start).status, "loading");
  await settled();
  const entry = history.get(hass, ["sensor.a"], start);
  assert.deepEqual(
    [entry.status, entry.isHourly, entry.rows],
    [
      "ready",
      true,
      {
        "sensor.a": [
          [60, 700],
          [120, null],
        ],
      },
    ],
  );
  assert.equal(asked.length, 2, "a day that is over is read once");
  const broken = { callWS: () => Promise.reject(new Error("no")) };
  const failing = new DayHistory(() => {});
  failing.get(broken, ["sensor.a"], start);
  await settled();
  assert.equal(failing.get(broken, ["sensor.a"], start).status, "failed");
});

test("bars: what the home used follows from the meters", async () => {
  assert.equal(barPeriods("month", new Date(2028, 1, 1)).length, 29);
  assert.equal(barPeriods("year", new Date(2026, 11, 1))[0].from.getMonth(), 0);
  const month = new Date(2026, 10, 1);
  const values = { sun: 10, buy: 3, sell: 4, out: 5, in: 6 };
  const hass = {
    callWS: async ({ type, statistic_ids: ids }) =>
      type === "energy/get_prefs"
        ? {
            energy_sources: [
              { type: "solar", stat_energy_from: "sun" },
              { type: "grid", stat_energy_from: "buy", stat_energy_to: "sell" },
              { type: "battery", stat_energy_from: "out", stat_energy_to: "in" },
            ],
          }
        : Object.fromEntries(ids.map((id) => [id, [{ start: Number(month), change: values[id] }]])),
  };
  const store = new BarStore(() => {});
  store.get(hass, normalize({}), "month", month);
  await settled();
  const { status, bars } = store.get(hass, normalize({}), "month", month);
  const [{ solar, home, bought, sold }, second] = bars;
  assert.deepEqual([status, solar, home, bought, sold, second.solar], ["ready", 10, 8, 3, 4, undefined]);
});

test("settings survive the form, and wrong ones fall back", () => {
  const config = {
    type: "custom:dayhouse-graph-card",
    solar_power: ["sensor.solar_power_1"],
    appliances: [{ entity: "sensor.fridge_power", name: "Fridge" }, "sensor.water_pump_power"],
    lines: ["solar", "sensor.fridge_power"],
    every_reading: 0,
    peak: true,
    title: "Energy",
    slider: false,
  };
  assert.deepEqual(toConfig(toForm(config), config), config);
  assert.deepEqual(toConfig(toForm({ type: "x" }), { type: "x" }), { type: "x" });
  const wrong = normalize({ every_reading: "many", lines: ["moon"], slider: "off", solar_power: 5 });
  assert.deepEqual([wrong.every_reading, wrong.lines, wrong.slider, wrong.solar_power], [3, [], false, []]);
  const names = JSON.stringify(SECTIONS.map(({ schema }) => schema({ ...toForm({ ...config }) })));
  const absent = Object.keys(DEFAULTS).filter((key) => !names.includes(`"${key}"`));
  assert.deepEqual(absent, [], "every setting has a field");
});

test("peak hours from sensors, chosen on the settings screen", () => {
  const card = { type: "custom:dayhouse-graph-card", peak: true };
  const times = { peak_start_sensor: "sensor.peak_start", peak_end_sensor: "sensor.peak_end" };
  const both = toConfig({ ...toForm(card), ...times }, card);
  assert.deepEqual([both.peak_start, both.peak_end], ["sensor.peak_start", "sensor.peak_end"]);
  assert.deepEqual(peakHours(normalize(both), HASS), { start: 1080, end: 1320 });
  assert.deepEqual(toConfig(toForm(both), both), both);
  const one = toConfig({ ...toForm(both), peak_end_sensor: undefined }, both);
  assert.deepEqual([one.peak_start, one.peak_end], ["sensor.peak_start", undefined]);
  assert.deepEqual(peakHours(normalize(one), HASS), { start: 1080, end: 1260 });
  const { summary } = SECTIONS.find(({ id }) => id === "peak");
  assert.deepEqual(
    [card, one, both].map((config) => summary(toForm(config))),
    ["17:00 to 21:00", "a sensor to 21:00", "Start and end from sensors"],
  );
});
