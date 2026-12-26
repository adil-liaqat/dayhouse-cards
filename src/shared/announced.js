// First days of Hijri months as announced in Pakistan, from three independent public projects (not official).
// Used only when a person chooses "Pakistan announcements". Only dates are read, and nothing about the user is sent.
import { addDays, dayDiff, keyDay, midnight, MIN } from "./time.js";

const STORAGE_KEY = "dayhouse-cards-announced";
const TIMEOUT = 15000;
const CHECK_AGAIN = 360 * MIN;
const CHECK_SOON = 30 * MIN; // around a new moon, or after no site answered

// { "1448-09-01": { date } } as { "1448-9": date }
const byMonth = (overrides) => {
  const dates = {};
  for (const [key, value] of Object.entries(overrides || {})) {
    const match = /^(\d{4})-(\d{2})-01$/.exec(key);
    if (match && value) {
      dates[`${Number(match[1])}-${Number(match[2])}`] = value.date;
    }
  }
  return dates;
};

const verifiedMonths = (file) => {
  const verified = (file?.months || []).filter((month) => month?.status === "verified");
  return Object.fromEntries(
    verified.map((month) => [
      `${Number(file.hijri_year)}-${Number(month.month)}`,
      month.gregorian_start_date,
    ]),
  );
};

export const SOURCES = [
  {
    id: "data",
    urls: () => ["https://raw.githubusercontent.com/pakistan-data/hijri/main/internal/data/overrides.json"],
    read: byMonth,
  },
  {
    id: "pak",
    urls: (years) => years.map((year) => `https://legerise.github.io/pak-hijri/data/${year}.json`),
    read: verifiedMonths,
  },
  {
    id: "api",
    urls: () => ["https://pakistan-hijri.github.io/hijri-api/hijri/overrides.json"],
    read: (file) => byMonth(file?.months),
  },
];

const isPlausible = (date, expected, today) => {
  const day = keyDay(date);
  return day && Math.abs(dayDiff(day, expected)) <= 2 && dayDiff(day, today) <= 2;
};

// The date most sources share. A tie, or a date that cannot be right, gives nothing.
export const agree = (saved, months, today) => {
  const agreed = {};
  for (const { y, m, d } of months) {
    const key = `${y}-${m}`;
    const votes = {};
    for (const { id } of SOURCES) {
      const date = saved?.[id]?.[key];
      if (isPlausible(date, d, today)) {
        votes[date] = (votes[date] || 0) + 1;
      }
    }
    const [first, second] = Object.entries(votes).sort((a, b) => b[1] - a[1]);
    if (first && (!second || first[1] > second[1])) {
      agreed[key] = first[0];
    }
  }
  return agreed;
};

const readJson = async (url) => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-cache",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (response.status === 404) {
    return null; // a year that is not there yet
  }
  if (!response.ok) {
    throw new Error(String(response.status));
  }
  return response.json();
};

// All dates of a source, or null when it does not answer
const readSource = async (source, years) => {
  try {
    const files = await Promise.all(source.urls(years).map(readJson));
    const dates = Object.assign({}, ...files.filter(Boolean).map(source.read));
    const oldest = Math.min(...years) - 1;
    return Object.fromEntries(
      Object.entries(dates).filter(([month, date]) => keyDay(date) && parseInt(month, 10) >= oldest),
    );
  } catch {
    return null;
  }
};

let saved = null; // { at: when it was read, failed, data: {}, pak: {}, api: {} }
let isReading = false;

const loadSaved = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};
const keep = (dates) => {
  saved = dates;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dates));
  } catch {
    // storage is off: the dates are read again next time
  }
};

const isMoonNight = (months, now) => {
  const isEvening = now.getHours() >= 18 || now.getHours() < 9;
  const today = midnight(now);
  return isEvening && months.some(({ d }) => dayDiff(d, today) >= -1 && dayDiff(d, today) <= 2);
};
const isDue = (months, now) => {
  const age = now - (saved.at || 0);
  return age < 0 || age >= (saved.failed || isMoonNight(months, now) ? CHECK_SOON : CHECK_AGAIN);
};

const readAll = async (months, now) => {
  const today = midnight(now);
  const recent = months.filter(({ d }) => d <= addDays(today, 3) && d >= addDays(today, -400));
  const years = [...new Set(recent.map(({ y }) => y))];
  const results = await Promise.all(SOURCES.map((source) => readSource(source, years)));
  const dates = { at: Number(now), failed: results.every((result) => !result) };
  SOURCES.forEach(({ id }, index) => {
    const isEmpty = !Object.keys(results[index] || {}).length;
    dates[id] = isEmpty ? saved[id] || {} : results[index]; // a source that does not answer keeps its dates
  });
  return dates;
};

// Gives what is saved in this browser, and looks again a few times a day. months: expected starts.
// changed: called when there is something new.
export const announced = (months, now, changed) => {
  saved = saved || loadSaved();
  if (!isReading && isDue(months, now)) {
    isReading = true;
    const datesOnly = () => JSON.stringify(SOURCES.map(({ id }) => saved[id] || {}));
    const before = datesOnly();
    readAll(months, now)
      .then(keep)
      .finally(() => {
        isReading = false;
        if (datesOnly() !== before) {
          changed();
        }
      });
  }
  return agree(saved, months, midnight(now));
};
