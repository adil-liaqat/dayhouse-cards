// Sample readings of the energy sensors: one a minute for the last ten days, and statistics before that.
// Every day is a bit different, but the same day always looks the same.
import { RealDate } from "./clock.js";

const MINUTE = 60000;
const DAY_MINUTES = 1440;
const DAYS_KEPT = 10;
const SUNRISE = 420;
const SUNSET = 1030;
const NO_DATA = { from: 581, to: 626 };
const POWER_CUT = { from: 650, to: 680 };
const SOLAR_DAY = 13; // kWh

const midnightOf = (date) => new RealDate(date.getFullYear(), date.getMonth(), date.getDate());
const isIn = (minute, { from, to }) => minute >= from && minute < to;
// 0 to 1, always the same for a day
const chance = (day, salt) => {
  const value = Math.sin((day / 864e5) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const ripple = (minute, size) => size * Math.sin(minute / 2.3) + size * 0.6 * Math.sin(minute / 7.1);

const solarAt = (day, minute) => {
  if (minute < SUNRISE || minute > SUNSET) {
    return 0;
  }
  const height = Math.sin(((minute - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI);
  return Math.max(0, (2500 + 1100 * chance(day, 1)) * height ** 1.15 + ripple(minute, 45) * height);
};
const pumpAt = (minute) => (isIn(minute, { from: 750, to: 810 }) ? 740 + ripple(minute, 6) : 0);
const acAt = (minute) => (isIn(minute, { from: 1090, to: 1290 }) ? 1080 + ripple(minute, 30) : 0);
const washerAt = (minute) => (isIn(minute, { from: 430, to: 500 }) ? 620 + ripple(minute, 40) : 0);
const homeAt = (minute) => 430 + ripple(minute, 18) + pumpAt(minute) + acAt(minute) + washerAt(minute);
const levelAt = (minute) => {
  if (minute < SUNRISE) {
    return 52 - (minute / SUNRISE) * 20;
  }
  return minute < 960 ? 32 + ((minute - SUNRISE) / 540) * 66 : 98 - ((minute - 960) / 480) * 46;
};
// Above 0 is in use
const batteryAt = (day, minute) => {
  const missing = homeAt(minute) - solarAt(day, minute);
  return missing > 0 ? missing * 0.85 : Math.max(missing, minute < 960 ? -1500 : 0);
};

const READINGS = {
  "sensor.solar_power_1": (day, minute) => solarAt(day, minute) * 0.58,
  "sensor.solar_power_2": (day, minute) => solarAt(day, minute) * 0.42,
  "sensor.home_power": (day, minute) => homeAt(minute),
  "sensor.battery_power": batteryAt,
  "sensor.grid_power": (day, minute) => homeAt(minute) - solarAt(day, minute) - batteryAt(day, minute),
  "sensor.battery_level": (day, minute) => levelAt(minute),
  "sensor.battery_voltage": (day, minute) => 49.6 + levelAt(minute) / 24,
  "sensor.grid_voltage": (day, minute) => (isIn(minute, POWER_CUT) ? 0 : 229 + ripple(minute, 4)),
  "sensor.water_pump_power": (day, minute) => pumpAt(minute),
  "sensor.air_conditioner_power": (day, minute) => acAt(minute),
  "sensor.washing_machine_power": (day, minute) => washerAt(minute),
  "sensor.fridge_power": (day, minute) => (minute % 60 < 22 ? 118 : 0),
};

const stateAt = (id, day, minute) => {
  if (id === "binary_sensor.grid_connected") {
    return isIn(minute, POWER_CUT) ? "off" : "on";
  }
  return isIn(minute, NO_DATA) ? "unavailable" : READINGS[id](day, minute).toFixed(1);
};
const isKnown = (id) => id in READINGS || id === "binary_sensor.grid_connected";

// What history/history_during_period answers
export const sampleHistory = ({ start_time: start, end_time: end, entity_ids: ids }) => {
  const [from, to] = [new RealDate(start), new RealDate(end)];
  const day = midnightOf(from);
  if (midnightOf(new Date()) - day > DAYS_KEPT * 864e5) {
    return {};
  }
  const first = Math.floor((from - day) / MINUTE);
  const last = Math.min(DAY_MINUTES, Math.floor((to - day) / MINUTE));
  const minutes = Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
  return Object.fromEntries(
    ids.filter(isKnown).map((id) => [
      id,
      minutes.map((minute) => ({
        s: stateAt(id, day, minute),
        lu: (Number(day) + minute * MINUTE) / 1000,
      })),
    ]),
  );
};

// kWh of one day for each meter of the Energy dashboard
const METERS = {
  "sensor.solar_energy_1": (day) => SOLAR_DAY * (0.7 + 0.6 * chance(day, 1)) * 0.58,
  "sensor.solar_energy_2": (day) => SOLAR_DAY * (0.7 + 0.6 * chance(day, 1)) * 0.42,
  "sensor.grid_bought": (day) => 3 + 3 * chance(day, 2),
  "sensor.grid_sold": (day) => 4 + 3 * chance(day, 3),
  "sensor.battery_out": (day) => 4 + chance(day, 4),
  "sensor.battery_in": (day) => 5 + chance(day, 4),
};

const hourRow = (id, day, hour) => {
  const start = Number(day) + hour * 60 * MINUTE;
  return { start, end: start + 60 * MINUTE, mean: READINGS[id](day, hour * 60 + 30) };
};
// The average power of a period, from one reading in every hour of its days
const averageOf = (id, days) => {
  const hours = days.flatMap(({ start }) =>
    Array.from({ length: 24 }, (_, hour) => READINGS[id](start, hour * 60 + 30)),
  );
  return hours.reduce((sum, value) => sum + value, 0) / hours.length;
};
const periodsOf = (from, to, period) => {
  const periods = [];
  let start = midnightOf(from);
  while (start < to) {
    const [year, month, date] = [start.getFullYear(), start.getMonth(), start.getDate()];
    const end = period === "month" ? new RealDate(year, month + 1, 1) : new RealDate(year, month, date + 1);
    periods.push({ start, end });
    start = end;
  }
  return periods;
};

// What recorder/statistics_during_period answers
export const sampleStatistics = ({ start_time: from, end_time: to, statistic_ids: ids, period }) => {
  const now = new Date();
  const periods = periodsOf(new RealDate(from), new RealDate(to), period).filter(({ start }) => start <= now);
  if (period === "hour") {
    const hours = Array.from({ length: 24 }, (_, hour) => hour);
    return Object.fromEntries(
      ids
        .filter((id) => id in READINGS)
        .map((id) => [id, hours.map((hour) => hourRow(id, periods[0].start, hour))]),
    );
  }
  const row = (id, { start, end }) => {
    const days = periodsOf(start, Math.min(end, now), "day");
    const values =
      id in METERS
        ? { change: days.reduce((sum, day) => sum + METERS[id](day.start), 0) }
        : { mean: averageOf(id, days) / 1000 }; // the cards ask for kW
    return { start: Number(start), end: Number(end), ...values };
  };
  const known = ids.filter((id) => id in METERS || id in READINGS);
  return Object.fromEntries(known.map((id) => [id, periods.map((span) => row(id, span))]));
};
