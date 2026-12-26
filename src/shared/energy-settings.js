// The settings that the energy house and the energy graph share.
import { asInteger, asList } from "./settings.js";
import { isBetween, hhmm, minutesOf, minutesUntil, parseTime } from "./time.js";
import { readState } from "./power.js";

const ENTITY_ID = /^[a-z_]+\.[a-z0-9_]+$/;
const PEAK_NOTICE = 30; // minutes before the peak hours
export const PEAK_TIMES = ["peak_start", "peak_end"];

// Settings with the same name and meaning on both cards, so one card can take them from the other
export const SHARED_SETTINGS = {
  solar_power: [], // one sensor for each group of panels
  battery_level: "",
  battery_power: "",
  battery_invert: false, // false: a plus number means the battery is in use
  battery_voltage: "",
  grid_power: "",
  grid_invert: false, // false: a plus number means buying
  grid_voltage: "",
  grid_connected: "", // off during a power cut
  home_power: "", // empty: worked out from the other three
  appliances: [], // "sensor.pump_power" or { entity, name }
  peak: false,
  peak_start: "17:00", // a time, or a helper that holds one
  peak_end: "21:00",
};

export const isEntity = (value) => ENTITY_ID.test(value);
export const asEntity = (value) => (isEntity(value) ? value : "");
export const asEntities = (value) => asList(value).filter(isEntity);

// "sensor.a" or { entity, name } as { entity, name }
export const asNamedEntities = (value) =>
  asList(value)
    .map((item) => (typeof item === "string" ? { entity: item } : item))
    .filter((item) => isEntity(item?.entity))
    .map(({ entity, name }) => ({ entity, name: typeof name === "string" ? name : "" }));

// A time as "17:00", or the id of a helper
export const asPeakTime = (value, fallback) => {
  if (isEntity(value)) {
    return value;
  }
  // YAML may read 17:00 as a number of minutes
  const minutes = typeof value === "number" ? value : parseTime(value);
  const isTime = asInteger(minutes, { min: 0, max: 1439 }, null) === minutes && minutes !== null;
  return isTime ? hhmm(minutes) : fallback;
};

const minutesFrom = (hass, setting) =>
  parseTime(isEntity(setting) ? readState(hass, setting)?.state : setting);

// The peak hours as { start, end } in minutes, or null
export const peakHours = (config, hass) => {
  const start = minutesFrom(hass, config.peak_start);
  const end = minutesFrom(hass, config.peak_end);
  const isKnown = config.peak && start !== null && end !== null && start !== end;
  return isKnown ? { start, end } : null;
};

// { start, end, isNow, isSoon, minutes: until the peak starts, or ends when it is now }
export const readPeak = (config, hass, now) => {
  const hours = peakHours(config, hass);
  if (!hours) {
    return null;
  }
  const minute = minutesOf(now);
  const isNow = isBetween(minute, hours.start, hours.end);
  const minutes = minutesUntil(minute, isNow ? hours.end : hours.start);
  return { ...hours, isNow, isSoon: !isNow && minutes <= PEAK_NOTICE, minutes };
};

// ---- the settings screen: a list of named entities is a list of ids, with one flat field for each name ----
export const nameField = (list, entity) => `${list}|${entity}`;

export const namedToForm = (list, items) => ({
  [list]: items.map(({ entity }) => entity),
  ...Object.fromEntries(items.map(({ entity, name }) => [nameField(list, entity), name])),
});

export const namedFromForm = (list, data) =>
  asList(data[list])
    .filter(Boolean)
    .map((entity) => {
      const name = (data[nameField(list, entity)] || "").trim();
      return name ? { entity, name } : entity;
    });

// Each peak time has two fields: a time, and a sensor that wins when one is chosen
export const sensorField = (key) => `${key}_sensor`;

export const peakTimesToForm = (config) =>
  Object.fromEntries(
    PEAK_TIMES.flatMap((key) => {
      const value = config[key];
      const isSensor = isEntity(value);
      return [
        [key, `${isSensor ? SHARED_SETTINGS[key] : value}:00`],
        [sensorField(key), isSensor ? value : ""],
      ];
    }),
  );

export const peakTimeFromForm = (key, data) =>
  asPeakTime(data[sensorField(key)] || data[key], SHARED_SETTINGS[key]);
