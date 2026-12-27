// What the calendar shows for a month. No drawing here.
import { EID, monthName } from "../../shared/hijri.js";
import { moonWords } from "../../shared/moon.js";
import { addDays, dayDiff, firstOfMonth } from "../../shared/time.js";
import { EID_COLOR, FAST, HOLIDAY, TODAY } from "./colors.js";
import { byTime } from "./events.js";
import { monthLines } from "./lines.js";
import { fastBands, gridOf, hijriTitle, monthDays, nameMarks, weekendColumns } from "./month.js";

const RAMADAN = 9;
const EID_DAYS = 3;
const EID_NAME = /\beid\b|\bfitr\b|\bfitar\b|\badha\b|\bazha\b|\bbakr/i;
const EIDS = [
  { id: "fitr", month: 10, dayOffset: 0 },
  { id: "adha", month: 12, dayOffset: 9 },
];

// Adds the Eids of the Hijri calendar. They take the place of the guess of a holiday calendar.
export const withEids = (events, calendar, from, to, isWanted) => {
  if (!isWanted) {
    return events;
  }
  const eids = [];
  for (const { id, month, dayOffset } of EIDS) {
    for (const { m, d, known } of calendar.months) {
      const a = addDays(d, dayOffset);
      const b = addDays(a, EID_DAYS);
      if (m === month && a < to && b > from) {
        eids.push({ cal: "", eid: id, name: EID[id], a, b, start: null, known: Boolean(known) });
      }
    }
  }
  const isGuess = (event) =>
    EID_NAME.test(event.name) && eids.some((eid) => Math.abs(dayDiff(event.a, eid.a)) <= 5);
  return [...events.filter((event) => !isGuess(event)), ...eids].sort(byTime);
};

// What the colours mean, as [name, colour, how an event is drawn]
const colorGuide = ({ config }, days) => {
  const has = (kind) => days.some((day) => day.kind.startsWith(kind));
  const eid = days.some((day) => day.kind === "eid adha") ? "adha" : "fitr";
  const showsHoliday = config.holidays && (has("hol") || !(has("fast") || has("eid")));
  const mark = config.event_style === "bars" ? "bar" : "dot";
  return [
    ["Today", TODAY],
    has("fast") && [monthName(RAMADAN, config.spelling), FAST],
    has("eid") && ["Eid", EID_COLOR[eid]],
    showsHoliday && ["Holiday", HOLIDAY],
    ...config.calendars.map(({ label, name, entity, color }) => [label || name || entity, color, mark]),
  ].filter(Boolean);
};

// On the evening when the moon matters: the question, or its answer
export const moonQuestion = ({ config, calendar, today }, isEvening) => {
  const isWanted = config.ask_moon && (config.hijri || config.ramadan) && isEvening;
  const moon = isWanted ? calendar.moon(today) : null;
  return moon && { ...moon, ...moonWords(moon, config.spelling) };
};

/**
 * month: the first day of the shown month. first: the first day of the week, 0 for Sunday.
 * text(date, options): a date in the user's language. evening: whether it is after Maghrib.
 */
export const calendarModel = ({ admin = false, evening = false, ...input }) => {
  const { config, today, month, first, text } = input;
  const situation = { ...input, current: firstOfMonth(today) };
  const { cells, length } = gridOf(month, first);
  const days = monthDays(situation);
  const moon = moonQuestion(situation, evening);
  return {
    title: text(month, { month: "long", year: "numeric" }),
    hijri: hijriTitle(situation, length),
    days,
    weeks: cells / 7,
    weekend: weekendColumns(situation),
    names: nameMarks(situation),
    fastBands: config.ramadan_style === "band" ? fastBands(days) : [],
    lines: monthLines(situation, length),
    rows: config.upcoming ? config.upcoming_count : 0,
    guide: config.color_guide ? colorGuide(situation, days) : null,
    away: Number(month) !== Number(situation.current),
    back: config.older_months || month > situation.current,
    moon: moon && !moon.answered && admin ? moon : null,
    said: moon?.answered ? { text: moon.text, short: moon.short, change: admin } : null,
  };
};
