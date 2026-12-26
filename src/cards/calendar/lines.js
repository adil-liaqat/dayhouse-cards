// The lines under the month: Ramadan or Eid, and what comes next. An older month lists its own events.
import { monthName } from "../../shared/hijri.js";
import { addDays, dayDiff } from "../../shared/time.js";
import { EID_COLOR, eventColor, FAST } from "./colors.js";
import { fastWord } from "./month.js";

const RAMADAN = 9;
const RAMADAN_NOTICE = 60; // days before Ramadan when it is mentioned
const NEAR = 31; // days; nearer events say in how many days, the others give their date

export const inDays = (count) => {
  if (count < 2) {
    return count === 0 ? "today" : "tomorrow";
  }
  if (count < 7) {
    return `in ${count} days`;
  }
  if (count < 14) {
    return "next week";
  }
  return count < 60 ? `in ${Math.round(count / 7)} weeks` : `in ${Math.round(count / 30.4)} months`;
};

const shortDate = (date, text) => text(date, { weekday: "short", day: "numeric", month: "short" });

const olderMonth = ({ config, events, month, text }, length) => {
  const end = addDays(month, length);
  const own = events.filter((event) => event.a < end && event.b > month);
  if (!own.length) {
    return [{ text: "No events in this month", right: "" }];
  }
  return own.map((event) => ({
    color: eventColor(event, config),
    text: event.name,
    right: shortDate(event.a < month ? month : event.a, text),
  }));
};

const fastLine = (fast, { config, calendar, today }) => {
  const { day, length, next } = calendar.of(today);
  const daysToEid = length - day + 1;
  const isMoonNight = day === 29 && !next.known && config.ask_moon;
  const eid = `Eid ${daysToEid === 1 ? "tomorrow" : `in ${daysToEid} days`}`;
  return {
    color: FAST,
    text: `${fastWord(config)} ${fast} of ${length}`,
    right: isMoonNight ? "Moon tonight" : eid,
    tone: "eid",
  };
};

const ramadanComing = ({ config, calendar, today, text }) => {
  const ramadan = calendar.months.find(({ m, d }) => m === RAMADAN && d > today);
  const days = ramadan ? dayDiff(ramadan.d, today) : Infinity;
  if (days > RAMADAN_NOTICE) {
    return null;
  }
  const name = monthName(RAMADAN, config.spelling);
  const date = text(ramadan.d, { day: "numeric", month: "short" });
  return {
    color: FAST,
    short: name,
    text: `${name}, ${ramadan.known ? "" : "around "}${date}`,
    right: days === 1 ? "tomorrow" : `in ${days} days`,
    tone: "fast",
  };
};

// The line about today's Eid or fast, or about Ramadan when it is near
const ramadanLine = (situation) => {
  const { config, calendar, today } = situation;
  if (!config.ramadan) {
    return null;
  }
  const eid = calendar.eid(today);
  if (eid) {
    return {
      color: EID_COLOR[eid.id],
      text: `${eid.name}, day ${eid.day} of 3`,
      right: "",
      tone: "eid",
    };
  }
  const fast = calendar.fast(today);
  return fast ? fastLine(fast, situation) : ramadanComing(situation);
};

const isStillAhead = (event, { config, calendar, today, now }) => {
  if (event.b <= today || dayDiff(event.a, today) > config.upcoming_days) {
    return false;
  }
  if (event.eid && config.ramadan) {
    const isMentioned = calendar.eid(today) || (calendar.fast(today) && event.eid === "fitr");
    return !isMentioned;
  }
  const endsToday = dayDiff(event.b, today) === 1 && dayDiff(event.a, today) === 0;
  return !(event.start && endsToday && event.start < now);
};

const eventLine = (event, { config, today, text, clock }) => {
  const days = Math.max(0, dayDiff(event.a, today));
  const color = eventColor(event, config);
  if (days > NEAR) {
    return { color, text: event.name, right: shortDate(event.a, text) };
  }
  const date = text(event.a < today ? today : event.a, { weekday: "short", day: "numeric" });
  const isLaterToday = event.start && dayDiff(event.a, today) === 0;
  return {
    color,
    text: `${date} · ${event.name}`,
    right: isLaterToday ? clock(event.start) : inDays(days),
  };
};

const comingUp = (situation) => {
  const { config, events } = situation;
  const own = ramadanLine(situation);
  const isAboutToday = own?.tone === "eid";
  const next = events.filter((event) => isStillAhead(event, situation));
  // Ramadan takes one of the lines; with a single line, an event goes first
  const takesLine = own && (isAboutToday || config.upcoming_count > 1 || !next.length);
  const lines = next
    .slice(0, config.upcoming_count - (takesLine ? 1 : 0))
    .map((event) => eventLine(event, situation));
  if (takesLine) {
    lines.splice(isAboutToday ? 0 : lines.length, 0, own);
  }
  return lines.length ? lines : [{ text: "Nothing coming up", right: "" }];
};

// length: the number of days in the shown month
export const monthLines = (situation, length) => {
  const { config, month, current } = situation;
  if (!config.upcoming) {
    return [];
  }
  const lines = month < current ? olderMonth(situation, length) : comingUp(situation);
  return lines.slice(0, config.upcoming_count);
};
