// Dates and clock texts. A "day" is a Date at local midnight, and "minutes" are minutes after midnight.
import { dayPart, english } from "../languages/index.js";

export const MIN = 60000;
export const DAY = 864e5;
const DAY_MINUTES = 1440;

export const midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
export const addDays = (date, count) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
export const dayDiff = (a, b) => Math.round((a - b) / DAY);
export const at = (day, minutes) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
export const minutesOf = (date) => date.getHours() * 60 + date.getMinutes();
export const firstOfMonth = (date, offset = 0) => new Date(date.getFullYear(), date.getMonth() + offset, 1);

const twoDigits = (number) => String(number).padStart(2, "0");
export const hhmm = (minutes) => `${twoDigits(Math.floor(minutes / 60))}:${twoDigits(minutes % 60)}`;

// "2027-02-08" for a day, and back; null for anything else
export const dayKey = (date) =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
export const keyDay = (key) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};

const CLOCK_TIME = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]m)?$/i;
const FULL_DATE = /^\d{4}-\d{2}-\d{2}[T ]\d/;

const parseClockTime = ([, hourText, minuteText, half]) => {
  const minute = Number(minuteText);
  let hour = Number(hourText);
  if (half) {
    hour = (hour % 12) + (/p/i.test(half) ? 12 : 0);
  }
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
};

// Minutes from what a sensor or a setting can hold: "05:32", "5:32 PM", "05:32:00" or a full date and time.
export const parseTime = (value) => {
  const text = String(value ?? "").trim();
  const clockTime = CLOCK_TIME.exec(text);
  if (clockTime) {
    return parseClockTime(clockTime);
  }
  const date = FULL_DATE.test(text) ? new Date(text) : null;
  return date && !Number.isNaN(Number(date)) ? minutesOf(date) : null;
};

const usesTwelveHours = (locale, mode) => {
  const choice = [mode, locale.time_format].find((format) => format === "12" || format === "24");
  if (choice) {
    return choice === "12";
  }
  const language = locale.time_format === "system" ? undefined : locale.language;
  try {
    const tenInTheEvening = new Date(2020, 0, 1, 22);
    return tenInTheEvening.toLocaleTimeString(language, { hour: "numeric" }).includes("10");
  } catch {
    return true;
  }
};

// mode: "12", "24", or "auto" for the user's Home Assistant setting.
// Returns (date, short) => text; short leaves AM and PM out.
export const makeClock = (hass, mode = "auto", t = english) => {
  if (!usesTwelveHours(hass?.locale || {}, mode)) {
    return (date) => hhmm(minutesOf(date));
  }
  return (date, short) => {
    const hour = date.getHours();
    const time = `${hour % 12 || 12}:${twoDigits(date.getMinutes())}`;
    return short ? time : t("clock", { time, part: dayPart(t.language, hour) });
  };
};

// "3h 5m" or "18 min"
export const span = (from, to, t = english) => {
  const minutes = Math.max(0, Math.round((to - from) / MIN));
  return minutes >= 60
    ? t("span.hours", { n: Math.floor(minutes / 60), minutes: minutes % 60 })
    : t("span.minutes", { n: minutes });
};

// Whether a moment lies between two times of the day; the second may be after midnight
export const isBetween = (minutes, from, to) =>
  from <= to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
export const minutesUntil = (minutes, target) => (target - minutes + DAY_MINUTES) % DAY_MINUTES;
