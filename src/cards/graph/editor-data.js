// The settings screen of the energy graph as data.
import {
  batteryFields,
  countText,
  gridFields,
  homeFields,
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
import { DEFAULTS, normalize } from "./config.js";

const HOURS = [0, 1, 2, 3, 4, 8, 24];
const LINES = [
  ["solar", "Solar"],
  ["home", "Home"],
  ["battery", "Battery"],
  ["grid", "Grid"],
  ["level", "Battery %"],
  ["voltage", "Battery V"],
  ["grid_voltage", "Grid V"],
];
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
    ...peakTimesToForm(config),
    every_reading: String(config.every_reading), // a list has texts
  };
};

const valueFromForm = (key, data) => {
  const value = data[key];
  if (key === "appliances") {
    return namedFromForm(key, data);
  }
  if (PEAK_TIMES.includes(key)) {
    return peakTimeFromForm(key, data);
  }
  if (key === "every_reading") {
    return normalize({ [key]: value })[key];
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

const linesSchema = (data) => [
  field.several("lines", "Lines at first", [
    ...LINES,
    ...data.appliances.map((entity) => [entity, data[`appliances|${entity}`] || entity]),
  ]),
  field.on("remember", "Remember what each person chooses", "Kept on their own device"),
  field.on("totals", "Show the energy beside each line"),
];

const shadingSchema = () => [
  field.on("power_cuts", "Shade power cuts", "Needs the grid's “connected” sensor or its voltage"),
  field.on("data_gaps", "Shade times without data"),
];

const zoomSchema = () => [
  field.on("slider", "Slider under the graph"),
  field.on("range_buttons", "Buttons for parts of the day"),
  field.on("pinch", "Zoom with two fingers"),
  field.pick(
    "every_reading",
    "Draw every reading",
    HOURS.map((hours) => [String(hours), hoursText(hours)]),
    "Otherwise the graph has averages of five minutes",
  ),
];
const hoursText = (hours) => {
  if (hours === 0) {
    return "Never";
  }
  return hours === 24 ? "Always" : `When ${hours} ${hours === 1 ? "hour" : "hours"} or less are shown`;
};

const pastSchema = () => [
  field.on("past_days", "Go back to other days"),
  field.on("bars", "Months and days as bars", "From the meters of the Energy dashboard"),
];

const lookSchema = () => [
  field.text("title", "Title"),
  field.on("highest", "Mark the highest point of solar"),
  field.on("sun_path", "Show the path of the sun, with sunrise and sunset"),
];

const onText = (data, names) => {
  const shown = Object.keys(names).filter((key) => data[key]);
  return shown.length ? shown.map((key) => names[key]).join(", ") : "Off";
};
const chosenText = (isChosen, text) => (isChosen ? text : "Choose a sensor");

export const SECTIONS = [
  {
    id: "solar",
    icon: "sun",
    title: "Solar",
    summary: ({ solar_power: sensors }) =>
      chosenText(sensors.length > 0, `${countText(sensors.length, "group")} of panels`),
    schema: solarFields,
  },
  {
    id: "battery",
    icon: "battery",
    title: "Battery",
    summary: (data) => chosenText(data.battery_level || data.battery_power, "Charge, power and voltage"),
    schema: batteryFields,
  },
  {
    id: "grid",
    icon: "pylon",
    title: "Grid",
    summary: (data) => chosenText(data.grid_power, "Buying and selling"),
    schema: gridFields,
  },
  {
    id: "home",
    icon: "home",
    title: "Home and appliances",
    summary: (data) => countText(data.appliances.length, "appliance"),
    schema: homeFields,
  },
  { id: "peak", icon: "bolt", title: "Peak hours", summary: peakSummary, schema: (data) => peakFields(data) },
  {
    id: "lines",
    icon: "list",
    title: "Lines",
    summary: (data) => `${countText(data.lines.length, "line")} at first`,
    schema: linesSchema,
  },
  {
    id: "shading",
    icon: "hourglass",
    title: "Shading",
    summary: (data) => onText(data, { power_cuts: "Power cuts", data_gaps: "Times without data" }),
    schema: shadingSchema,
  },
  {
    id: "zoom",
    icon: "clock",
    title: "Zoom",
    summary: (data) => onText(data, { slider: "Slider", range_buttons: "Buttons", pinch: "Two fingers" }),
    schema: zoomSchema,
  },
  {
    id: "past",
    icon: "bars",
    title: "Past days and months",
    summary: (data) => onText(data, { past_days: "Days", bars: "Bars" }),
    schema: pastSchema,
  },
  {
    id: "look",
    icon: "palette",
    title: "Look",
    summary: (data) => onText(data, { highest: "Highest point", sun_path: "Path of the sun" }),
    schema: lookSchema,
  },
];
