// The settings screen of the energy house as data.
import {
  batteryFields,
  countText,
  gridFields,
  homeFields,
  nameFields,
  peakFields,
  peakSummary,
  solarFields,
} from "../../shared/energy-fields.js";
import {
  namedFromForm,
  namedToForm,
  PEAK_TIMES,
  peakTimeFromForm,
  peakTimesToForm,
} from "../../shared/energy-settings.js";
import { field } from "../../shared/fields.js";
import { isSame, setUnlessDefault } from "../../shared/settings.js";
import { DEFAULTS, FLAT_VIEWS, has3dHouse, normalize, vehiclesOf } from "./config.js";

const NAMED_LISTS = ["appliances", "totals"];

// Everything that can be filled in from the Energy dashboard
export const SENSOR_KEYS = [
  "solar_power",
  "battery_level",
  "battery_power",
  "grid_power",
  "home_power",
  "appliances",
];

export const toForm = (raw) => {
  const config = normalize(raw);
  return {
    ...config,
    ...namedToForm("appliances", config.appliances),
    ...namedToForm("totals", config.totals),
    ...peakTimesToForm(config),
  };
};

const valueFromForm = (key, data) => {
  const value = data[key];
  if (NAMED_LISTS.includes(key)) {
    return namedFromForm(key, data);
  }
  if (PEAK_TIMES.includes(key)) {
    return peakTimeFromForm(key, data);
  }
  if (Array.isArray(DEFAULTS[key])) {
    return (value || []).filter(Boolean);
  }
  return value ?? DEFAULTS[key];
};

export const toConfig = (data, raw) => {
  const config = { ...raw };
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    setUnlessDefault(config, key, valueFromForm(key, data), fallback);
  }
  return config;
};

export const hasNoSensors = (raw) =>
  SENSOR_KEYS.every((key) => isSame(normalize(raw)[key], normalize({})[key]));

const splitFields = (data) => [
  field.on("solar_split", "Split the panels on the roof", "One group for each sensor, the first at the left"),
  ...(data.solar_split
    ? [field.on("solar_numbers", "Show the power on each group", "Hidden when there is no sun")]
    : []),
];
const solarSchema = (data) => {
  const show = field.on("solar", "Show solar panels");
  if (!data.solar) {
    return [show];
  }
  const hasGroups = data.solar_power.length > 1;
  return [show, ...solarFields(), ...(hasGroups ? splitFields(data) : [])];
};

const batterySchema = (data) => {
  const show = field.on("battery", "Show the battery");
  if (!data.battery) {
    return [show];
  }
  return [
    show,
    ...batteryFields(),
    field.row(
      field.number("big_loads_off", "Mark: big loads off", { min: 0, max: 100, unit: "%" }),
      field.number("shutdown", "Mark: shutdown", { min: 0, max: 100, unit: "%" }),
    ),
  ];
};

const gridSchema = (data) => [field.on("grid", "Show the grid"), ...(data.grid ? gridFields() : [])];

const peakSchema = (data) =>
  peakFields(data, field.on("day_bar", "Show the day with its peak hours at the top"));

const totalsSchema = (data) => {
  const show = field.on("show_totals", "Show totals under the house");
  if (!data.show_totals) {
    return [show];
  }
  return [
    show,
    field.sensors("totals", "Sensors, for example solar made today"),
    ...nameFields("totals", data),
  ];
};

const vehicleFields = (id) => [
  field.sensor(`${id}_power`, "Charging power"),
  field.sensor(`${id}_level`, "Charge, in percent (optional)"),
  field.sensor(`${id}_home`, "Plugged in or at home (optional)", "Off or away shows an empty place", [
    "binary_sensor",
    "device_tracker",
    "sensor",
  ]),
];
const carColorField = field.pick("car_color", "Colour of the car", [
  ["white", "White"],
  ["red", "Red"],
  ["blue", "Blue"],
  ["grey", "Grey"],
  ["black", "Black"],
]);
const placeField = field.pick("vehicle_place", "Where they stand", [
  ["auto", "What fits best"],
  ["driveway", "On the driveway"],
  ["front", "In front of the house"],
]);
const placeFields = (data) => [
  ...(has3dHouse(data) ? [placeField] : []),
  field.on(
    "home_without_charging",
    "Take charging off the Home number",
    "Turn on when the power of the home counts the charger too",
  ),
];
const vehiclesSchema = (data) => [
  field.on("car", "Show an electric car"),
  ...(data.car ? [...vehicleFields("car"), carColorField] : []),
  field.on("motorbike", "Show an electric motorbike"),
  ...(data.motorbike ? vehicleFields("motorbike") : []),
  ...(vehiclesOf(data).length ? placeFields(data) : []),
];
const vehiclesSummary = (data) => {
  const names = { car: "Car", motorbike: "Motorbike" };
  const shown = vehiclesOf(data).map((id) => names[id]);
  return shown.length === 2 ? "Both" : shown[0] || "None";
};

const VIEW_CHOICES = [
  ["side", "3D, from the side"],
  ["front", "3D, from the front"],
  ["picture", "Flat: colour picture"],
  ["line", "Flat: line drawing"],
  ["inside", "Flat: look inside"],
  ["blueprint", "Flat: blueprint"],
  ["ring", "Flat: ring, without a house"],
];
const batteryLookFields = [
  field.pick("battery_look", "Battery", [
    ["line", "Graphite, with a bright line of light"],
    ["lamps", "White, with ten lamps"],
    ["bar", "Dark, with a wide bar of light"],
  ]),
  field.pick("battery_size", "Size of the battery", [
    ["small", "Small"],
    ["medium", "Medium"],
    ["large", "Large"],
  ]),
];
const POLE_CHOICES = [
  ["wires", "Wooden pole with wires"],
  ["transformer", "Pole with a transformer"],
  ["tower", "Steel tower"],
  ["simple", "Thin grey pole"],
  ["cabinet", "Street cabinet"],
  ["none", "No pole"],
];
const gridLookFields = (data) => [
  field.pick("grid_line", "Grid line", [
    ["path", "Paved path"],
    ["wire", "Overhead wire"],
  ]),
  field.pick(
    "grid_pole",
    "Grid pole",
    POLE_CHOICES,
    data.grid_line === "wire" && data.grid_pole === "cabinet"
      ? "The cabinet needs the paved path. The overhead wire shows the thin grey pole"
      : "",
  ),
];
const labelsField = field.pick("labels", "Labels", [
  ["top", "At the top"],
  ["beside", "Beside each part"],
  ["both", "Both"],
]);
const PAINT_FIELDS = {
  roof: field.pick("roof", "Roof", [
    ["charcoal", "Charcoal"],
    ["terracotta", "Terracotta"],
    ["slate", "Slate blue"],
  ]),
  walls: field.pick("walls", "Walls", [
    ["blue", "Soft blue"],
    ["white", "White"],
    ["sand", "Sand"],
  ]),
};
const inverterField = field.pick("inverter", "Inverter", [
  ["large", "Large, with lights on its screen"],
  ["medium", "Medium, with a simple screen"],
  ["plain", "Plain box"],
]);
// Each view has other settings of its own
const houseFields = (data) => {
  if (!has3dHouse(data)) {
    return FLAT_VIEWS[data.view].map((name) => PAINT_FIELDS[name]);
  }
  return [
    labelsField,
    PAINT_FIELDS.roof,
    PAINT_FIELDS.walls,
    inverterField,
    ...(data.battery ? batteryLookFields : []),
    ...(data.grid ? gridLookFields(data) : []),
  ];
};
const speedField = field.pick("line_speed", "Speed of the lines", [
  ["very_slow", "Very slow"],
  ["slow", "Slow"],
  ["normal", "Normal"],
  ["fast", "Fast"],
  ["very_fast", "Very fast"],
]);
const lookSchema = (data) => [
  field.pick("view", "View", VIEW_CHOICES),
  ...houseFields(data),
  field.pick("line_style", "Moving lines", [
    ["dashes", "Glowing dashes"],
    ["narrow", "Narrow glowing dashes"],
    ["dots", "Lit lines with white dots"],
    ["comets", "Comets"],
    ["lightning", "Lightning"],
    ["shooting", "Shooting light"],
    ["beads", "Round beads"],
    ["calm", "Calm line, nothing travels"],
  ]),
  field.on("arrows", "Arrow tips on the lines"),
  field.on("flow_speed", "Faster lines with more power, or a thicker calm line"),
  ...(data.flow_speed ? [] : [speedField]),
];

const partSummary = (isShown, isSet, text) => {
  if (!isShown) {
    return "Off";
  }
  return isSet ? text : "Choose a sensor";
};
const ROOF_WORDS = { charcoal: "Charcoal", terracotta: "Terracotta", slate: "Slate blue" };
const WALL_WORDS = { blue: "soft blue", white: "white", sand: "sand" };

const lookSummary = (data) => {
  if (!has3dHouse(data)) {
    return VIEW_CHOICES.find(([view]) => view === data.view)[1];
  }
  return `${ROOF_WORDS[data.roof]} roof, ${WALL_WORDS[data.walls]} walls`;
};

export const SECTIONS = [
  {
    id: "solar",
    icon: "sun",
    title: "Solar",
    summary: ({ solar, solar_power: sensors }) =>
      partSummary(solar, sensors.length > 0, `${countText(sensors.length, "group")} of panels`),
    schema: solarSchema,
  },
  {
    id: "battery",
    icon: "battery",
    title: "Battery",
    summary: (data) =>
      partSummary(
        data.battery,
        data.battery_level || data.battery_power,
        `Marks at ${data.big_loads_off}% and ${data.shutdown}%`,
      ),
    schema: batterySchema,
  },
  {
    id: "grid",
    icon: "pylon",
    title: "Grid",
    summary: (data) => partSummary(data.grid, data.grid_power, "Buying and selling"),
    schema: gridSchema,
  },
  {
    id: "home",
    icon: "home",
    title: "Home and appliances",
    summary: (data) => countText(data.appliances.length, "appliance"),
    schema: homeFields,
  },
  {
    id: "vehicles",
    icon: "car",
    title: "Car and motorbike",
    summary: vehiclesSummary,
    schema: vehiclesSchema,
  },
  {
    id: "peak",
    icon: "bolt",
    title: "Peak hours",
    summary: peakSummary,
    schema: peakSchema,
  },
  {
    id: "totals",
    icon: "bars",
    title: "Totals",
    summary: (data) => (data.show_totals ? countText(data.totals.length, "number") : "Off"),
    schema: totalsSchema,
  },
  {
    id: "look",
    icon: "palette",
    title: "Look",
    summary: lookSummary,
    schema: lookSchema,
  },
];
