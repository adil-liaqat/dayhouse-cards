// The electric car and the motorbike: whether they charge, how full they are, and whether they are at home.
import { IDLE, readNumber, readPower, readState } from "../../shared/power.js";
import { vehiclesOf } from "./config.js";

const NAMES = { car: "Electric car", motorbike: "Motorbike" };
const PEOPLE_AND_TRACKERS = /^(device_tracker|person)\./; // "home", or the name of another place
const NOT_HERE = /^(off|no|false|0|away|not[\s_-]?home|unplugged|disconnected|not[\s_-]?connected)$/i;

const isAwayBy = (hass, id) => {
  const state = readState(hass, id)?.state;
  if (state === undefined) {
    return false; // without an answer the vehicle stays in the picture
  }
  return PEOPLE_AND_TRACKERS.test(id) ? state !== "home" : NOT_HERE.test(state);
};

// Shorter than the numbers over the house: "3.6 kW"
const shortPower = (power) => (power < 0.9995 ? `${Math.round(power * 1000)} W` : `${power.toFixed(1)} kW`);

// For narrow cards: one number
const shortTextOf = ({ level, power, isCharging, isAway }) => {
  if (isAway) {
    return "Away";
  }
  if (level !== null) {
    return `${level}%`;
  }
  return isCharging ? shortPower(power) : "Idle";
};

const textOf = ({ level, power, isCharging, isAway }) => {
  const percent = level === null ? "" : `${level}%`;
  if (isCharging) {
    return [percent, shortPower(power)].filter(Boolean).join(" · ");
  }
  if (isAway) {
    return ["Away", percent].filter(Boolean).join(" · ");
  }
  return level === 100 ? "Full" : percent || "Not charging";
};

const readVehicle = (config, hass, id) => {
  const power = Math.max(0, readPower(hass, config[`${id}_power`]) ?? 0);
  const level = readNumber(hass, config[`${id}_level`]);
  const isCharging = power >= IDLE;
  const vehicle = {
    id,
    name: NAMES[id],
    power,
    level: level === null ? null : Math.round(Math.max(0, Math.min(100, level))),
    isCharging,
    isAway: !isCharging && isAwayBy(hass, config[`${id}_home`]),
  };
  return { ...vehicle, text: textOf(vehicle), short: shortTextOf(vehicle) };
};

export const readVehicles = (config, hass) => vehiclesOf(config).map((id) => readVehicle(config, hass, id));
