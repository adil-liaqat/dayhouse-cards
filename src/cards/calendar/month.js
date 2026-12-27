// The days of a month: which weeks are shown, and what is on each day.
import { monthName } from "../../shared/hijri.js";
import { addDays, dayDiff, dayKey } from "../../shared/time.js";
import { eventColor } from "./colors.js";
import { DAYS } from "./config.js";

const RAMADAN = 9;
const MAX_DOTS = 3;
const MAX_PIECES = 5; // of a bar
const WEEK = 7;
const SHORT_MONTHS = [
  "Muhr",
  "Safr",
  "Rabi",
  "Rabi",
  "Jumd",
  "Jumd",
  "Rajb",
  "Shab",
  "Ramd",
  "Shaw",
  "Qadh",
  "Hijj",
];

export const fastWord = (config) => (config.spelling === "ramzan" ? "Roza" : "Fast");
const shortMonth = (month, spelling) =>
  month === RAMADAN && spelling === "ramzan" ? "Ramz" : SHORT_MONTHS[month - 1];

// Whole weeks around the month. first: the first day of the week, 0 for Sunday.
export const gridOf = (month, first) => {
  const lead = (month.getDay() - first + 7) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return { from: addDays(month, -lead), cells: Math.ceil((lead + length) / 7) * 7, length };
};

export const kindOf = ({ eid, fast, isHoliday }) => {
  if (eid) {
    return eid.id === "adha" ? "eid adha" : "eid";
  }
  if (fast) {
    return "fast";
  }
  return isHoliday ? "hol" : "";
};

export const dayLabel = (date, { hijri, eid, fast, events }, { config, text }) =>
  [
    text(date, { weekday: "long", day: "numeric", month: "long" }),
    hijri && `${hijri.day} ${monthName(hijri.month, config.spelling)}`,
    eid ? eid.name : fast && `${fastWord(config).toLowerCase()} ${fast}`,
    ...events.filter((event) => !event.eid).map((event) => event.name),
  ]
    .filter(Boolean)
    .join(", ");

const dotsOf = (events, config) => {
  const colors = events
    .filter((event) => !event.eid && event.cal !== config.holidays)
    .map((event) => eventColor(event, config));
  return [...new Set(colors.filter(Boolean))].slice(0, MAX_DOTS);
};

// A bar has a piece for every event, also for a holiday. Eid has a colour of its own.
const piecesOf = (events, config) =>
  events
    .filter((event) => !event.eid)
    .map((event) => eventColor(event, config))
    .filter(Boolean)
    .slice(0, MAX_PIECES);

const emptyDay = { hijri: null, eid: null, fast: 0, events: [] };
export const contentOf = (date, { config, calendar, events }) => ({
  hijri: config.hijri ? calendar.of(date) : null,
  eid: config.ramadan ? calendar.eid(date) : null,
  fast: config.ramadan ? calendar.fast(date) : 0,
  events: events.filter((event) => event.a <= date && event.b > date),
});

export const isWeekend = (date, config) => config.weekend.includes(DAYS[date.getDay()]);

// The columns of the highlighted weekend, counted from 0. first: the first day of the week, 0 for Sunday.
export const weekendColumns = ({ config, first }) =>
  config.highlight_weekend
    ? DAYS.map((_, column) => column).filter((column) => config.weekend.includes(DAYS[(first + column) % 7]))
    : [];

// The names above the columns: which is that of today, in the month of today only, and which are of a grey weekend
export const nameMarks = ({ config, first, today, month, current }) =>
  DAYS.map((_, column) => {
    const day = (first + column) % 7;
    return {
      isToday: Number(month) === Number(current) && today.getDay() === day,
      isSoft: config.soft_weekend && config.weekend.includes(DAYS[day]),
    };
  });

// [5, 6] is one band of two columns, [0, 6] are two bands
export const bandsOf = (columns) => {
  const bands = [];
  for (const column of columns) {
    const last = bands.at(-1);
    if (last && last.from + last.length === column) {
      last.length += 1;
    } else {
      bands.push({ from: column, length: 1 });
    }
  }
  return bands;
};

const dayModel = (date, situation) => {
  const { config, today, month } = situation;
  const isOutside = date.getMonth() !== month.getMonth();
  const content = isOutside ? emptyDay : contentOf(date, situation);
  const { hijri, eid, fast, events } = content;
  const isHoliday = Boolean(config.holidays) && events.some((event) => event.cal === config.holidays);
  const isFirst = hijri?.day === 1;
  return {
    key: dayKey(date),
    date: date.getDate(),
    out: isOutside,
    today: dayDiff(date, today) === 0,
    isSoft: isWeekend(date, config) && (config.soft_weekend || !config.highlight_weekend),
    hijri: hijri && (isFirst ? shortMonth(hijri.month, config.spelling) : String(hijri.day)),
    firstOf: isFirst,
    kind: kindOf({ eid, fast, isHoliday }),
    fast,
    isLastFast: Boolean(fast) && !situation.calendar.fast(addDays(date, 1)),
    dots: config.event_style === "dots" ? dotsOf(events, config) : [],
    pieces: config.event_style === "bars" ? piecesOf(events, config) : [],
    label: dayLabel(date, content, situation),
  };
};

export const monthDays = (situation) => {
  const { from, cells } = gridOf(situation.month, situation.first);
  return Array.from({ length: cells }, (_, index) => dayModel(addDays(from, index), situation));
};

// Ramadan as a band in every week: [{ week, from, length, isStart, isEnd }], counted from 0
export const fastBands = (days) => {
  const weeks = Array.from({ length: days.length / WEEK }, (_, week) =>
    days.slice(week * WEEK, (week + 1) * WEEK),
  );
  return weeks
    .map((week, index) => {
      const fasts = week.filter((day) => day.fast);
      return {
        week: index,
        from: week.indexOf(fasts[0]),
        length: fasts.length,
        isStart: fasts[0]?.fast === 1,
        isEnd: Boolean(fasts.at(-1)?.isLastFast),
      };
    })
    .filter(({ length }) => length);
};

// "Jumada II, Rajab 1448", and without the year for narrow cards
export const hijriTitle = ({ config, calendar, month }, length) => {
  const first = calendar.of(month);
  const last = calendar.of(addDays(month, length - 1));
  if (!config.hijri || !first || !last) {
    return null;
  }
  const name = (hijri) => monthName(hijri.month, config.spelling);
  if (first.month === last.month) {
    return { text: `${name(first)} ${first.year}`, short: name(first) };
  }
  const [a, b] = [first, last].map((hijri) => name(hijri).replace("Dhul ", ""));
  const firstYear = first.year === last.year ? "" : ` ${first.year}`;
  return { text: `${a}${firstYear}, ${b} ${last.year}`, short: `${a}, ${b}` };
};
