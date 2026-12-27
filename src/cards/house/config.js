// Every setting of the energy house with its default.
import {
  asEntities,
  asEntity,
  asNamedEntities,
  asPeakTime,
  PEAK_TIMES,
  SHARED_SETTINGS,
} from "../../shared/energy-settings.js";
import { asBoolean, asChoice, asInteger } from "../../shared/settings.js";

export const DEFAULTS = {
  solar: true, // these three show a part of the picture once its sensor is set
  battery: true,
  grid: true,
  solar_split: true, // a group of panels for each sensor
  solar_numbers: false, // the power of each group on its panels
  ...SHARED_SETTINGS,
  big_loads_off: 60, // marks on the battery, in percent
  shutdown: 20,
  day_bar: true,
  show_totals: true,
  totals: [], // "sensor.solar_today" or { entity, name }
  car: true, // these two show once a sensor is set
  car_power: "",
  car_level: "",
  car_home: "", // off or away: its place is empty
  car_color: "white",
  motorbike: true,
  motorbike_power: "",
  motorbike_level: "",
  motorbike_home: "",
  vehicle_place: "auto",
  home_without_charging: false, // true: takes the power of the vehicles off the home
  view: "side",
  labels: "top",
  roof: "charcoal",
  walls: "blue",
  inverter: "large",
  battery_look: "line",
  battery_size: "medium",
  grid_line: "path",
  grid_pole: "wires",
  line_style: "dashes",
  arrows: false,
  flow_speed: true, // faster with more power
  line_speed: "normal", // without flow_speed
};

export const LABELS = ["top", "beside", "both"];
export const VIEWS = ["side", "front", "picture", "line", "inside", "blueprint", "ring"];
export const ROOFS = ["charcoal", "terracotta", "slate"];
export const WALLS = ["blue", "white", "sand"];
export const LINE_STYLES = ["dashes", "narrow", "dots", "comets", "lightning", "shooting", "beads", "calm"];
export const LINE_SPEEDS = ["very_slow", "slow", "normal", "fast", "very_fast"];
export const INVERTERS = ["large", "medium", "plain"];
export const BATTERY_LOOKS = ["line", "lamps", "bar"];
export const BATTERY_SIZES = ["small", "medium", "large"];
export const GRID_LINES = ["path", "wire"];
export const GRID_POLES = ["none", "simple", "wires", "transformer", "tower", "cabinet"];
export const CAR_COLORS = ["white", "red", "blue", "grey", "black"];
export const VEHICLE_PLACES = ["auto", "driveway", "front"];
export const VEHICLES = ["car", "motorbike"];
// Which settings of the look a view has; the others belong to the 3D house only
export const FLAT_VIEWS = { picture: ["roof", "walls"], line: [], inside: ["roof"], blueprint: [], ring: [] };
export const has3dHouse = ({ view }) => !(view in FLAT_VIEWS);
const CHOICES = {
  view: VIEWS,
  labels: LABELS,
  roof: ROOFS,
  walls: WALLS,
  inverter: INVERTERS,
  battery_look: BATTERY_LOOKS,
  battery_size: BATTERY_SIZES,
  grid_line: GRID_LINES,
  grid_pole: GRID_POLES,
  line_style: LINE_STYLES,
  line_speed: LINE_SPEEDS,
  car_color: CAR_COLORS,
  vehicle_place: VEHICLE_PLACES,
};
const PERCENT = { min: 0, max: 100 };
const NAMED_LISTS = ["appliances", "totals"];

const normalizeValue = (key, value, fallback) => {
  if (NAMED_LISTS.includes(key)) {
    return asNamedEntities(value);
  }
  if (PEAK_TIMES.includes(key)) {
    return asPeakTime(value, fallback);
  }
  if (CHOICES[key]) {
    return asChoice(value, CHOICES[key], fallback);
  }
  if (typeof fallback === "number") {
    return asInteger(value, PERCENT, fallback);
  }
  if (typeof fallback === "boolean") {
    return asBoolean(value, fallback);
  }
  return Array.isArray(fallback) ? asEntities(value) : asEntity(value);
};

export const normalize = (raw) =>
  Object.fromEntries(
    Object.entries(DEFAULTS).map(([key, fallback]) => [key, normalizeValue(key, raw?.[key], fallback)]),
  );

// The name of a group of panels inside the card
export const solarSourceId = (index) => `solar-${index + 1}`;

// Which parts of the picture there are
export const partsOf = (config) => ({
  solar: config.solar && config.solar_power.length > 0,
  battery: config.battery && Boolean(config.battery_level || config.battery_power),
  grid: config.grid && Boolean(config.grid_power),
});

export const vehiclesOf = (config) =>
  VEHICLES.filter((id) => config[id] && Boolean(config[`${id}_power`] || config[`${id}_level`]));
