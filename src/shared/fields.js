// Short ways to write the fields of ha-form, Home Assistant's form element.
const asOptions = (choices) => choices.map(([value, label]) => ({ value, label }));

export const field = {
  on: (name, label, help) => ({ name, label, help, selector: { boolean: {} } }),
  text: (name, label, help) => ({ name, label, help, selector: { text: {} } }),
  // choices: [[value, label], …]
  pick: (name, label, choices, help) => ({
    name,
    label,
    help,
    required: true,
    selector: { select: { mode: "dropdown", options: asOptions(choices) } },
  }),
  several: (name, label, choices) => ({
    name,
    label,
    selector: { select: { multiple: true, options: asOptions(choices) } },
  }),
  number: (name, label, { min, max, unit }) => ({
    name,
    label,
    selector: { number: { min, max, step: 1, mode: "box", unit_of_measurement: unit } },
  }),
  minutes: (name, label, max = 90) => field.number(name, label, { min: 0, max, unit: "min" }),
  time: (name, label, help) => ({ name, label, help, selector: { time: { no_second: true } } }),
  // domains: what can be chosen; helpers hold times
  sensor: (name, label, help, domains = ["sensor"]) => ({
    name,
    label,
    help,
    selector: { entity: { domain: domains } },
  }),
  timeSensor: (name, label, help = "") =>
    field.sensor(name, label, help, ["sensor", "input_datetime", "input_text", "time"]),
  sensors: (name, label) => ({
    name,
    label,
    selector: { entity: { domain: "sensor", multiple: true } },
  }),
  calendar: (name, label) => ({ name, label, selector: { entity: { domain: "calendar" } } }),
  calendars: (name, label) => ({
    name,
    label,
    selector: { entity: { domain: "calendar", multiple: true } },
  }),
  // Fields beside each other
  row: (...schema) => ({ type: "grid", name: "", flatten: true, column_min_width: "120px", schema }),
};

const MONTH_STARTS = [
  ["calculated", "Calculated"],
  ["saudi", "Saudi calendar"],
  ["pakistan", "Pakistan announcements (online)"],
];
const MOVES = [
  ["-2", "−2 days"],
  ["-1", "−1 day"],
  ["0", "No change"],
  ["1", "+1 day"],
  ["2", "+2 days"],
];

// How Hijri months start; the same on the prayer and the calendar card
export const months = (data) => [
  field.pick(
    "month_start",
    "Month start",
    MONTH_STARTS,
    data.month_start === "pakistan" ? "Reads the announced dates from three public websites" : "",
  ),
  field.pick(
    "move_date",
    "Move the date",
    MOVES,
    "+1 day turns 13 Rajab into 14 Rajab. Ramadan and Eid move with it",
  ),
  field.on(
    "ask_moon",
    "Ask on day 29 if the moon was seen",
    "Only admins are asked, before Ramadan, Eid and Dhul Hijjah",
  ),
];
