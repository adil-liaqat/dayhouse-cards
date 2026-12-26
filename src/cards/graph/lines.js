// The lines the graph can show, from the sensors that are set.
import { nameOf } from "../../shared/power.js";

const APPLIANCE_COLORS = ["#4db6ac", "#ffd54f", "#f48fb1", "#90a4ae", "#a1887f", "#7986cb"];

const powerLines = (config) => {
  const batterySign = config.battery_invert ? 1 : -1; // on the graph, charging is above zero
  const gridSign = config.grid_invert ? -1 : 1; // and so is buying
  const solar = config.solar_power.map((id) => ({ id, sign: 1 }));
  const battery = config.battery_power ? [{ id: config.battery_power, sign: batterySign }] : [];
  const grid = config.grid_power ? [{ id: config.grid_power, sign: gridSign }] : [];
  // without its own sensor, the home uses what solar and the grid give, less what the battery takes
  const workedOut = [...solar, ...grid, ...battery.map(({ id, sign }) => ({ id, sign: -sign }))];
  const home = config.home_power ? [{ id: config.home_power, sign: 1 }] : workedOut;
  return [
    { id: "solar", name: "Solar", parts: solar, fill: 0.3, width: 2 },
    { id: "home", name: "Home", parts: home, fill: 0, width: 2, neverNegative: true },
    {
      id: "battery",
      name: "Battery",
      parts: battery,
      fill: 0.22,
      width: 1.5,
      words: { above: "charging", below: "in use" },
    },
    {
      id: "grid",
      name: "Grid",
      parts: grid,
      fill: 0.26,
      width: 1.5,
      words: { above: "buying", below: "selling" },
    },
  ];
};

const levelLines = (config) => [
  { id: "level", name: "Battery %", sensor: config.battery_level, kind: "percent", width: 2, dash: "6 4" },
  {
    id: "voltage",
    name: "Battery V",
    sensor: config.battery_voltage,
    kind: "voltage",
    width: 2,
    dash: "1.5 3",
    digits: 1,
    least: 1,
    step: 1,
    minRange: 4,
  },
  {
    id: "grid_voltage",
    name: "Grid V",
    sensor: config.grid_voltage,
    kind: "voltage",
    width: 1.5,
    digits: 0,
    least: 50, // less than this is a power cut
    step: 10,
    minRange: 40,
  },
];

// Each: { id, name, kind: power | percent | voltage, parts: [{ id, sign }], color, … }
export const availableLines = (config, hass) => {
  const isThere = ({ id }) => Boolean(hass.states[id]);
  const power = powerLines(config).map((line) => ({ ...line, kind: "power" }));
  const levels = levelLines(config).map((line) => ({ ...line, parts: [{ id: line.sensor, sign: 1 }] }));
  const own = [...power, ...levels].map((line) => ({
    ...line,
    color: `var(--${line.id.replace("_", "-")})`,
  }));
  const appliances = config.appliances.map((appliance, index) => ({
    id: appliance.entity,
    name: nameOf(hass, appliance),
    kind: "power",
    parts: [{ id: appliance.entity, sign: 1 }],
    color: APPLIANCE_COLORS[index % APPLIANCE_COLORS.length],
    fill: 0.38,
    width: 1.5,
    isAppliance: true, // drawn only while it uses power
  }));
  return [...own, ...appliances]
    .map((line) => ({ ...line, parts: line.parts.filter(isThere) }))
    .filter((line) => line.parts.length);
};

export const sensorsOf = (lines, config) => [
  ...new Set(
    [...lines.flatMap(({ parts }) => parts.map(({ id }) => id)), config.grid_connected].filter(Boolean),
  ),
];
