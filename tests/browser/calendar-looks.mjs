// Settings of the calendar card that more than one test uses.
export const C = {
  holidays: "calendar.holidays",
  calendars: ["calendar.family", "calendar.work", "calendar.birthdays"],
};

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
