// Loads the readings of a day from Home Assistant. A day is read once; today is then kept up to date with what is
// new. Days that are no longer in the history come from the long-term statistics, as averages of an hour.
import { addDays, dayKey, MIN } from "../../shared/time.js";
import { DAY_MINUTES } from "./readings.js";

const REFRESH = 55000; // milliseconds between two updates of today
const DAYS_KEPT = 8;
const HOUR = 60;

const askHistory = (hass, ids, from, to) =>
  hass.callWS({
    type: "history/history_during_period",
    start_time: from.toISOString(),
    end_time: to.toISOString(),
    entity_ids: ids,
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });

const askHours = (hass, ids, from, to) =>
  hass.callWS({
    type: "recorder/statistics_during_period",
    start_time: from.toISOString(),
    end_time: to.toISOString(),
    statistic_ids: ids,
    period: "hour",
    types: ["mean"],
  });

const timeOf = (row) => (row.lu ?? row.lc) * 1000 || Date.parse(row.last_updated || row.last_changed);
const stateOf = (row) => row.s ?? row.state;

// { sensor: [[minute, state], …] }
const historyRows = (answer, day) =>
  Object.fromEntries(
    Object.entries(answer || {}).map(([id, rows]) => [
      id,
      rows
        .map((row) => [(timeOf(row) - day) / MIN, stateOf(row)])
        .filter(([minute]) => Number.isFinite(minute))
        .sort((a, b) => a[0] - b[0]),
    ]),
  );
const hourRows = (answer, day) =>
  Object.fromEntries(
    Object.entries(answer || {}).map(([id, hours]) => {
      const rows = hours.map(({ start, mean }) => [(new Date(start) - day) / MIN, mean]);
      const last = rows.at(-1);
      const end = last && last[0] + HOUR < DAY_MINUTES ? [[last[0] + HOUR, null]] : [];
      return [id, [...rows, ...end]];
    }),
  );
const isEmpty = (rows) => Object.values(rows).every((list) => list.length < 2);

const append = (known, fresh) => {
  const rows = { ...known };
  for (const [id, list] of Object.entries(fresh)) {
    const last = known[id]?.at(-1)?.[0] ?? -Infinity;
    rows[id] = [...(known[id] || []), ...list.filter(([minute]) => minute > last)];
  }
  return rows;
};

export class DayHistory {
  /** changed: called when something new has arrived */
  constructor(changed) {
    this.changed = changed;
    this.days = new Map();
  }

  // { status: loading | ready | failed, rows, isHourly, version }
  get(hass, ids, day) {
    const key = `${dayKey(day)}|${ids.join()}`;
    let entry = this.days.get(key);
    const wasClockSetBack = entry?.readAt > Date.now();
    if (!entry || wasClockSetBack) {
      entry = { status: "loading", rows: {}, isHourly: false, version: 0, loadedTo: null, readAt: 0 };
      this.days.set(key, entry);
      if (this.days.size > DAYS_KEPT) {
        this.days.delete(this.days.keys().next().value); // the oldest
      }
    }
    if (this._isDue(entry, day)) {
      this._load(hass, ids, day, entry);
    }
    return entry;
  }
  _isDue(entry, day) {
    const isComplete = entry.loadedTo && entry.loadedTo >= addDays(day, 1);
    const age = Date.now() - entry.readAt;
    return !entry.isAsking && !isComplete && age > REFRESH;
  }

  async _load(hass, ids, day, entry) {
    entry.isAsking = true;
    entry.readAt = Date.now();
    const now = new Date();
    const end = now < addDays(day, 1) ? now : addDays(day, 1);
    try {
      const answer = await askHistory(hass, ids, entry.loadedTo || day, end);
      entry.rows = append(entry.rows, historyRows(answer, day));
      const isPast = end < now;
      if (isPast && isEmpty(entry.rows)) {
        entry.rows = hourRows(await askHours(hass, ids, day, end), day);
        entry.isHourly = true;
      }
      entry.loadedTo = end;
      entry.status = "ready";
    } catch {
      entry.status = entry.loadedTo ? "ready" : "failed"; // what was read before stays
    }
    entry.isAsking = false;
    entry.version++;
    this.changed();
  }
}
