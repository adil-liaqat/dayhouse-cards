// The settings screen of the prayer card as data: its sections, and how settings become form values and back.
import { languageFor, LANGUAGES } from "../../languages/index.js";
import { field, months } from "../../shared/fields.js";
import { setUnlessDefault } from "../../shared/settings.js";
import { hhmm, parseTime } from "../../shared/time.js";
import { DEFAULTS, NAMES, normalize, PRAYERS, TIMES } from "./config.js";

// The form is flat: an iqamah "+10" is a kind ("after") with minutes, and "13:30" is a kind ("fixed") with a time.
const DAILY = [...PRAYERS, "jummah"];
const IQAMAH_FIELDS = [
  ...DAILY.map((key) => ({ group: "iqamah_times", key, id: key })),
  { group: "ramadan_iqamah", key: "fajr", id: "r_fajr" },
  { group: "ramadan_iqamah", key: "maghrib", id: "r_maghrib" },
];
const EID_FIELDS = [
  { key: "fitr", label: "Eid ul-Fitr prayer" },
  { key: "adha", label: "Eid ul-Adha prayer" },
];
const SIMPLE_KEYS = Object.keys(DEFAULTS).filter((key) => typeof DEFAULTS[key] !== "object");
const FIRST_TIMES = {
  fajr: "06:00",
  dhuhr: "13:30",
  asr: "16:30",
  maghrib: "18:30",
  isha: "20:00",
  jummah: "13:30",
};
const FIRST_MINUTES = 10;
const MAX_MINUTES = 120;
const LETTERS_HELP = "Phones and tablets without Nastaliq show the simple letters";

const withSeconds = (value) => `${value}:00`; // as Home Assistant's time field wants it

const iqamahToFields = (id, value) => {
  if (!value) {
    return { [`${id}_kind`]: "same" };
  }
  if (value[0] === "+") {
    return { [`${id}_kind`]: "after", [`${id}_min`]: Number(value.slice(1)) };
  }
  return { [`${id}_kind`]: "fixed", [`${id}_time`]: withSeconds(value) };
};

const iqamahFromFields = (data, { id, key }) => {
  const kind = data[`${id}_kind`];
  if (kind === "same") {
    return "";
  }
  if (kind === "after") {
    const minutes = Math.round(Number(data[`${id}_min`] ?? FIRST_MINUTES)) || 0;
    return `+${Math.max(0, Math.min(MAX_MINUTES, minutes))}`;
  }
  const time = parseTime(data[`${id}_time`]);
  return time === null ? FIRST_TIMES[key] : hhmm(time);
};

export const toForm = (raw) => {
  const config = normalize(raw);
  const data = {};
  for (const key of SIMPLE_KEYS) {
    data[key] = config[key];
  }
  data.move_date = String(config.move_date);
  for (const key of TIMES) {
    data[`s_${key}`] = config.entities[key];
  }
  for (const { group, key, id } of IQAMAH_FIELDS) {
    Object.assign(data, iqamahToFields(id, config[group][key]));
  }
  for (const { key } of EID_FIELDS) {
    if (config.eid_prayer[key]) {
      data[`e_${key}`] = withSeconds(config.eid_prayer[key]);
    }
  }
  return { ...data, ...config.no_prayer };
};

const simpleValue = (data, key) => {
  if (key === "move_date") {
    return Number(data[key]) || 0;
  }
  return typeof DEFAULTS[key] === "string" ? String(data[key] ?? "") || DEFAULTS[key] : data[key];
};

const chosenSensors = (data) =>
  Object.fromEntries(TIMES.filter((key) => data[`s_${key}`]).map((key) => [key, data[`s_${key}`]]));

// The groups of settings with only the values that differ from their default
const groupsFromForm = (data) => {
  const groups = { iqamah_times: {}, ramadan_iqamah: {}, eid_prayer: {}, no_prayer: {} };
  for (const fields of IQAMAH_FIELDS) {
    const { group, key } = fields;
    setUnlessDefault(groups[group], key, iqamahFromFields(data, fields), DEFAULTS[group][key]);
  }
  for (const { key } of EID_FIELDS) {
    const time = parseTime(data[`e_${key}`]);
    setUnlessDefault(groups.eid_prayer, key, time === null ? "" : hhmm(time), "");
  }
  for (const [key, fallback] of Object.entries(DEFAULTS.no_prayer)) {
    setUnlessDefault(groups.no_prayer, key, Number(data[key] ?? fallback), fallback);
  }
  return groups;
};

// Back to the card's configuration. Keys of Home Assistant (grid_options, visibility) stay as they are.
export const toConfig = (data, raw) => {
  const config = { ...raw };
  for (const key of SIMPLE_KEYS) {
    setUnlessDefault(config, key, simpleValue(data, key), DEFAULTS[key]);
  }
  setUnlessDefault(config, "entities", chosenSensors(data), {});
  for (const [group, values] of Object.entries(groupsFromForm(data))) {
    setUnlessDefault(config, group, values, {});
  }
  return config;
};

const ramadanWord = (data) => (data.spelling === "ramzan" ? "Ramzan" : "Ramadan");
const SAME_AS_NORMAL = ["same", "As on a normal day"];

const iqamahRow = (data, id, label, extraChoices = []) => {
  const kind = data[`${id}_kind`];
  const choices = [...extraChoices, ["fixed", "Fixed time"], ["after", "Minutes after"]];
  const fields = [field.pick(`${id}_kind`, label, choices)];
  if (kind === "after") {
    fields.push(field.minutes(`${id}_min`, "Minutes", MAX_MINUTES));
  } else if (kind !== "same") {
    fields.push(field.time(`${id}_time`, "Time"));
  }
  return field.row(...fields);
};

const languageSchema = (data, hass) => {
  const { letters } = languageFor(data.language, hass);
  return [
    field.pick("language", "Language", [
      ["auto", "Same as Home Assistant"],
      ...LANGUAGES.map(({ code, name }) => [code, name]),
    ]),
    ...(letters ? [field.pick("letters", "Letters", Object.entries(letters), LETTERS_HELP)] : []),
  ];
};
const languageSummary = ({ language }) =>
  LANGUAGES.find(({ code }) => code === language)?.name || "Same as Home Assistant";

const timesSchema = (data) => [
  field.pick("source", "Take the times from", [
    ["auto", "Islamic Prayer Times integration"],
    ["sensors", "My own sensors"],
  ]),
  ...(data.source === "sensors" ? TIMES.map((key) => field.timeSensor(`s_${key}`, NAMES[key])) : []),
  field.pick("clock", "Clock", [
    ["auto", "Same as Home Assistant"],
    ["12", "12 hour"],
    ["24", "24 hour"],
  ]),
];

const iqamahSchema = (data) => {
  const show = field.on("iqamah", "Show iqamah times");
  if (!data.iqamah) {
    return [show];
  }
  return [
    show,
    ...DAILY.map((key) => iqamahRow(data, key, key === "jummah" ? "Jummah (Fridays)" : NAMES[key])),
    field.on(
      "iqamah_on_card",
      "Change them on the card",
      "Admins tap an iqamah time to change it, for everyone in the house",
    ),
  ];
};

const ramadanSchema = (data) => {
  const word = ramadanWord(data);
  const iqamahRows = [
    iqamahRow(data, "r_fajr", `Fajr iqamah in ${word}`, [SAME_AS_NORMAL]),
    iqamahRow(data, "r_maghrib", `Maghrib iqamah in ${word}`, [SAME_AS_NORMAL]),
  ];
  return [
    ...(data.iqamah ? iqamahRows : []),
    field.row(...EID_FIELDS.map(({ key, label }) => field.time(`e_${key}`, label))),
    field.on("skyline", "Skyline picture on Eid"),
  ];
};

const hijriSchema = (data) => [
  ...months(data),
  field.on("hijri", "Show the Hijri date"),
  field.pick("spelling", "Spelling", [
    ["ramadan", "Ramadan"],
    ["ramzan", "Ramzan"],
  ]),
  field.on("ramadan", `Show ${ramadanWord(data)} and Eid`, "Starts and ends by itself, from the Hijri date"),
  ...(data.ramadan ? ramadanSchema(data) : []),
];

const endSchema = (data) => {
  const show = field.on("end_times", "Show when each prayer ends");
  if (!data.end_times) {
    return [show];
  }
  return [
    show,
    field.minutes("after_sunrise", "No prayer after sunrise"),
    field.minutes("before_dhuhr", "No prayer before Dhuhr"),
    field.minutes("before_sunset", "Only today's Asr before sunset"),
  ];
};

const LOOKS = [
  ["bar", "Bar and boxes"],
  ["sun", "Path of the sun"],
  ["line", "Line of the day"],
  ["ring", "Ring with the time left"],
  ["table", "Table"],
  ["sky", "Sky of the prayer"],
];
// What the two parts are called in each look
const PROGRESS_NAMES = {
  bar: "Progress bar",
  sun: "Path of the sun",
  line: "Line of the day",
  ring: "Note under the ring",
  table: "Time left",
  sky: "Progress bar",
};
const PRAYERS_NAMES = { ring: "List of all prayers", table: "Table of all prayers" };

const lookSchema = ({ look }) => [
  field.pick("look", "Look", LOOKS),
  field.text("title", "Title (empty for none)"),
  field.pick("size", "Size", [
    ["auto", "Automatic"],
    ["compact", "Compact"],
    ["large", "Large"],
  ]),
  field.on("prayer_row", PRAYERS_NAMES[look] || "Row of all prayers"),
  field.on("progress_bar", PROGRESS_NAMES[look]),
];

const CLOCK_WORDS = { auto: "clock as in Home Assistant", 12: "12 hour", 24: "24 hour" };
const MONTH_WORDS = {
  calculated: "Calculated",
  saudi: "Saudi calendar",
  pakistan: "Pakistan announcements",
};
const SIZE_WORDS = { auto: "Automatic", compact: "Compact", large: "Large" };

const iqamahSummary = (data) => {
  if (!data.iqamah) {
    return "Off";
  }
  return data.iqamah_on_card ? "On, admins change the times on the card" : "On";
};

export const SECTIONS = [
  {
    id: "times",
    icon: "clock",
    title: "Prayer times",
    summary: (data) =>
      `${data.source === "auto" ? "Islamic Prayer Times" : "My own sensors"}, ${CLOCK_WORDS[data.clock]}`,
    schema: timesSchema,
  },
  {
    id: "language",
    icon: "globe",
    title: "Language",
    summary: languageSummary,
    schema: languageSchema,
  },
  { id: "iqamah", icon: "mosque", title: "Mosque iqamah", summary: iqamahSummary, schema: iqamahSchema },
  {
    id: "hijri",
    icon: "moon",
    title: "Hijri date and Ramadan",
    summary: (data) =>
      `${MONTH_WORDS[data.month_start]}, ${ramadanWord(data)} ${data.ramadan ? "on" : "off"}`,
    schema: hijriSchema,
  },
  {
    id: "end",
    icon: "hourglass",
    title: "Prayer end times",
    summary: (data) => (data.end_times ? "On" : "Off"),
    schema: endSchema,
  },
  {
    id: "look",
    icon: "palette",
    title: "Look",
    summary: ({ look, size }) => `${Object.fromEntries(LOOKS)[look]}, ${SIZE_WORDS[size].toLowerCase()} size`,
    schema: lookSchema,
  },
];
