// Takes the pictures of the documentation from the real cards with sample data: npm run pictures.
// Run it again after a card has changed how it looks.
import { close, open } from "../tests/browser/page.mjs";

const FOLDER = new URL("../docs/images/", import.meta.url).pathname;
const SPACE = 20; // pixels between and around the cards
const NOON = 792;
const EVENING = 1185;

const PRAYER = {
  iqamah: true,
  iqamah_times: { fajr: "+20", dhuhr: "13:15", asr: "+15", maghrib: "+5", isha: "+15" },
  eid_prayer: { fitr: "07:30", adha: "07:15" },
};
const CALENDAR = { holidays: "calendar.holidays", calendars: ["calendar.family", "calendar.work"] };
const WEEK = {
  ...CALENDAR,
  calendars: [...CALENDAR.calendars, "calendar.school"],
  views: ["month", "week", "day"],
};
const LINES = {
  event_style: "bars",
  week_lines: true,
  ramadan_style: "band",
  weekday_names: "short",
  names_style: "today",
  soft_weekend: true,
  weekend_color: "grey",
};
const ENERGY = {
  solar_power: ["sensor.solar_power_1", "sensor.solar_power_2"],
  battery_level: "sensor.battery_level",
  battery_power: "sensor.battery_power",
  battery_voltage: "sensor.battery_voltage",
  grid_power: "sensor.grid_power",
  grid_voltage: "sensor.grid_voltage",
  grid_connected: "binary_sensor.grid_connected",
  home_power: "sensor.home_power",
  appliances: [
    "sensor.water_pump_power",
    "sensor.air_conditioner_power",
    "sensor.washing_machine_power",
    "sensor.fridge_power",
  ],
  peak: true,
  peak_start: "17:00",
  peak_end: "21:00",
};
const HOUSE = { ...ENERGY, totals: ["sensor.solar_today", "sensor.solar_month", "sensor.solar_total"] };
const FOUR_SOURCES = [1, 2, 3, 4].map((number) => `sensor.solar_power_${number}`);
const CAR = { car_power: "sensor.car_power", car_level: "sensor.car_battery" };
const MOTORBIKE = { motorbike_power: "sensor.motorbike_power", motorbike_level: "sensor.motorbike_battery" };
const TODAY = { day: "2026-12-23", minute: NOON };

/**
 * A picture has one or more cards beside each other. Each: { card: prayer | cal | house | graph, config, day, minute,
 * energy: the moment of the sample sensors, press: buttons to press }. A window that opens is on top of the picture,
 * so it needs a picture of its own with isWindow.
 */
const PICTURES = {
  "prayer-times": [{ card: "prayer", config: PRAYER, ...TODAY }],
  "prayer-times-ramadan": [
    { card: "prayer", config: PRAYER, day: "2027-02-18", minute: 960 },
    { card: "prayer", config: PRAYER, day: "2027-03-10", minute: 430 },
  ],
  "prayer-times-urdu": ["simple", "nastaliq"].map((letters) => ({
    card: "prayer",
    config: { ...PRAYER, language: "ur", letters },
    ...TODAY,
  })),
  "prayer-times-looks": ["sun", "line", "ring", "table", "sky"].map((look) => ({
    card: "prayer",
    config: { ...PRAYER, look },
    ...TODAY,
  })),
  "prayer-times-eid": ["ring", "table", "sky"].map((look) => ({
    card: "prayer",
    config: { ...PRAYER, look },
    day: "2027-03-10",
    minute: 440,
  })),
  calendar: [{ card: "cal", config: CALENDAR, ...TODAY }],
  "calendar-ramadan": [
    { card: "cal", config: CALENDAR, day: "2027-02-18", minute: NOON },
    { card: "cal", config: CALENDAR, day: "2027-03-10", minute: 430 },
  ],
  "calendar-looks": [
    { card: "cal", config: { ...WEEK, views: ["month"], ...LINES }, ...TODAY },
    { card: "cal", config: { ...WEEK, views: ["month"], ...LINES }, day: "2027-02-18", minute: NOON },
  ],
  "calendar-week-day": [
    { card: "cal", config: { ...WEEK, first_view: "week" }, ...TODAY },
    { card: "cal", config: { ...WEEK, first_view: "day", prayer_times: true }, ...TODAY },
  ],
  "calendar-week-day-more": [
    { card: "cal", config: { ...WEEK, first_view: "week", week_style: "hours" }, ...TODAY },
    {
      card: "cal",
      config: { ...WEEK, first_view: "day", day_style: "list" },
      day: "2027-02-17",
      minute: 680,
    },
  ],
  "energy-house": [{ card: "house", config: HOUSE, ...TODAY, energy: "sunny" }],
  "energy-house-evening": [
    { card: "house", config: HOUSE, day: TODAY.day, minute: EVENING, energy: "evening" },
    { card: "house", config: HOUSE, day: TODAY.day, minute: 960, energy: "cut" },
  ],
  "energy-house-looks": [
    { card: "house", config: { ...HOUSE, roof: "terracotta", walls: "white" }, ...TODAY, energy: "sunny" },
    { card: "house", config: { ...HOUSE, roof: "slate", walls: "sand" }, ...TODAY, energy: "sunny" },
  ],
  "energy-house-wire": ["sunny", "cut"].map((energy) => ({
    card: "house",
    config: { ...HOUSE, grid_line: "wire" },
    ...TODAY,
    energy,
  })),
  "energy-house-lines": ["comets", "lightning", "beads", "calm"].map((style) => ({
    card: "house",
    config: { ...HOUSE, line_style: style },
    ...TODAY,
    energy: "sunny",
  })),
  "energy-house-views": ["side", "front"].map((view) => ({
    card: "house",
    config: { ...HOUSE, ...CAR, view, vehicle_place: "driveway", grid_line: "wire" },
    ...TODAY,
    energy: "charging",
  })),
  "energy-house-battery": [
    { inverter: "large", battery_look: "line" },
    { inverter: "large", battery_look: "lamps" },
    { inverter: "plain", battery_look: "bar", battery_size: "large" },
  ].map((looks) => ({ card: "house", config: { ...HOUSE, ...looks }, ...TODAY, energy: "sunny" })),
  "energy-house-poles": ["wires", "transformer", "tower", "simple", "cabinet", "none"].map((pole) => ({
    card: "house",
    config: { ...HOUSE, appliances: [], totals: [], grid_pole: pole },
    ...TODAY,
    energy: "sunny",
  })),
  "energy-house-solar": ["side", "front"].map((view) => ({
    card: "house",
    config: { ...HOUSE, solar_power: FOUR_SOURCES, solar_numbers: true, view },
    ...TODAY,
    energy: "sunny",
  })),
  "energy-house-flat": ["picture", "line", "inside", "blueprint", "ring", "side"].map((view) => ({
    card: "house",
    config: {
      ...HOUSE,
      ...CAR,
      appliances: HOUSE.appliances.slice(0, 2),
      totals: [],
      view,
      solar_numbers: true,
    },
    ...TODAY,
    energy: "charging",
  })),
  "energy-house-labels": ["beside", "both"].map((labels) => ({
    card: "house",
    config: { ...HOUSE, ...CAR, labels, vehicle_place: "driveway" },
    ...TODAY,
    energy: "charging",
  })),
  "energy-house-vehicles": [
    { card: "house", config: { ...HOUSE, ...CAR, vehicle_place: "driveway" }, ...TODAY, energy: "charging" },
    {
      card: "house",
      config: { ...HOUSE, ...CAR, ...MOTORBIKE, car_color: "red", vehicle_place: "front", grid_line: "wire" },
      ...TODAY,
      energy: "charging",
    },
  ],
  "energy-graph": [{ card: "graph", config: ENERGY, day: TODAY.day, minute: 1300 }],
  "energy-graph-zoom": [
    {
      card: "graph",
      config: ENERGY,
      day: TODAY.day,
      minute: 910,
      press: ['[data-act="range"][data-v="hours"]'],
    },
    {
      card: "graph",
      config: ENERGY,
      day: TODAY.day,
      minute: 910,
      press: ['[data-act="level"][data-v="year"]'],
    },
  ],
};
const WINDOWS = {
  "calendar-months": { card: "cal", config: CALENDAR, ...TODAY, press: [".tt"] },
  "calendar-day": { card: "cal", config: CALENDAR, day: "2027-02-18", minute: NOON, press: [".dc.today"] },
  "energy-graph-lines": {
    card: "graph",
    config: ENERGY,
    day: TODAY.day,
    minute: 1300,
    press: ['[data-act="more"]'],
  },
};
const LIGHT = ["calendar-day", "energy-house-looks"]; // these are in the light theme

// Runs in the page
const show = async ({ cards, isLight, space, width }) => {
  theme(isLight);
  const stage = document.createElement("div");
  stage.id = "stage";
  stage.style.cssText = `display:flex;gap:${space}px;padding:${space}px;width:max-content;flex-wrap:wrap;max-width:${3 * width + 4 * space}px;box-sizing:border-box;align-items:flex-start;background:${isLight ? "#fafafa" : "#111"}`;
  document.body.append(stage);
  for (const { card: name, config, day, minute, energy, press = [] } of cards) {
    moment(day, minute);
    const add = { prayer: window.add, cal, house, graph }[name];
    const card = add(config, { width, hass: { moment: energy } });
    card.parentElement.style.margin = 0;
    stage.append(card.parentElement);
    await wait(150);
    for (const selector of press) {
      q(card, selector).dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
      await wait(100);
    }
    const button = q(card, "dialog[open]")?.querySelector("button:focus");
    button?.blur(); // no ring around the first button
  }
  await document.fonts.ready;
};

const take = async (name, cards, target) => {
  const isPair = cards.length > 1;
  const page = await open({ width: 1000, height: 1100, scale: 2 });
  const options = { cards, isLight: LIGHT.includes(name), space: SPACE, width: isPair ? 390 : 440 };
  await page.evaluate(show, options);
  await page
    .locator(target)
    .first()
    .screenshot({ path: `${FOLDER}${name}.png` });
  await page.close();
  if (page.errors.length) {
    throw new Error(`${name}: ${page.errors.join(", ")}`);
  }
};

await Promise.all([
  ...Object.entries(PICTURES).map(([name, cards]) => take(name, cards, "#stage")),
  ...Object.entries(WINDOWS).map(([name, card]) => take(name, [card], "dialog")),
]);
await close();
console.log(`${Object.keys({ ...PICTURES, ...WINDOWS }).length} pictures in docs/images`);
