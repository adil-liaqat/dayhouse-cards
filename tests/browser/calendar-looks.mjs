// Settings of the calendar card that more than one test uses.
export const C = {
  holidays: "calendar.holidays",
  calendars: ["calendar.family", "calendar.work", "calendar.birthdays"],
};

// The month with lines, bars for the events, and Ramadan as one band
export const LINES = { event_style: "bars", week_lines: true, ramadan_style: "band" };
export const NAMES = { weekday_names: "short", names_style: "today", soft_weekend: true };

// The views beside the month, each as the first one
const VIEWS = ["month", "week", "day"];
export const LOOKS = {
  "week as a list": { views: VIEWS, first_view: "week" },
  "week with hours": { views: VIEWS, first_view: "week", week_style: "hours" },
  "day with hours": { views: VIEWS, first_view: "day", prayer_times: true },
  "day as a list": { views: VIEWS, first_view: "day", day_style: "list" },
};
export const BUSY = {
  holidays: "calendar.holidays",
  calendars: ["calendar.family", "calendar.work", "calendar.school"],
};
