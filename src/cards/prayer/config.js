// Every setting of the prayer card with its default. The settings screen and the card both read this.
import { LANGUAGES } from "../../languages/index.js";
import { findSensors } from "../../shared/sensors.js";
import { asBoolean, asChoice, asInteger } from "../../shared/settings.js";
import { hhmm, parseTime } from "../../shared/time.js";

export { findSensors, TIMES } from "../../shared/sensors.js";
export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
export const NAMES = {
  fajr: "Fajr",
  sunrise: "Sunrise",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
  jummah: "Jummah",
};

export const DEFAULTS = {
  source: "auto", // auto: the Islamic Prayer Times integration · sensors: the ones in `entities`
  entities: {},
  language: "auto", // auto: that of Home Assistant · or the code of a language
  letters: "simple", // for languages with more than one kind
  clock: "auto", // auto | 12 | 24
  iqamah: false,
  // An iqamah is a time ("13:30"), or "+10" for minutes after the prayer starts
  iqamah_times: {
    fajr: "+20",
    dhuhr: "13:30",
    asr: "+15",
    maghrib: "+10",
    isha: "+15",
    jummah: "13:30",
  },
  iqamah_on_card: false, // admins change the times on the card
  month_start: "calculated", // calculated | saudi | pakistan
  move_date: 0,
  ask_moon: true,
  hijri: true,
  spelling: "ramadan", // ramadan | ramzan
  ramadan: true,
  ramadan_iqamah: { fajr: "", maghrib: "+20" }, // empty: as on a normal day
  eid_prayer: { fitr: "", adha: "" },
  skyline: true,
  end_times: true,
  no_prayer: { after_sunrise: 20, before_dhuhr: 10, before_sunset: 20 },
  look: "bar", // bar | sun | line | ring | table | sky
  title: "",
  size: "auto", // auto | compact | large
  prayer_row: true,
  progress_bar: true,
};

const CHOICES = {
  language: ["auto", ...LANGUAGES.map(({ code }) => code)],
  letters: ["simple", ...LANGUAGES.flatMap(({ letters }) => Object.keys(letters || {}))],
  source: ["auto", "sensors"],
  clock: ["auto", "12", "24"],
  month_start: ["calculated", "saudi", "pakistan"],
  spelling: ["ramadan", "ramzan"],
  look: ["bar", "sun", "line", "ring", "table", "sky"],
  size: ["auto", "compact", "large"],
};
const TIME_GROUPS = ["iqamah_times", "ramadan_iqamah", "eid_prayer"];
const MAX_NO_PRAYER = 90;

const normalizeValue = (key, value, fallback) => {
  if (CHOICES[key]) {
    return asChoice(value, CHOICES[key], fallback);
  }
  if (key === "move_date") {
    return asInteger(value, { min: -2, max: 2 }, fallback);
  }
  if (typeof fallback === "boolean") {
    return asBoolean(value, fallback);
  }
  if (typeof fallback === "object") {
    return { ...fallback, ...(value && typeof value === "object" ? value : {}) };
  }
  return value === undefined || value === null ? fallback : String(value);
};

// "13:30", "+10", or empty. YAML may give 13:30 as the number 810, and Home Assistant's field gives "13:30:00".
const normalizeIqamah = (value, fallback) => {
  if (value === "" || value === null || value === undefined) {
    return "";
  }
  if (/^\+\d{1,3}$/.test(value)) {
    return value;
  }
  const minutes = typeof value === "number" ? value : parseTime(value);
  const isTime = Number.isInteger(minutes) && minutes >= 0 && minutes < 1440;
  return isTime ? hhmm(minutes) : fallback;
};

export const normalize = (raw) => {
  const config = {};
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    config[key] = normalizeValue(key, (raw || {})[key], fallback);
  }
  for (const group of TIME_GROUPS) {
    for (const [key, fallback] of Object.entries(DEFAULTS[group])) {
      config[group][key] = normalizeIqamah(config[group][key], fallback);
    }
  }
  for (const [key, fallback] of Object.entries(DEFAULTS.no_prayer)) {
    config.no_prayer[key] = asInteger(config.no_prayer[key], { min: 0, max: MAX_NO_PRAYER }, fallback);
  }
  return config;
};

export const sensorsOf = (config, hass) => (config.source === "auto" ? findSensors(hass) : config.entities);
