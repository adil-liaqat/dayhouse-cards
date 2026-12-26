// The Hijri calendar of a card: its settings, the answers of the house, and announced dates when they are wanted.
import { announced } from "./announced.js";
import { hijriCalendar } from "./hijri.js";
import { addDays, dayKey } from "./time.js";

const ANNOUNCED_BACK = 40;
const ANNOUNCED_AHEAD = 390;

export const usesHijri = (config) => config.hijri || config.ramadan;

const announcedDates = (card, today) => {
  const { config } = card;
  if (config.month_start !== "pakistan" || !usesHijri(config)) {
    return {};
  }
  const expected = hijriCalendar({
    method: config.month_start,
    move: config.move_date,
    from: addDays(today, -ANNOUNCED_BACK),
    to: addDays(today, ANNOUNCED_AHEAD),
  });
  return announced(expected.months, new Date(), () => card.draw());
};

// Made again only when something it depends on has changed
export const calendarFor = (card, { today, from, to }) => {
  const { config } = card;
  const options = {
    method: config.month_start,
    move: config.move_date,
    answers: config.ask_moon ? card.stored("moon") : {},
    announced: announcedDates(card, today),
  };
  const key = JSON.stringify([dayKey(from), dayKey(to), options]);
  if (!card.hijriCache || card.hijriCache.key !== key) {
    card.hijriCache = { key, calendar: hijriCalendar({ ...options, from, to }) };
  }
  return card.hijriCache.calendar;
};
