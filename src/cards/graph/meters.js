// Energy of days and months, from the long-term statistics of the meters in the Energy dashboard.
// Without them, solar and home come from the average power of their sensors.
import { readMeters } from "../../shared/energy-dashboard.js";
import { addDays, dayKey, firstOfMonth } from "../../shared/time.js";

const HOUR = 3600000;
const KEEP = 5 * 60000;

const askStatistics = (hass, ids, { from, to, period, type }) =>
  hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: from.toISOString(),
    end_time: to.toISOString(),
    statistic_ids: ids,
    period,
    types: [type],
    units: { energy: "kWh", power: "kW" },
  });

// The days of a month, or the twelve months up to one, as [{ from, to }]
export const barPeriods = (level, date) => {
  if (level === "year") {
    return Array.from({ length: 12 }, (_, index) => ({
      from: firstOfMonth(date, index - 11),
      to: firstOfMonth(date, index - 10),
    }));
  }
  const first = firstOfMonth(date);
  const count = Math.round((firstOfMonth(date, 1) - first) / (24 * HOUR));
  return Array.from({ length: count }, (_, index) => ({
    from: addDays(first, index),
    to: addDays(first, index + 1),
  }));
};

// { "2026-12-01": value } summed over several statistics; empty when none of them has values
const sumByStart = (answer, ids, read) => {
  const sums = {};
  for (const id of ids) {
    for (const row of answer?.[id] || []) {
      const value = read(row);
      if (Number.isFinite(value)) {
        const key = dayKey(new Date(row.start));
        sums[key] = (sums[key] || 0) + value;
      }
    }
  }
  return sums;
};

const fromMeters = async (hass, meters, range) => {
  const ids = [...new Set(Object.values(meters).flat())];
  if (!ids.length) {
    return null;
  }
  const answer = await askStatistics(hass, ids, { ...range, type: "change" });
  const read = (name) => sumByStart(answer, meters[name], ({ change }) => Math.max(0, change ?? NaN));
  const [solar, bought, sold, fromBattery, toBattery] = [
    "solar",
    "bought",
    "sold",
    "fromBattery",
    "toBattery",
  ].map(read);
  return (key) => {
    const isKnown = [solar, bought, sold].some((values) => key in values);
    if (!isKnown) {
      return {};
    }
    const at = (values) => values[key] || 0;
    const home = at(solar) + at(bought) + at(fromBattery) - at(sold) - at(toBattery);
    return { solar: solar[key], home: Math.max(0, home), bought: bought[key], sold: sold[key] };
  };
};

const fromPower = async (hass, config, range) => {
  const home = config.home_power ? [config.home_power] : [];
  const ids = [...config.solar_power, ...home];
  const answer = ids.length ? await askStatistics(hass, ids, { ...range, type: "mean" }) : {};
  const energy = ({ mean, start, end }) => (mean * (new Date(end) - new Date(start))) / HOUR;
  const solar = sumByStart(answer, config.solar_power, energy);
  const used = sumByStart(answer, home, energy);
  return (key) => ({ solar: solar[key], home: used[key] });
};

export class BarStore {
  /** changed: called when bars have arrived */
  constructor(changed) {
    this.changed = changed;
    this.kept = new Map();
  }

  // { status: loading | ready | failed, bars: [{ from, to, solar, home, bought, sold }] }. level: month | year.
  get(hass, config, level, date) {
    const key = `${level}|${dayKey(date)}`;
    const known = this.kept.get(key);
    const isFresh = known && Date.now() - known.at < KEEP && Date.now() >= known.at;
    if (isFresh || known?.isAsking) {
      return known;
    }
    const entry = {
      status: known?.status || "loading",
      bars: known?.bars || [],
      at: Date.now(),
      isAsking: true,
    };
    this.kept.set(key, entry);
    this._load(hass, config, { level, date, entry });
    return entry;
  }
  async _load(hass, config, { level, date, entry }) {
    const periods = barPeriods(level, date);
    const range = {
      from: periods[0].from,
      to: periods.at(-1).to,
      period: level === "year" ? "month" : "day",
    };
    try {
      const meters = await readMeters(hass);
      const valuesAt = (await fromMeters(hass, meters, range)) || (await fromPower(hass, config, range));
      entry.bars = periods.map(({ from, to }) => ({ from, to, ...valuesAt(dayKey(from)) }));
      entry.status = "ready";
    } catch {
      entry.status = entry.bars.length ? "ready" : "failed";
    }
    entry.isAsking = false;
    this.changed();
  }
}
