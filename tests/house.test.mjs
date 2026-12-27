import assert from "node:assert/strict";
import test from "node:test";
import { ENERGY_PREFERENCES, energyStates, MOMENTS } from "../demo/sample-energy.js";
import { DEFAULTS, normalize, partsOf } from "../src/cards/house/config.js";
import { hasNoSensors, SECTIONS, toConfig, toForm } from "../src/cards/house/editor-data.js";
import { settingsFromPreferences } from "../src/shared/energy-dashboard.js";
import { FRONT_HOUSE } from "../src/cards/house/drawing/front-house.js";
import { withEnd } from "../src/cards/house/drawing/grid-end.js";
import { panelGroups } from "../src/cards/house/drawing/panels.js";
import { SIDE_HOUSE } from "../src/cards/house/drawing/side-house.js";
import { houseModel } from "../src/cards/house/model.js";
import { powerText } from "../src/shared/power.js";
import { makeClock } from "../src/shared/time.js";

const CONFIG = {
  solar_power: ["sensor.solar_power_1", "sensor.solar_power_2"],
  battery_level: "sensor.battery_level",
  battery_power: "sensor.battery_power",
  battery_voltage: "sensor.battery_voltage",
  grid_power: "sensor.grid_power",
  grid_connected: "binary_sensor.grid_connected",
  home_power: "sensor.home_power",
  appliances: ["sensor.water_pump_power", "sensor.air_conditioner_power", "sensor.washing_machine_power"],
};
const clock = makeClock({}, "12");
const at = (hour, minute = 0) => new Date(2026, 11, 23, hour, minute);

const model = (values, config = {}, now = at(13)) => {
  const states = energyStates(typeof values === "string" ? MOMENTS[values] : values);
  for (const state of Object.values(states)) {
    state.last_changed = at(12, 20).toISOString();
  }
  return houseModel({ config: normalize({ ...CONFIG, ...config }), hass: { states }, now, clock });
};
const columns = (result) =>
  result.columns.map(({ name, value, state }) => `${name} ${value} ${state.text}`.trim());

test("three moments of a home", () => {
  assert.deepEqual(columns(model("sunny")), [
    "Battery 76% charging 900 W",
    "Solar 2.60 kW making",
    "Home 1.15 kW all from solar",
    "Grid 550 W selling",
  ]);
  assert.deepEqual(columns(model("evening")), [
    "Battery 41% in use 1.97 kW",
    "Solar 0 W no sun",
    "Home 2.17 kW mostly battery",
    "Grid 200 W buying",
  ]);
  const cut = model("cut");
  assert.deepEqual(columns(cut), [
    "Battery 18% in use 120 W",
    "Solar 500 W making",
    "Home 620 W mostly solar",
    "Grid Off no power",
  ]);
  assert.deepEqual([cut.top.text, cut.top.detail, cut.isLit], ["Power cut", "since 12:20 PM", true]);
});

test("a part without its sensor, or switched off, is not there", () => {
  const names = (config) => model("sunny", config).columns.map(({ id }) => id);
  assert.deepEqual(names({ solar_power: [] }), ["battery", "home", "grid"]);
  assert.deepEqual(names({ battery: false, grid: false }), ["solar", "home"]);
  assert.deepEqual(names({ solar: false, battery: false, grid: false }), ["home"]);
  const alone = model("sunny", { solar: false, battery: false, grid: false });
  assert.equal(alone.columns[0].state.text, "", "nothing is said about where the power comes from");
});

test("signs can be turned round, and the home is worked out without a sensor", () => {
  const values = { ...MOMENTS.sunny, battery: 900, grid: 550 };
  const turned = model(values, { battery_invert: true, grid_invert: true });
  assert.deepEqual(columns(turned), columns(model("sunny")));
  assert.equal(columns(model("sunny", { home_power: "" }))[2], "Home 1.15 kW all from solar");
});

test("sensors that do not answer", () => {
  const states = energyStates(MOMENTS.sunny);
  for (const id of [
    "sensor.solar_power_1",
    "sensor.battery_power",
    "sensor.home_power",
    "sensor.battery_level",
  ]) {
    states[id].state = "unavailable";
  }
  delete states["sensor.grid_power"];
  const result = houseModel({ config: normalize(CONFIG), hass: { states }, now: at(13), clock });
  assert.deepEqual(columns(result), ["Battery –", "Solar 1.10 kW making", "Home –", "Grid –"]);
  assert.equal(result.alert, "");
});

test("units and rounding", () => {
  const words = [0, 0.4, 0.9994, 0.9996, 2.604, 9.994, 9.996, 12.77, -3].map(powerText);
  assert.deepEqual(words, [
    "0 W",
    "400 W",
    "999 W",
    "1.00 kW",
    "2.60 kW",
    "9.99 kW",
    "10.0 kW",
    "12.8 kW",
    "3.00 kW",
  ]);
  const states = energyStates(MOMENTS.sunny);
  states["sensor.home_power"] = { state: "1.15", attributes: { unit_of_measurement: "kW" } };
  assert.equal(
    houseModel({ config: normalize(CONFIG), hass: { states }, now: at(13), clock }).power.home,
    1.15,
  );
});

test("peak hours, also over midnight and from helpers", () => {
  const top = (config, now) => {
    const { text, detail } = model("sunny", { peak: true, ...config }, now).top;
    return `${text}, ${detail}`;
  };
  assert.equal(top({}, at(13)), "Off-peak, peak in 4 h 0 min");
  assert.equal(top({}, at(16, 45)), "Peak soon, peak in 15 min");
  assert.equal(top({}, at(20, 59)), "Peak hours, 1 min left");
  assert.equal(top({}, at(21)), "Off-peak, peak in 20 h 0 min");
  const night = { peak_start: "22:00", peak_end: "02:00" };
  assert.equal(top(night, at(23)), "Peak hours, 3 h 0 min left");
  assert.equal(top(night, at(1)), "Peak hours, 1 h 0 min left");
  assert.equal(top({ peak: false }), "Now, 1:00 PM");
  assert.equal(top({ peak_start: "input_datetime.gone" }), "Now, 1:00 PM");
  const buying = model("evening", { peak: true }, at(18));
  assert.equal(buying.columns.at(-1).state.text, "at peak");
});

test("the marks on the battery", () => {
  const alertAt = (level, config) => model({ ...MOMENTS.sunny, level }, config).alertText;
  assert.deepEqual(
    [61, 60, 21, 20].map((level) => alertAt(level)),
    ["", "Big loads off", "Big loads off", "Shutdown level"],
  );
  assert.equal(alertAt(55, { big_loads_off: 50 }), "");
});

test("the appliances that use most are shown, and the others are counted", () => {
  const names = ({ appliances }) => [appliances.shown.map(({ name }) => name), appliances.more];
  assert.deepEqual(names(model("sunny")), [["Water pump", "Air conditioner"], 0]);
  assert.deepEqual(names(model({ ...MOMENTS.sunny, pump: 0, washer: 90 })), [
    ["Water pump", "Washing machine"],
    0,
  ]);
  const all = { ...MOMENTS.sunny, pump: 100, ac: 1100, washer: 450 };
  assert.deepEqual(names(model(all)), [["Air conditioner", "Washing machine"], 1]);
  const named = [{ entity: "sensor.water_pump_power", name: "Well" }];
  assert.deepEqual(names(model("sunny", { appliances: named })), [["Well"], 0]);
});

test("the Energy dashboard fills the settings in", () => {
  const states = energyStates(MOMENTS.sunny);
  const settings = settingsFromPreferences(ENERGY_PREFERENCES, states);
  assert.deepEqual(settings, {
    solar_power: ["sensor.solar_power_1", "sensor.solar_power_2"],
    battery_level: "sensor.battery_level",
    battery_power: "sensor.battery_power",
    grid_power: "sensor.grid_power",
    appliances: [
      "sensor.water_pump_power",
      { entity: "sensor.air_conditioner_power", name: "Living room AC" },
    ],
  });
  const older = { energy_sources: [{ type: "grid", power: [{ stat_rate: "sensor.grid_power" }] }] };
  assert.deepEqual(settingsFromPreferences(older, states), { grid_power: "sensor.grid_power" });
  assert.deepEqual(settingsFromPreferences(null, states), {});
  assert.deepEqual(settingsFromPreferences(ENERGY_PREFERENCES, {}), {}, "only sensors that exist");
});

test("settings: mistakes give defaults, and the form gives the same settings back", () => {
  assert.deepEqual(normalize({}), DEFAULTS);
  const wrong = normalize({
    roof: "gold",
    solar_power: 5,
    peak_start: "25:00",
    shutdown: 400,
    appliances: [7, {}],
  });
  assert.deepEqual(
    [wrong.roof, wrong.solar_power, wrong.peak_start, wrong.shutdown, wrong.appliances],
    ["charcoal", [], "17:00", 100, []],
  );
  assert.equal(normalize({ peak_start: 1080 }).peak_start, "18:00", "YAML reads 18:00 as a number");
  assert.deepEqual(partsOf(normalize({ grid_power: "sensor.a" })), {
    solar: false,
    battery: false,
    grid: true,
  });

  const raw = {
    type: "custom:dayhouse-house-card",
    ...CONFIG,
    appliances: ["sensor.a", { entity: "sensor.b", name: "Boiler" }],
    totals: [{ entity: "sensor.c", name: "Today" }],
    peak: true,
    peak_start: "17:30",
    peak_end: "input_datetime.peak_end",
    walls: "sand",
  };
  assert.deepEqual(toConfig(toForm(raw), raw), raw);
  assert.deepEqual(toConfig(toForm({ type: "x" }), { type: "x" }), { type: "x" });
  assert.equal(hasNoSensors({ type: "x", roof: "slate" }), true);
  assert.equal(hasNoSensors(raw), false);
  for (const config of [raw, {}]) {
    for (const { summary, schema } of SECTIONS) {
      assert.ok(summary(toForm(config)));
      assert.ok(schema(toForm(config)).length);
    }
  }
});

test("a home without its own sensor uses what solar, battery and grid give", () => {
  const home = (config) =>
    columns(model("evening", { home_power: "", ...config })).find((text) => /^Home/.test(text));
  assert.match(home({}), /^Home 2\.17 kW/);
  assert.match(home({ battery_power: "", battery_level: "" }), /^Home 200 W/);
});

const VEHICLES = {
  car_power: "sensor.car_power",
  car_level: "sensor.car_battery",
  car_home: "binary_sensor.car_plugged_in",
  motorbike_power: "sensor.motorbike_power",
  motorbike_level: "sensor.motorbike_battery",
  motorbike_home: "device_tracker.motorbike",
};
const vehicleTexts = (values, config = {}) =>
  model({ ...MOMENTS.sunny, ...values }, { ...VEHICLES, ...config }).vehicles.map(({ text }) => text);

test("what the labels of the vehicles say", () => {
  assert.deepEqual(vehicleTexts({ car: 3600, motorbike: 800 }), ["62% · 3.6 kW", "84% · 800 W"]);
  assert.deepEqual(vehicleTexts({ carLevel: 100, motorbikeLevel: 99.6 }), ["Full", "Full"]);
  assert.deepEqual(vehicleTexts({ isCarAway: true, isMotorbikeAway: true }), ["Away · 62%", "Away · 84%"]);
  assert.deepEqual(
    vehicleTexts({ isCarAway: true, car: 7000 }),
    ["62% · 7.0 kW", "84%"],
    "it charges, so it is here",
  );
  const noLevels = { car_level: "", motorbike_level: "" };
  assert.deepEqual(vehicleTexts({ car: 3600 }, noLevels), ["3.6 kW", "Not charging"]);
  assert.deepEqual(vehicleTexts({ isCarAway: true }, noLevels), ["Away", "Not charging"]);
  assert.deepEqual(vehicleTexts({}, { car: false }), ["84%"]);
  assert.deepEqual(vehicleTexts({}, { motorbike_power: "", motorbike_level: "" }), ["62%"]);
});

test("a vehicle is away in another zone, and stays when its sensor does not answer", () => {
  const isAway = (state) => {
    const states = energyStates(MOMENTS.sunny);
    states["device_tracker.motorbike"].state = state;
    const config = normalize({ ...CONFIG, ...VEHICLES, car: false });
    return houseModel({ config, hass: { states }, now: at(13), clock }).vehicles[0].isAway;
  };
  const answers = ["home", "Work", "not_home", "unavailable", "unknown"].map(isAway);
  assert.deepEqual(answers, [false, true, true, false, false]);
});

test("charging can be taken off the home", () => {
  const home = (config) =>
    model({ ...MOMENTS.evening, home: 5800, car: 3600 }, { ...VEHICLES, ...config }).power.home.toFixed(2);
  assert.equal(home({}), "5.80");
  assert.equal(home({ home_without_charging: true }), "2.20");
  assert.equal(home({ home_without_charging: true, car: false }), "5.80", "only what is shown");
  const small = model(
    { ...MOMENTS.evening, home: 900, car: 3600 },
    { ...VEHICLES, home_without_charging: true },
  );
  assert.equal(small.power.home, 0, "never below nothing");
});

const groupsOf = (count, { house = SIDE_HOUSE, solarSplit = true } = {}) => {
  const solarSources = Array.from({ length: count }, (_, index) => ({ id: index + 1, power: index }));
  return panelGroups({ house, solarSplit, model: { solarSources, power: { solar: 1 }, isMaking: true } });
};

test("the panels are split into a group for each source", () => {
  const rowsOf = (count) => {
    const lows = groupsOf(count).map(({ low }) => low);
    return [...new Set(lows)].map((low) => lows.filter((other) => other === low).length);
  };
  assert.deepEqual([1, 2, 3, 4, 5, 6, 12, 13].map(rowsOf), [
    [1],
    [2],
    [3],
    [2, 2],
    [3, 2],
    [3, 3],
    [6, 6],
    [1],
  ]);
  assert.equal(groupsOf(4, { solarSplit: false }).length, 1);
  assert.deepEqual(
    groupsOf(3).map(({ isMaking }) => isMaking),
    [false, true, true],
    "a group without sun is grey",
  );
});

test("the groups stay on the roof, apart from each other, the first at the upper left", () => {
  for (const house of [SIDE_HOUSE, FRONT_HOUSE]) {
    const { from, to, low, high, isFromRight } = house.panels;
    for (let count = 1; count <= 12; count++) {
      const groups = groupsOf(count, { house });
      const near = (value) => Number(value.toFixed(6));
      assert.equal(near(Math.min(...groups.map((group) => group.from))), near(from));
      assert.equal(near(Math.max(...groups.map((group) => group.to))), near(to));
      assert.equal(near(Math.min(...groups.map((group) => group.low))), near(low));
      assert.equal(near(Math.max(...groups.map((group) => group.high))), near(high));
      const [first] = groups;
      assert.equal(near(isFromRight ? first.to : first.from), near(isFromRight ? to : from));
      assert.equal(near(first.high), near(high));
      groups.forEach((a, index) =>
        groups.slice(index + 1).forEach((b) => {
          const isApart = a.to < b.from || b.to < a.from || a.high < b.low || b.high < a.low;
          assert.ok(isApart && a.to > a.from, `${count} groups`);
        }),
      );
    }
  }
});

test("the settings of the groups show only with two sensors or more", () => {
  const namesFor = (config) => {
    const { schema } = SECTIONS.find(({ id }) => id === "solar");
    return schema(toForm(config)).map(({ name }) => name);
  };
  const [one, two] = [CONFIG.solar_power.slice(0, 1), CONFIG.solar_power];
  assert.deepEqual(namesFor({ solar_power: one }), ["solar", "solar_power"]);
  assert.deepEqual(namesFor({ solar_power: two }), ["solar", "solar_power", "solar_split", "solar_numbers"]);
  assert.deepEqual(namesFor({ solar_power: two, solar_split: false }), [
    "solar",
    "solar_power",
    "solar_split",
  ]);
});

test("the looks of the inverter and the battery, and what a wrong value gives", () => {
  const looksOf = ({ inverter, battery_look, battery_size }) => [inverter, battery_look, battery_size];
  assert.deepEqual(looksOf(normalize({})), ["large", "line", "medium"]);
  const chosen = { inverter: "plain", battery_look: "bar", battery_size: "large" };
  assert.deepEqual(looksOf(normalize(chosen)), ["plain", "bar", "large"]);
  const wrong = { inverter: "huge", battery_look: 5, battery_size: null };
  assert.deepEqual(looksOf(normalize(wrong)), ["large", "line", "medium"]);
  const { schema } = SECTIONS.find(({ id }) => id === "look");
  const namesFor = (config) => schema(toForm(config)).map(({ name }) => name);
  assert.ok(["battery_look", "battery_size"].every((name) => namesFor({}).includes(name)));
  assert.ok(!namesFor({ battery: false }).some((name) => name.startsWith("battery")));
});

test("the grid pole: its setting, and the cabinet only with the paved path", () => {
  const poleOf = (grid_pole) => normalize({ grid_pole }).grid_pole;
  assert.deepEqual([undefined, "tower", "none", "moon"].map(poleOf), ["wires", "tower", "none", "wires"]);
  const { path, wire } = SIDE_HOUSE.gridLines;
  assert.deepEqual([withEnd(path, "cabinet").look, withEnd(wire, "cabinet").look], ["cabinet", "simple"]);
  const { schema } = SECTIONS.find(({ id }) => id === "look");
  const helpFor = (config) => schema(toForm(config)).find(({ name }) => name === "grid_pole")?.help;
  assert.equal(helpFor({ grid_pole: "cabinet" }), "");
  assert.match(helpFor({ grid_pole: "cabinet", grid_line: "wire" }), /needs the paved path/);
  assert.equal(helpFor({ grid: false }), undefined);
});

test("the settings of the look fit the view", () => {
  const { schema, summary } = SECTIONS.find(({ id }) => id === "look");
  const vehicles = SECTIONS.find(({ id }) => id === "vehicles");
  const namesFor = (config, part = schema) => part(toForm(config)).map(({ name }) => name);
  const lines = ["line_style", "arrows", "flow_speed"];
  assert.deepEqual(namesFor({ view: "picture" }), ["view", "roof", "walls", ...lines]);
  assert.deepEqual(namesFor({ view: "inside" }), ["view", "roof", ...lines]);
  assert.deepEqual(namesFor({ view: "ring" }), ["view", ...lines]);
  assert.ok(["labels", "inverter", "battery_look", "grid_pole"].every((name) => namesFor({}).includes(name)));
  assert.equal(summary(toForm({ view: "ring" })), "Flat: ring, without a house");
  const places = ["side", "line"].map((view) => namesFor({ view, car_level: "sensor.a" }, vehicles.schema));
  assert.deepEqual(
    places.map((names) => names.includes("vehicle_place")),
    [true, false],
  );
  assert.equal(normalize({ view: "round" }).view, "side");
});
