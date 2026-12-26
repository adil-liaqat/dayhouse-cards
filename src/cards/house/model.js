// What the house says: the words and colours for its readings. Nothing is drawn here.
import { isActive, powerText } from "../../shared/power.js";
import { minutesOf } from "../../shared/time.js";
import { readHouse } from "./readings.js";

const ALMOST_ALL = 0.97; // of the home's power, to say "all from"
const SHOWN_APPLIANCES = 2;

const durationText = (minutes) => {
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
};

// Where the power of the home comes from: { source, isAll }
const mainSource = ({ power, cut }) => {
  const positive = (value) => Math.max(0, value || 0);
  const home = positive(power.home);
  if (!isActive(home)) {
    return null;
  }
  const solar = Math.min(positive(power.solar), home);
  const battery = Math.min(positive(power.battery), home - solar);
  const rest = home - solar - battery;
  const shares = [
    { source: "solar", share: solar },
    { source: "battery", share: battery },
    { source: cut ? "battery" : "grid", share: rest },
  ].filter(({ share }) => isActive(share));
  const [largest] = shares.sort((a, b) => b.share - a.share);
  return { source: largest.source, isAll: shares.length === 1 || largest.share / home > ALMOST_ALL };
};

// A state is { text, short, tone, icon }. The short text is for narrow cards.
const batteryState = (power) => {
  if (power === null) {
    return { text: "" };
  }
  if (!isActive(power)) {
    return { text: "idle" };
  }
  return power > 0
    ? { text: `in use ${powerText(power)}`, short: "in use", tone: "battery", icon: "down" }
    : { text: `charging ${powerText(power)}`, short: "charging", tone: "battery", icon: "up" };
};

const solarState = (power) => {
  if (power === null) {
    return { text: "" };
  }
  return isActive(power) ? { text: "making", tone: "solar", icon: "sun" } : { text: "no sun" };
};

const homeState = (readings, isPeak) => {
  const main = mainSource(readings);
  const hasSources = Object.values(readings.parts).some(Boolean);
  if (!main || !hasSources) {
    return { text: "" };
  }
  const isPeakGrid = main.source === "grid" && isPeak;
  return {
    text: `${main.isAll ? "all from" : "mostly"} ${main.source}`,
    short: main.source,
    tone: isPeakGrid ? "peak" : main.source,
  };
};

const gridState = ({ power: { grid }, cut }, isPeak) => {
  if (cut) {
    return { text: "no power", short: "cut", tone: "peak", icon: "cross" };
  }
  if (grid === null) {
    return { text: "" };
  }
  if (!isActive(grid)) {
    return { text: isPeak ? "not used" : "idle" };
  }
  if (grid < 0) {
    return { text: "selling", tone: "selling", icon: "out" };
  }
  return isPeak
    ? { text: "at peak", tone: "peak", icon: "in" }
    : { text: "buying", tone: "grid", icon: "in" };
};

const voltageText = (volts, digits) => (volts === null ? "" : `${volts.toFixed(digits)} V`);

const batteryAlert = (level, config) => {
  if (level === null) {
    return "";
  }
  if (level <= config.shutdown) {
    return "critical";
  }
  return level <= config.big_loads_off ? "low" : "";
};
const ALERT_WORDS = { critical: "Shutdown level", low: "Big loads off", "": "" };

// The line at the top. short: the detail for narrow cards.
const topLine = ({ cut, peak }, now, clock) => {
  if (cut) {
    const since = Number.isNaN(Number(cut.since)) ? "no grid power" : `since ${clock(cut.since)}`;
    return { text: "Power cut", detail: since, tone: "alert" };
  }
  if (!peak) {
    return { text: "Now", detail: clock(now), tone: "good" };
  }
  if (peak.isNow) {
    return { text: "Peak hours", detail: `${durationText(peak.minutes)} left`, tone: "alert" };
  }
  return {
    text: peak.isSoon ? "Peak soon" : "Off-peak",
    detail: `peak in ${durationText(peak.minutes)}`,
    short: `in ${durationText(peak.minutes)}`,
    tone: peak.isSoon ? "soon" : "good",
  };
};

// The appliances that use most come first; with room left, those that are off follow. Both keep their usual order.
const chooseAppliances = (all) => {
  const running = all.filter(({ isOn }) => isOn).sort((a, b) => b.power - a.power);
  const candidates = [...running, ...all.filter(({ isOn }) => !isOn)].slice(0, SHOWN_APPLIANCES);
  const shown =
    running.length > SHOWN_APPLIANCES ? candidates : all.filter((item) => candidates.includes(item));
  return { shown, running, more: Math.max(0, running.length - SHOWN_APPLIANCES) };
};

export const houseModel = ({ config, hass, now, clock }) => {
  const readings = readHouse(config, hass, now);
  const { parts, power, cut, level, peak } = readings;
  const isPeak = Boolean(peak?.isNow) && !cut;
  const alert = batteryAlert(level, config);
  const main = mainSource(readings);
  return {
    ...readings,
    isPeak,
    alert,
    alertText: ALERT_WORDS[alert],
    isLit: readings.isNight || Boolean(cut),
    marks: [config.shutdown, config.big_loads_off],
    minute: minutesOf(now),
    top: topLine(readings, now, clock),
    peakBar: peak && config.day_bar ? { start: peak.start, end: peak.end, isNow: isPeak } : null,
    mainSource: main?.source || "",
    columns: [
      parts.battery && {
        id: "battery",
        name: "Battery",
        value: level === null ? "–" : `${level}%`,
        state: batteryState(power.battery),
        extra: voltageText(readings.batteryVoltage, 1),
      },
      parts.solar && {
        id: "solar",
        name: "Solar",
        value: powerText(power.solar),
        state: solarState(power.solar),
      },
      { id: "home", name: "Home", value: powerText(power.home), state: homeState(readings, isPeak) },
      parts.grid && {
        id: "grid",
        name: "Grid",
        value: cut ? "Off" : powerText(power.grid),
        state: gridState(readings, isPeak),
        extra: voltageText(readings.gridVoltage, 0),
      },
    ].filter(Boolean),
    appliances: chooseAppliances(readings.appliances),
  };
};
