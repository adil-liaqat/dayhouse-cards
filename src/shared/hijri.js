// The Hijri calendar as a list of month starts, so that a corrected month moves Ramadan, Eid and every date with it.
import { english } from "../languages/index.js";
import { civilMonths, saudiMonths } from "./month-starts.js";
import { addDays, dayDiff, dayKey, keyDay } from "./time.js";

const RAMADAN = 9;
const SHAWWAL = 10;
const DHUL_HIJJAH = 12;
const EID_DAYS = 3;
const FIRST_DAY_OF_ADHA = 10;
const MAX_CORRECTION = 4; // days; anything further away is a mistake
const MARGIN = 65; // days on both sides, so every asked day lies inside a known month

export const monthName = (month, spelling, t = english) =>
  t(month === RAMADAN && spelling === "ramzan" ? "month.9.ramzan" : `month.${month}`);
export const EID = { fitr: english("eid.fitr"), adha: english("eid.adha") };

const clampDay = (day, [earliest, latest]) => {
  if (earliest && day < earliest) {
    return earliest;
  }
  return latest && day > latest ? latest : day;
};
const laterOf = (a, b) => (a && a > b ? a : b);
const earlierOf = (a, b) => (a && a < b ? a : b);

// The days on which month `index` can start, given the nearest known months: each month has 29 or 30 days
const possibleRange = (days, index, isKnown) => {
  let range = [null, null];
  for (let i = index - 1; i >= 0; i--) {
    if (isKnown(i)) {
      range = [addDays(days[i], 29 * (index - i)), addDays(days[i], 30 * (index - i))];
      break;
    }
  }
  for (let i = index + 1; i < days.length; i++) {
    if (isKnown(i)) {
      const earliest = addDays(days[i], -30 * (i - index));
      const latest = addDays(days[i], -29 * (i - index));
      return [laterOf(range[0], earliest), earlierOf(range[1], latest)];
    }
  }
  return range;
};

// Puts the known first days in their place, the most trusted set first. The other months stay as near as they can
// to where they are expected. Each set: { index of the month: day }.
const settle = (expected, ...knownSets) => {
  const days = [...expected];
  const known = new Set();
  const isKnown = (index) => known.has(index);
  for (const set of knownSets) {
    const indexes = Object.keys(set).map(Number);
    for (const index of indexes.filter((i) => !isKnown(i))) {
      days[index] = clampDay(set[index], possibleRange(days, index, isKnown));
      known.add(index);
    }
  }
  if (!known.size) {
    return days;
  }
  const first = Math.min(...known);
  for (let i = first - 1; i >= 0; i--) {
    days[i] = clampDay(days[i], [addDays(days[i + 1], -30), addDays(days[i + 1], -29)]);
  }
  for (let i = first + 1; i < days.length; i++) {
    if (!isKnown(i)) {
      days[i] = clampDay(
        days[i],
        possibleRange(days, i, (other) => other < i || isKnown(other)),
      );
    }
  }
  return days;
};

const listMonths = (method, from, to) => {
  if (method !== "calculated") {
    try {
      const months = saudiMonths(from, to);
      if (months) {
        return months;
      }
    } catch {
      // not in this browser
    }
  }
  return civilMonths(from, to);
};

// { "1448-9": "2027-02-08" } as { index of the month: day }, without days that cannot be right
const nearExpected = (list, expected, dates) => {
  const known = {};
  list.forEach(({ y, m }, index) => {
    const day = keyDay((dates || {})[`${y}-${m}`]);
    if (day && Math.abs(dayDiff(day, expected[index])) <= MAX_CORRECTION) {
      known[index] = day;
    }
  });
  return known;
};

const buildMonths = ({ method, move, answers, announced, from, to }) => {
  const list = listMonths(method, addDays(from, -MARGIN), addDays(to, MARGIN));
  const isPakistan = method === "pakistan"; // its months start a day after the Saudi ones
  const expected = list.map(({ d }) => addDays(d, (isPakistan ? 1 : 0) - move));
  const answered = nearExpected(list, expected, answers);
  const published = isPakistan ? nearExpected(list, expected, announced) : {};
  const days = settle(expected, answered, published);
  const sourceOf = (index) => {
    if (answered[index]) {
      return "answer";
    }
    return published[index] ? "announced" : "";
  };
  return list.map(({ y, m }, index) => ({
    y,
    m,
    d: days[index],
    key: `${y}-${m}`,
    moved: dayDiff(days[index], expected[index]),
    known: sourceOf(index),
  }));
};

/**
 * method: calculated | saudi | pakistan. move: days added to every date (1 turns 13 Rajab into 14 Rajab).
 * answers and announced: first days that are known, as { "1448-9": "2027-02-08" }.
 */
export const hijriCalendar = ({
  method = "calculated",
  move = 0,
  answers = {},
  announced = {},
  from,
  to,
}) => {
  const months = buildMonths({ method, move, answers, announced, from, to });

  // The Hijri date of a day: { day, month, year, length of the month, next month }
  const of = (date) => {
    const after = months.findIndex(({ d }) => d > date);
    if (after < 1) {
      return null;
    }
    const month = months[after - 1];
    const next = months[after];
    return {
      day: dayDiff(date, month.d) + 1,
      month: month.m,
      year: month.y,
      length: dayDiff(next.d, month.d),
      next,
    };
  };

  // The number of the fast, 0 outside Ramadan
  const fast = (date) => {
    const hijri = of(date);
    return hijri?.month === RAMADAN ? hijri.day : 0;
  };

  const eid = (date) => {
    const hijri = of(date);
    if (hijri?.month === SHAWWAL && hijri.day <= EID_DAYS) {
      return { id: "fitr", name: EID.fitr, day: hijri.day };
    }
    const dayOfAdha = hijri?.month === DHUL_HIJJAH ? hijri.day - FIRST_DAY_OF_ADHA + 1 : 0;
    return dayOfAdha >= 1 && dayOfAdha <= EID_DAYS ? { id: "adha", name: EID.adha, day: dayOfAdha } : null;
  };

  // On day 29, before a month that matters: the month to ask about, or the one that was answered
  const moon = (date) => {
    const hijri = of(date);
    if (hijri?.day !== 29 || ![RAMADAN, SHAWWAL, DHUL_HIJJAH].includes(hijri.next.m)) {
      return null;
    }
    const { next } = hijri;
    const wasAnswered = Boolean(keyDay((answers || {})[next.key]));
    if (next.known === "announced" && !wasAnswered) {
      return null;
    }
    return {
      key: next.key,
      month: next.m,
      before: hijri.month,
      answered: next.known === "answer" ? dayDiff(next.d, date) : 0,
      yes: dayKey(addDays(date, 1)),
      no: dayKey(addDays(date, 2)),
    };
  };

  return { months, of, fast, eid, moon };
};
