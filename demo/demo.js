// The demo page: each card beside its settings screen, with a clock, themes and sizes to try.
import { installClock, setNow } from "./clock.js";
import { installForm } from "./form.js";
import { makeHass } from "./home-assistant.js";
import { toYaml } from "./yaml.js";

const NOON = 792; // 1:12 PM
const MORNING = 430;
const CALENDAR_DAYS = [
  { label: "Normal day", date: "2026-12-23" },
  { label: "Friday", date: "2026-12-25" },
  { label: "Moon night", date: "2027-02-07", minute: 1120 },
  { label: "Ramadan", date: "2027-02-18" },
  { label: "Eid ul-Fitr", date: "2027-03-10", minute: MORNING },
  { label: "Eid ul-Adha", date: "2027-05-17", minute: MORNING },
];
const ENERGY_MOMENTS = [
  { label: "Sunny day", moment: "sunny" },
  { label: "Car charges", moment: "charging" },
  { label: "Evening, peak hours", moment: "evening", minute: 1120 },
  { label: "Power cut", moment: "cut", minute: 960 },
];
const SIZES = [
  { label: "Phone", width: "360px" },
  { label: "Narrow", width: "270px" },
  { label: "Full width", width: "" },
];
const VEHICLES = {
  car_power: "sensor.car_power",
  car_level: "sensor.car_battery",
  car_home: "binary_sensor.car_plugged_in",
  motorbike_power: "sensor.motorbike_power",
  motorbike_level: "sensor.motorbike_battery",
  motorbike_home: "device_tracker.motorbike",
};
const CARDS = {
  prayer: {
    name: "Prayer times",
    moments: CALENDAR_DAYS,
    config: {
      type: "custom:dayhouse-prayer-card",
      iqamah: true,
      iqamah_on_card: true,
      eid_prayer: { fitr: "07:30", adha: "07:15" },
    },
  },
  calendar: {
    name: "Calendar",
    moments: CALENDAR_DAYS,
    config: {
      type: "custom:dayhouse-calendar-card",
      holidays: "calendar.holidays",
      calendars: ["calendar.family", "calendar.work", "calendar.school"],
      views: ["month", "week", "day"],
    },
  },
  house: {
    name: "Energy house",
    moments: ENERGY_MOMENTS,
    config: {
      type: "custom:dayhouse-house-card",
      solar_power: ["sensor.solar_power_1", "sensor.solar_power_2"],
      battery_level: "sensor.battery_level",
      battery_power: "sensor.battery_power",
      battery_voltage: "sensor.battery_voltage",
      grid_power: "sensor.grid_power",
      grid_connected: "binary_sensor.grid_connected",
      home_power: "sensor.home_power",
      appliances: [
        "sensor.water_pump_power",
        "sensor.air_conditioner_power",
        "sensor.washing_machine_power",
        "sensor.fridge_power",
      ],
      peak: true,
      totals: ["sensor.solar_today", "sensor.solar_month", "sensor.solar_total"],
      ...VEHICLES,
    },
  },
};

CARDS.graph = {
  name: "Energy graph",
  moments: [
    { label: "Afternoon", moment: "sunny", minute: 910 },
    { label: "Evening, peak hours", moment: "evening", minute: 1180 },
    { label: "Early morning", moment: "sunny", minute: 380 },
  ],
  config: {
    ...CARDS.house.config,
    type: "custom:dayhouse-graph-card",
    grid_voltage: "sensor.grid_voltage",
  },
};
// Only the house knows these; its totals are a list, those of the graph a switch
for (const key of ["totals", ...Object.keys(VEHICLES)]) {
  delete CARDS.graph.config[key];
}

const byId = (id) => document.getElementById(id);
const cardInAddress = location.hash.slice(1);
const state = {
  card: cardInAddress in CARDS ? cardInAddress : "prayer",
  date: CALENDAR_DAYS[0].date,
  minute: NOON,
  moment: "sunny",
  isLight: false,
  isAdmin: true,
  width: "",
};

// A row of buttons: [{ label, isOn, press() }]
const showButtons = (id, buttons) => {
  const row = byId(id);
  const focused = [...row.children].indexOf(document.activeElement);
  row.replaceChildren(
    ...buttons.map(({ label, isOn, press }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.setAttribute("aria-pressed", isOn);
      button.addEventListener("click", () => {
        press();
        show();
      });
      return button;
    }),
  );
  row.children[focused]?.focus();
};

const chooseCard = (key) => {
  state.card = key;
  history.replaceState(null, "", `#${key}`);
};
const chooseMoment = ({ date, minute = NOON, moment }) => {
  Object.assign(state, { minute, date: date || state.date, moment: moment || state.moment });
};

const showControls = () => {
  const { moments } = CARDS[state.card];
  const isChosen = ({ date, moment, minute }) => {
    const isShared = moments.filter((other) => other.moment === moment).length > 1;
    const isMoment = moment === state.moment && (!isShared || minute === state.minute);
    return date ? date === state.date : isMoment;
  };
  showButtons(
    "cards",
    Object.entries(CARDS).map(([key, { name }]) => ({
      label: name,
      isOn: key === state.card,
      press: () => chooseCard(key),
    })),
  );
  showButtons(
    "days",
    moments.map((moment) => ({
      label: moment.label,
      isOn: isChosen(moment),
      press: () => chooseMoment(moment),
    })),
  );
  const toggle = (key, label) => ({
    label,
    isOn: state[key],
    press: () => {
      state[key] = !state[key];
    },
  });
  const sizes = SIZES.map(({ label, width }) => ({
    label,
    isOn: width === state.width,
    press: () => {
      state.width = width;
    },
  }));
  showButtons("view", [toggle("isLight", "Light theme"), toggle("isAdmin", "Admin"), ...sizes]);
};

const show = () => {
  const [year, month, day] = state.date.split("-").map(Number);
  const now = new Date(year, month - 1, day, 0, state.minute);
  setNow(now);
  document.documentElement.classList.toggle("light", state.isLight);
  byId("stage").style.width = state.width;
  byId("time").value = state.minute;
  byId("date").value = state.date;
  byId("when").textContent = now.toLocaleString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const hass = makeHass({ admin: state.isAdmin, moment: state.moment });
  for (const [key, { card, editor, config }] of Object.entries(CARDS)) {
    const isShown = key === state.card;
    card.hidden = !isShown;
    editor.hidden = !isShown;
    if (isShown) {
      card.hass = hass;
      editor.hass = hass;
      byId("yaml").textContent = toYaml(config);
    }
  }
  showControls();
};

const addCard = (entry) => {
  const tag = entry.config.type.replace("custom:", "");
  entry.card = document.createElement(tag);
  entry.editor = document.createElement(`${tag}-editor`);
  entry.card.setConfig(entry.config);
  entry.editor.setConfig(entry.config);
  byId("stage").append(entry.card);
  byId("edit").append(entry.editor);
  entry.editor.addEventListener("config-changed", (event) => {
    entry.config = event.detail.config;
    entry.card.setConfig(entry.config);
    show();
  });
  entry.card.addEventListener("hass-more-info", (event) => {
    byId("say").textContent = `In Home Assistant this opens ${event.detail.entityId}`;
  });
};

installClock();
installForm();
Object.values(CARDS).forEach(addCard);
byId("time").addEventListener("input", (event) => {
  state.minute = Number(event.target.value);
  show();
});
byId("date").addEventListener("change", (event) => {
  if (event.target.value) {
    state.date = event.target.value;
    show();
  }
});
show();
