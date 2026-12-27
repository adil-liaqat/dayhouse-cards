// Every setting of the calendar card with its default.
import { asBoolean, asChoice, asInteger, asList } from "../../shared/settings.js";

export const DEFAULTS = {
  views: ["month"], // with more than one there is a switch under the title
  first_view: "month",
  week_style: "list",
  day_style: "hours",
  prayer_times: false, // between the hours of today
  holidays: "", // a calendar whose days are coloured
  calendars: [], // calendars whose days get a dot: "calendar.family" or { entity, color, name }
  day_details: true,
  month_start: "calculated", // these four mean the same as on the prayer card
  move_date: 0,
  ask_moon: true,
  spelling: "ramadan",
  hijri: true,
  ramadan: true, // colours Ramadan and Eid
  ramadan_style: "days", // days: each one coloured | band: one band from the first fast to the last
  upcoming: true,
  upcoming_count: 3,
  upcoming_days: 60,
  event_style: "dots", // dots | bars: a bar under the day with a piece for each event
  week_lines: false, // a line above every week of the month
  weekday_names: "letter", // letter: M | short: Mon, or M in a card without room
  names_style: "plain", // plain: small and grey | today: thin, with that of today in blue
  week_start: "auto", // auto | monday | sunday | saturday
  weekend: ["saturday", "sunday"],
  soft_weekend: false, // the names and dates of these days thin and grey
  weekend_color: "violet", // of the band: violet | grey
  highlight_weekend: true, // a band behind these days; without it their numbers are in a softer colour
  month_picker: true, // a tap on the name of the month
  older_months: true,
  swipe: true,
  color_guide: true,
};

export const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export const DOT_COLORS = ["#ec6a9c", "#ffb74d", "#64b5f6", "#a5d06a", "#ba8ae0", "#ff8a65"];
export const VIEWS = ["month", "week", "day"];
const MONDAY = 1;
const CHOICES = {
  first_view: VIEWS,
  week_style: ["list", "hours"],
  day_style: ["hours", "list"],
  month_start: ["calculated", "saudi", "pakistan"],
  spelling: ["ramadan", "ramzan"],
  ramadan_style: ["days", "band"],
  event_style: ["dots", "bars"],
  weekday_names: ["letter", "short"],
  names_style: ["plain", "today"],
  weekend_color: ["violet", "grey"],
  week_start: ["auto", "monday", "sunday", "saturday"],
};
const LIMITS = {
  move_date: { min: -2, max: 2 },
  upcoming_count: { min: 1, max: 8 },
  upcoming_days: { min: 1, max: 366 },
};
const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;

const normalizeCalendars = (value, holidays) =>
  asList(value)
    .map((item) => (typeof item === "string" ? { entity: item } : item))
    .filter((item) => typeof item?.entity === "string" && item.entity !== holidays)
    .map(({ entity, name, color }, index) => ({
      entity,
      name: typeof name === "string" ? name : "",
      color: HEX_COLOR.test(color) ? color : DOT_COLORS[index % DOT_COLORS.length],
    }));

// In their usual order, and never none
export const normalizeViews = (value) => {
  const wanted = asList(value);
  const views = VIEWS.filter((view) => wanted.includes(view));
  return views.length ? views : DEFAULTS.views;
};

const normalizeWeekend = (value) =>
  asList(value)
    .map((day) => String(day).toLowerCase())
    .filter((day) => DAYS.includes(day));

const normalizeValue = (key, value, fallback) => {
  if (CHOICES[key]) {
    return asChoice(value, CHOICES[key], fallback);
  }
  if (LIMITS[key]) {
    return asInteger(value, LIMITS[key], fallback);
  }
  return typeof fallback === "boolean" ? asBoolean(value, fallback) : (value ?? fallback);
};

export const normalize = (raw) => {
  const config = {};
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    config[key] = normalizeValue(key, raw?.[key], fallback);
  }
  config.holidays = typeof config.holidays === "string" ? config.holidays : "";
  config.calendars = normalizeCalendars(config.calendars, config.holidays);
  config.weekend = normalizeWeekend(config.weekend);
  config.views = normalizeViews(config.views);
  config.first_view = config.views.includes(config.first_view) ? config.first_view : config.views[0];
  return config;
};

const firstDayOfLanguage = (language) => {
  try {
    const locale = new Intl.Locale(language || "en-GB");
    const { firstDay } = locale.getWeekInfo ? locale.getWeekInfo() : locale.weekInfo;
    return firstDay % 7;
  } catch {
    return MONDAY;
  }
};

// The first day of the week, 0 for Sunday: from the card, else from Home Assistant, else from the language
export const firstDay = (config, hass) => {
  const locale = hass?.locale || {};
  const chosen = [config.week_start, locale.first_weekday].map((day) => DAYS.indexOf(day));
  return chosen.find((index) => index >= 0) ?? firstDayOfLanguage(locale.language);
};
