// Every setting of the energy graph with its default.
import {
  asEntities,
  asEntity,
  asNamedEntities,
  asPeakTime,
  isEntity,
  PEAK_TIMES,
  SHARED_SETTINGS,
} from "../../shared/energy-settings.js";
import { asBoolean, asInteger, asList } from "../../shared/settings.js";

export const DEFAULTS = {
  ...SHARED_SETTINGS,
  lines: ["solar", "home"], // shown at first; an appliance is named by its sensor
  remember: true, // each person's choice of lines, on their device
  power_cuts: true, // shading
  data_gaps: true,
  slider: true, // zoom
  range_buttons: true,
  pinch: true,
  every_reading: 3, // hours; zoomed in this far, every reading is drawn instead of averages. 0: never
  past_days: true,
  bars: true, // days and months as bars
  title: "Today",
  highest: true,
  sun_path: false,
  totals: true,
};

export const LINE_IDS = ["solar", "home", "battery", "grid", "level", "voltage", "grid_voltage"];
const DAY_HOURS = { min: 0, max: 24 };

const normalizeValue = (key, value, fallback) => {
  if (key === "appliances") {
    return asNamedEntities(value);
  }
  if (key === "lines") {
    return value === undefined
      ? fallback
      : asList(value).filter((id) => LINE_IDS.includes(id) || isEntity(id));
  }
  if (PEAK_TIMES.includes(key)) {
    return asPeakTime(value, fallback);
  }
  if (key === "title") {
    return value === undefined || value === null ? fallback : String(value);
  }
  if (key === "every_reading") {
    return asInteger(value, DAY_HOURS, fallback);
  }
  if (typeof fallback === "boolean") {
    return asBoolean(value, fallback);
  }
  return Array.isArray(fallback) ? asEntities(value) : asEntity(value);
};

export const normalize = (raw) =>
  Object.fromEntries(
    Object.entries(DEFAULTS).map(([key, fallback]) => [key, normalizeValue(key, raw?.[key], fallback)]),
  );
