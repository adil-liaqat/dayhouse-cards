// The settings screen of the calendar card as data.
import { field, months } from "../../shared/fields.js";
import { asList, setUnlessDefault } from "../../shared/settings.js";
import { DEFAULTS, normalize, normalizeViews } from "./config.js";

const LOOK_AHEAD = [
  ["7", "7 days"],
  ["30", "30 days"],
  ["60", "60 days"],
  ["180", "6 months"],
  ["366", "1 year"],
];
const WEEKEND_DAYS = ["thursday", "friday", "saturday", "sunday"];
const MONTH_WORDS = {
  calculated: "Calculated",
  saudi: "Saudi calendar",
  pakistan: "Pakistan announcements",
};
const capitalize = (word) => word[0].toUpperCase() + word.slice(1);

export const toForm = (raw) => {
  const config = normalize(raw);
  return {
    ...config,
    move_date: String(config.move_date),
    upcoming_days: String(config.upcoming_days),
    calendars: config.calendars.map(({ entity }) => entity),
  };
};

// Colours and names that were written in YAML stay with their calendar
const calendarsFromForm = (data, raw) => {
  const known = asList(raw.calendars);
  return (data.calendars || [])
    .filter((id) => id && id !== data.holidays)
    .map((id) => known.find((item) => item?.entity === id) || id);
};

const valueFromForm = (key, data, raw) => {
  const value = data[key];
  if (key === "calendars") {
    return calendarsFromForm(data, raw);
  }
  if (typeof DEFAULTS[key] === "number") {
    return value === undefined || value === "" ? DEFAULTS[key] : Number(value);
  }
  if (key === "views") {
    return normalizeViews(value);
  }
  if (key === "weekend") {
    return value || [];
  }
  return key === "holidays" ? value || "" : value;
};

export const toConfig = (data, raw) => {
  const config = { ...raw };
  for (const key of Object.keys(DEFAULTS)) {
    setUnlessDefault(config, key, valueFromForm(key, data, raw), DEFAULTS[key]);
  }
  return config;
};

const VIEW_CHOICES = [
  ["month", "Month"],
  ["week", "Week"],
  ["day", "Day"],
];
const viewsSchema = (data) => {
  const has = (view) => data.views.includes(view);
  const chosen = VIEW_CHOICES.filter(([view]) => has(view));
  return [
    field.several("views", "Views in the switch under the title", VIEW_CHOICES),
    ...(chosen.length > 1 ? [field.pick("first_view", "Opens with", chosen)] : []),
    ...(has("week")
      ? [
          field.pick("week_style", "The week", [
            ["list", "A list of days"],
            ["hours", "With hours"],
          ]),
        ]
      : []),
    ...(has("day")
      ? [
          field.pick("day_style", "The day", [
            ["hours", "With hours"],
            ["list", "A list"],
          ]),
        ]
      : []),
    ...(has("day") && data.day_style === "hours"
      ? [field.on("prayer_times", "Prayer times between the hours of today")]
      : []),
  ];
};
const viewsSummary = ({ views }) => {
  const names = VIEW_CHOICES.filter(([view]) => views.includes(view)).map(([, name]) => name);
  return names.length > 1 ? names.join(", ") : `${names[0]} only`;
};

const calendarsSchema = () => [
  field.calendar("holidays", "Holidays (colours the day)"),
  field.calendars("calendars", "Other calendars (a dot on the day)"),
  field.on("day_details", "Open a day when tapped"),
];

const hijriSchema = (data) => [
  ...months(data),
  field.on("hijri", "Show Hijri dates"),
  field.pick("spelling", "Spelling", [
    ["ramadan", "Ramadan"],
    ["ramzan", "Ramzan"],
  ]),
  field.on("ramadan", `Colour ${capitalize(data.spelling)} and Eid`),
  ...(data.ramadan
    ? [
        field.pick("ramadan_style", `${capitalize(data.spelling)} in the month`, [
          ["days", "Each number"],
          ["band", "One band"],
        ]),
      ]
    : []),
];

const upcomingSchema = (data) => {
  const show = field.on("upcoming", "Show what comes next under the month");
  if (!data.upcoming) {
    return [show];
  }
  const isListed = LOOK_AHEAD.some(([days]) => days === data.upcoming_days);
  const own = [data.upcoming_days, `${data.upcoming_days} days`]; // typed in YAML
  return [
    show,
    field.number("upcoming_count", "How many lines", { min: 1, max: 8 }),
    field.pick("upcoming_days", "Look ahead", isListed ? LOOK_AHEAD : [...LOOK_AHEAD, own]),
  ];
};

const lookSchema = (data) => [
  field.pick("event_style", "Events in the month", [
    ["dots", "Dots"],
    ["bars", "Colour bars"],
  ]),
  field.on("week_lines", "Lines between the weeks"),
  field.pick("week_start", "Week starts on", [
    ["auto", "Same as Home Assistant"],
    ["monday", "Monday"],
    ["sunday", "Sunday"],
    ["saturday", "Saturday"],
  ]),
  field.pick("weekday_names", "Names of the days", [
    ["letter", "One letter: M"],
    ["short", "Three letters: Mon"],
  ]),
  field.pick("names_style", "Look of these names", [
    ["plain", "Small and grey"],
    ["today", "Thin, with today in blue"],
  ]),
  field.several(
    "weekend",
    "Weekend days",
    WEEKEND_DAYS.map((day) => [day, capitalize(day)]),
  ),
  ...(data.weekend?.length
    ? [
        field.on("highlight_weekend", "Highlight the weekend"),
        ...(data.highlight_weekend
          ? [
              field.pick("weekend_color", "Colour of the highlight", [
                ["violet", "Blue-violet"],
                ["grey", "Grey"],
              ]),
            ]
          : []),
        field.on("soft_weekend", "Names and dates of the weekend in grey"),
      ]
    : []),
  field.on("month_picker", "Tap the month name to go to any month or year"),
  field.on("older_months", "Show older months", "Off: the calendar starts at this month"),
  field.on("swipe", "Swipe to change the month, week or day"),
  field.on("color_guide", "Colour guide at the bottom"),
];

const countCalendars = (data) => {
  const count = data.calendars.length + (data.holidays ? 1 : 0);
  if (!count) {
    return "None";
  }
  return count === 1 ? "1 calendar" : `${count} calendars`;
};

export const SECTIONS = [
  { id: "calendars", icon: "calendar", title: "Calendars", summary: countCalendars, schema: calendarsSchema },
  {
    id: "views",
    icon: "clock",
    title: "Month, week and day",
    summary: viewsSummary,
    schema: viewsSchema,
  },
  {
    id: "hijri",
    icon: "moon",
    title: "Hijri date and Ramadan",
    summary: (data) => `${MONTH_WORDS[data.month_start]}${data.hijri ? "" : ", dates hidden"}`,
    schema: hijriSchema,
  },
  {
    id: "upcoming",
    icon: "list",
    title: "Upcoming",
    summary: (data) => (data.upcoming ? `Next ${data.upcoming_count}` : "Off"),
    schema: upcomingSchema,
  },
  {
    id: "look",
    icon: "palette",
    title: "Look",
    summary: (data) =>
      data.week_start === "auto"
        ? "Week starts as in Home Assistant"
        : `Week starts ${capitalize(data.week_start)}`,
    schema: lookSchema,
  },
];
