// Events from Home Assistant's calendars, as whole days: { cal, name, a, b, start, end }.
// a: the first day, b: the day after the last one, start and end: the times, or null for all-day events.
import { addDays, dayKey, keyDay, midnight, MIN } from "../../shared/time.js";

const KEEP = 15 * MIN;
const AFTER_CHANGE = 5000; // milliseconds; a calendar that changes is not asked again at once
const MAX_KEPT = 60;

// { date: "2026-12-25" } for all-day events, { dateTime: "…" } for the others
const readMoment = (value) => {
  if (value?.date) {
    return { date: keyDay(value.date), isAllDay: true };
  }
  const date = new Date(value?.dateTime ?? NaN);
  return { date: Number.isNaN(Number(date)) ? null : date, isAllDay: false };
};

const readEvent = (event, cal) => {
  const start = readMoment(event?.start);
  const end = readMoment(event?.end);
  if (!start.date) {
    return null;
  }
  const first = midnight(start.date);
  const hasLength = end.date && end.date > start.date;
  const last = hasLength ? midnight(new Date(end.date - 1)) : first; // the end is not part of the event
  return {
    cal,
    name: String(event.summary || "").trim() || "Event",
    a: first,
    b: addDays(last, 1),
    start: start.isAllDay ? null : start.date,
    end: start.isAllDay || !hasLength ? null : end.date,
  };
};

export const byTime = (x, y) => x.a - y.a || (x.start || 0) - (y.start || 0);

// "Eid Holiday (Day 2)" and "Eid Holiday (Day 1)" are the same holiday
const holidayKey = (name) =>
  name
    .toLowerCase()
    .replace(/\(.*?\)|holidays?|\bday\s*\d\b|\d+(st|nd|rd|th)?/g, "")
    .replace(/[^\p{L}]+/gu, " ")
    .trim();

// A holiday given as one event for each day becomes one
const mergeDays = (events) => {
  const merged = [];
  for (const event of events) {
    const same = merged.find(
      (known) =>
        holidayKey(known.name) === holidayKey(event.name) && event.a <= known.b && event.b >= known.a,
    );
    if (!same) {
      merged.push({ ...event });
    } else if (event.b > same.b) {
      same.b = event.b;
    }
  }
  return merged;
};

export const readEvents = (raw, cal, areHolidays) => {
  const list = Array.isArray(raw) ? raw : [];
  const events = list
    .map((event) => readEvent(event, cal))
    .filter(Boolean)
    .sort((x, y) => byTime(x, y) || x.name.localeCompare(y.name));
  return areHolidays ? mergeDays(events) : events;
};

// Asks the calendars for events and keeps the answers for a while. changed: called when there is something new.
export class EventStore {
  constructor(changed) {
    this.changed = changed;
    this.kept = new Map();
  }

  // The events known now. Asks again in the background when they are old or the calendar has changed.
  get(hass, { cal, from, to, areHolidays }) {
    const key = [cal, dayKey(from), dayKey(to)].join("|");
    const version = hass.states[cal]?.last_updated || "";
    const known = this.kept.get(key);
    if (!known || this._isOld(known, version)) {
      const entry = { at: Date.now(), version, isAsking: true, events: known?.events || [] };
      this.kept.set(key, entry);
      this._ask(hass, entry, { cal, from, to, areHolidays, isFirst: !known });
      return entry.events;
    }
    return known.events;
  }
  _isOld(entry, version) {
    const age = Date.now() - entry.at;
    const hasChanged = entry.version !== version && age > AFTER_CHANGE;
    return !entry.isAsking && (age < 0 || age > KEEP || hasChanged);
  }
  async _ask(hass, entry, { cal, from, to, areHolidays, isFirst }) {
    const before = JSON.stringify(entry.events);
    const range = `start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`;
    try {
      const raw = await hass.callApi("GET", `calendars/${cal}?${range}`);
      entry.events = readEvents(raw, cal, areHolidays);
    } catch {
      // the calendar does not answer: what was known stays
    }
    entry.isAsking = false;
    if (this.kept.size > MAX_KEPT) {
      this.kept.delete(this.kept.keys().next().value); // the oldest
    }
    if (isFirst || JSON.stringify(entry.events) !== before) {
      this.changed();
    }
  }
}
