// A small stand-in for Home Assistant: sensors, calendars, and values shared by the house.
import { RealDate } from "./clock.js";
import { prayerTimes, sampleEvents, samplePlace } from "./sample-calendar.js";
import { ENERGY_PREFERENCES, energyStates, MOMENTS } from "./sample-energy.js";
import { sampleHistory, sampleStatistics } from "./sample-history.js";

const PRAYERS = "islamic_prayer_times";
const CALENDARS = ["holidays", "family", "work", "birthdays", "school"];

// Things that can go wrong, for the tests
export const faults = {
  cannotSave: false,
  isOldVersion: false,
  calendarsFail: false,
  historyFails: false,
  noMeters: false,
};
export const calls = { calendar: 0, history: [] };

// ---- values shared by the house ----
export const stored = {};
const subscribers = [];
const tellSubscribers = (key) =>
  subscribers
    .filter((subscriber) => subscriber.key === key)
    .forEach(({ callback }) => callback({ value: stored[key] ?? null }));

const connection = {
  subscribeMessage: async (callback, { type, key }) => {
    if (type.includes("system") && faults.isOldVersion) {
      throw new Error("Unknown command");
    }
    const subscriber = { key, callback };
    subscribers.push(subscriber);
    callback({ value: stored[key] ?? null });
    return () => subscribers.splice(subscribers.indexOf(subscriber), 1);
  },
};

// The dashboard that is open, for cards that look for another card on it
export const dashboard = { views: [] };

const answers = {
  "energy/get_prefs": () => (faults.noMeters ? { energy_sources: [] } : ENERGY_PREFERENCES),
  "lovelace/config": () => dashboard,
  "history/history_during_period": (message) => {
    calls.history.push(message);
    return sampleHistory(message);
  },
  "recorder/statistics_during_period": sampleStatistics,
};

const callWS = async (message) => {
  const { type, key, value } = message;
  if (type in answers) {
    if (faults.historyFails && /history|statistics/.test(type)) {
      throw new Error("The database does not answer");
    }
    return answers[type](message);
  }
  if (faults.cannotSave) {
    throw new Error("Unauthorized");
  }
  if (/^frontend\/set_(system|user)_data$/.test(type)) {
    stored[key] = JSON.parse(JSON.stringify(value));
    setTimeout(() => tellSubscribers(key));
  }
  return null;
};

const callApi = async (method, path) => {
  calls.calendar++;
  if (faults.calendarsFail) {
    throw new Error("The calendar does not answer");
  }
  const [, calendar, from, to] = /^calendars\/calendar\.(\w+)\?start=(.+)&end=(.+)$/.exec(path);
  const [start, end] = [from, to].map((text) => new RealDate(decodeURIComponent(text)));
  return sampleEvents(calendar, start, end);
};

// ---- sensors ----
const prayerSensors = (now, times, missing) => {
  const found = Object.entries(times).filter(([prayer]) => !missing.includes(prayer));
  return found.map(([prayer, minutes]) => {
    const id = `sensor.${PRAYERS}_${prayer}_${prayer === "sunrise" ? "time" : "prayer"}`;
    const date = new RealDate(now.getFullYear(), now.getMonth(), now.getDate(), 0, minutes);
    const state = {
      state: date.toISOString(),
      attributes: { friendly_name: `Islamic Prayer Times ${prayer}` },
    };
    return { id, state, entry: { platform: PRAYERS, translation_key: prayer } };
  });
};
const calendarStates = (missing) =>
  Object.fromEntries(
    CALENDARS.filter((name) => !missing.includes(name)).map((name) => [
      `calendar.${name}`,
      {
        state: "off",
        last_updated: "1",
        attributes: { friendly_name: name[0].toUpperCase() + name.slice(1) },
      },
    ]),
  );

/**
 * missing: prayers and calendars that are not there. admin, clock ("12" or "24"), moment of the energy sensors
 * (see sample-energy.js), hasPlace: whether Home Assistant knows where the home is.
 */
export const makeHass = ({
  missing = [],
  admin = true,
  clock = "12",
  moment = "sunny",
  hasPlace = true,
} = {}) => {
  const now = new Date();
  const times = prayerTimes(now);
  const prayers = prayerSensors(now, times, missing);
  const states = {
    ...Object.fromEntries(prayers.map(({ id, state }) => [id, state])),
    ...calendarStates(missing),
    ...energyStates(typeof moment === "string" ? MOMENTS[moment] : moment),
  };
  for (const [id, state] of Object.entries(states)) {
    state.entity_id = id;
    state.last_changed = new RealDate(now - 40 * 60000).toISOString();
  }
  return {
    states,
    entities: Object.fromEntries(prayers.map(({ id, entry }) => [id, { entity_id: id, ...entry }])),
    user: { is_admin: admin },
    language: "en",
    locale: { language: "en", time_format: clock },
    config: hasPlace ? samplePlace(now, times) : {},
    connection,
    callWS,
    callApi,
  };
};
