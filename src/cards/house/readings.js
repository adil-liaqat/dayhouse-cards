// The numbers of the house now, read from the sensors. Power is in kW: battery above 0 is in use, grid above 0 is bought.
import { readPeak } from "../../shared/energy-settings.js";
import { IDLE, isDisconnected, nameOf, readNumber, readPower, readState } from "../../shared/power.js";
import { EVENING, HORIZON, MORNING, placeOf, sunMinutes } from "../../shared/sun.js";
import { isBetween, midnight, minutesOf } from "../../shared/time.js";
import { partsOf, solarSourceId } from "./config.js";
import { readVehicles } from "./vehicles.js";

const NIGHT = { from: 1080, to: 390 }; // 6 PM to 6:30 AM, when the sun is not known

const sum = (values) => {
  const known = values.filter((value) => value !== null);
  return known.length ? known.reduce((total, value) => total + value, 0) : null;
};
const invertIf = (value, isInverted) => (value !== null && isInverted ? -value : value);

const isNight = (hass, now) => {
  const sun = readState(hass, "sun.sun");
  if (sun) {
    return sun.state === "below_horizon";
  }
  const place = placeOf(hass);
  const [sunrise, sunset] = [MORNING, EVENING].map(
    (side) => place && sunMinutes(midnight(now), place, HORIZON, side),
  );
  const minute = minutesOf(now);
  const isKnown = sunrise !== null && sunset !== null;
  return isKnown ? !isBetween(minute, sunrise, sunset) : isBetween(minute, NIGHT.from, NIGHT.to);
};

const readCut = (config, hass) => {
  const state = config.grid ? readState(hass, config.grid_connected) : null;
  return state && isDisconnected(state.state) ? { since: new Date(state.last_changed) } : null;
};

const readAppliances = (config, hass) =>
  config.appliances.map((appliance) => {
    const power = readPower(hass, appliance.entity);
    return { entity: appliance.entity, name: nameOf(hass, appliance), power, isOn: power > IDLE };
  });

const readTotals = (config, hass) =>
  config.totals.map((total) => ({
    entity: total.entity,
    name: nameOf(hass, total),
    value: readNumber(hass, total.entity),
    unit: hass.states[total.entity]?.attributes?.unit_of_measurement || "",
  }));

// From its own sensor, else what the other three give together
const readHome = (config, hass, { solar, battery, grid }) => {
  if (config.home_power) {
    return readPower(hass, config.home_power);
  }
  const supplied = sum([solar, battery, grid]);
  return supplied === null ? null : Math.max(0, supplied);
};

// Each sensor stands for a group of panels
const readSolarSources = (config, hass) =>
  config.solar_power.map((entity, index) => ({
    id: solarSourceId(index),
    name: nameOf(hass, { entity }),
    power: readPower(hass, entity),
  }));

// What goes into each vehicle, and through the charger to all of them
const chargingPower = (vehicles) => ({
  ...Object.fromEntries(vehicles.map(({ id, power }) => [id, power])),
  charger: vehicles.reduce((total, { power }) => total + power, 0),
});

export const readHouse = (config, hass, now) => {
  const parts = partsOf(config);
  const cut = readCut(config, hass);
  const vehicles = readVehicles(config, hass);
  const solarSources = readSolarSources(config, hass);
  const power = {
    solar: parts.solar ? sum(solarSources.map((source) => source.power)) : null,
    battery: parts.battery ? invertIf(readPower(hass, config.battery_power), config.battery_invert) : null,
    grid: parts.grid && !cut ? invertIf(readPower(hass, config.grid_power), config.grid_invert) : null,
    ...chargingPower(vehicles),
  };
  power.home = readHome(config, hass, power);
  if (config.home_without_charging && power.home !== null) {
    power.home = Math.max(0, power.home - power.charger);
  }
  const level = parts.battery ? readNumber(hass, config.battery_level) : null;
  return {
    parts,
    power,
    cut,
    level: level === null ? null : Math.round(Math.max(0, Math.min(100, level))),
    batteryVoltage: parts.battery ? readNumber(hass, config.battery_voltage) : null,
    gridVoltage: parts.grid && !cut ? readNumber(hass, config.grid_voltage) : null,
    peak: readPeak(config, hass, now),
    isNight: isNight(hass, now),
    solarSources,
    vehicles,
    appliances: readAppliances(config, hass),
    totals: config.show_totals ? readTotals(config, hass) : [],
  };
};
