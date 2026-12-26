// A day of readings as lines, gaps in the data and power cuts. Times are minutes of the day.
import { IDLE, isDisconnected, isUnknown, kilowattsOf } from "../../shared/power.js";
import { addUp, averageSlots, convert, findGaps, spansWhere } from "./readings.js";

const CUT_VOLTAGE = 50; // less than this is a power cut

const valueOf = (line, hass, sensor) => {
  const factor = line.kind === "power" ? kilowattsOf(hass, sensor) : 1;
  return (state) => {
    const value = parseFloat(state) * factor;
    const isTooLow = line.least !== undefined && value < line.least;
    return isTooLow ? null : value;
  };
};

const finish = (line, readings) => {
  if (line.neverNegative) {
    return readings.map(([minute, value]) => [minute, value === null ? null : Math.max(0, value)]);
  }
  if (line.isAppliance) {
    return readings.map(([minute, value]) => [minute, value > IDLE ? value : null]);
  }
  return readings;
};

const lineReadings = (line, { rows, hass, gaps }) => {
  const parts = line.parts
    .filter(({ id }) => rows[id]?.length)
    .map(({ id, sign }) => ({ sign, readings: convert(rows[id], valueOf(line, hass, id), gaps) }));
  return parts.length ? finish(line, addUp(parts)) : [];
};

// From the "connected" sensor, else from the voltage of the grid
const findCuts = (config, rows, end) => {
  const connected = rows[config.grid_connected];
  if (connected?.length) {
    return spansWhere(connected, (state) => (isUnknown(state) ? null : isDisconnected(state)), end);
  }
  const isLow = (state) => (isUnknown(state) ? null : parseFloat(state) < CUT_VOLTAGE);
  return spansWhere(rows[config.grid_voltage] || [], isLow, end);
};

const RESTLESS = ["home", "battery", "grid"];

// The sensors that tell whether there was any data
const watchedSensors = (config, lines, rows) => {
  const ids = (chosen) => [...new Set(chosen.flatMap(({ parts }) => parts.map(({ id }) => id)))];
  const restless = ids(lines.filter(({ id }) => RESTLESS.includes(id)));
  return ids(lines.filter(({ isAppliance }) => !isAppliance))
    .filter((id) => rows[id]?.length)
    .map((id) => ({
      rows: rows[id],
      neverRests: restless.includes(id) && !config.solar_power.includes(id),
    }));
};

// history: from DayHistory. end: the last minute there can be readings for.
export const buildDay = ({ config, hass, lines, history, end }) => {
  const { rows, isHourly } = history;
  const gaps = isHourly ? [] : findGaps(watchedSensors(config, lines, rows), isUnknown, end);
  return {
    end,
    gaps,
    isHourly,
    cuts: findCuts(config, rows, end),
    lines: lines.map((line) => {
      const readings = lineReadings(line, { rows, hass, gaps });
      return { ...line, readings, slots: averageSlots(readings, end) };
    }),
  };
};
