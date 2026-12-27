// What is planned on one day, for the week and the day.
import { addDays, dayDiff, dayKey, minutesOf } from "../../shared/time.js";
import { eventColor } from "./colors.js";
import { contentOf, dayLabel, isWeekend, kindOf } from "./month.js";

const DAY_MINUTES = 1440;
const SHORTEST = 20; // minutes; a shorter event is drawn like this

// The part of an event on this day, in minutes; null when it takes the whole day
const partOf = (event, date) => {
  if (!event.start) {
    return null;
  }
  const isRest = event.a < date;
  const from = isRest ? 0 : minutesOf(event.start);
  const endsLater = dayDiff(event.b, date) > 1 || event.end >= addDays(date, 1);
  const end = event.end ? minutesOf(event.end) : from;
  const to = endsLater ? DAY_MINUTES : Math.min(DAY_MINUTES, Math.max(end, from + SHORTEST));
  return to - from >= DAY_MINUTES ? null : { from, to, isRest };
};

/**
 * { key, date, weekday, hijri, isToday, isPast, isWeekend: highlighted, kind, fast,
 *   times: Sehri and Iftar, label, allDay: [{ name, color, cal }], timed: [{ …, from, to: in minutes, isRest: it began the day before }] }
 */
export const dayPlan = (date, situation) => {
  const { config, today, text, fastTimes } = situation;
  const content = contentOf(date, situation);
  const { hijri, eid, fast, events } = content;
  const isHoliday = Boolean(config.holidays) && events.some(({ cal }) => cal === config.holidays);
  const parts = events.map((event) => ({
    name: event.name,
    cal: event.cal,
    color: eventColor(event, config),
    ...partOf(event, date),
  }));
  return {
    key: dayKey(date),
    date,
    weekday: text(date, { weekday: "short" }),
    hijri: hijri ? String(hijri.day) : "",
    isToday: dayDiff(date, today) === 0,
    isPast: date < today,
    isWeekend: config.highlight_weekend && isWeekend(date, config),
    kind: kindOf({ eid, fast, isHoliday }),
    fast,
    times: fast ? fastTimes(date) : null,
    label: dayLabel(date, content, situation),
    allDay: parts.filter(({ from }) => from === undefined),
    timed: parts.filter(({ from }) => from !== undefined),
  };
};

// What a short list shows: today without what is over, unless there is nothing else
export const stillToCome = ({ isToday, allDay, timed }, now) => {
  const ahead = isToday ? timed.filter(({ to }) => to > minutesOf(now)) : timed;
  const listed = [...allDay, ...ahead];
  return listed.length ? listed : timed;
};
