// Numbers and dates as they are written on the card.
import { powerText } from "../../shared/power.js";
import { at, MIN } from "../../shared/time.js";
import { DAY_MINUTES } from "./readings.js";

export const kwhText = (value) => `${value.toFixed(value < 99.95 ? 1 : 0)} kWh`;

const capital = (word) => word[0].toUpperCase() + word.slice(1);

// What a line says at a moment: "Solar 3.28 kW", "Charging 900 W", "Battery 76%"
export const lineText = (line, value) => {
  if (line.kind === "percent") {
    return `${line.name.replace(" %", "")} ${value === null ? "–" : `${Math.round(value)}%`}`;
  }
  if (line.kind === "voltage") {
    return `${line.name.replace(" V", "")} ${value === null ? "–" : `${value.toFixed(line.digits)} V`}`;
  }
  if (!line.words || value === null) {
    return `${line.name} ${powerText(value)}`;
  }
  if (Math.abs(value) < 0.001) {
    return `${line.name} idle`;
  }
  return `${capital(value > 0 ? line.words.above : line.words.below)} ${powerText(value)}`;
};

// Texts for minutes since midnight of a day. clock: from makeClock()
export const dayTexts = (day, clock) => {
  const time = (minute) => clock(new Date(Number(day) + Math.round(minute) * MIN));
  const end = (minute) => (minute >= DAY_MINUTES ? "midnight" : time(minute));
  return {
    time,
    hour: (minute) => time(minute).replace(":00 ", " "), // "1 PM", but "13:00"
    span: ({ from, to }) => `${time(from)} – ${end(to)}`,
  };
};

export const lengthText = (minutes) => {
  const whole = Math.max(1, Math.round(minutes));
  return whole < 60 ? `${whole} min` : `${Math.floor(whole / 60)}h ${whole % 60}m`;
};

export const dateText = (date, language, options) => date.toLocaleDateString(language, options);

// A time of the clock as minutes since midnight; they differ on the days the clock is changed
export const sinceMidnight = (day, minute) => (at(day, minute) - day) / MIN;
