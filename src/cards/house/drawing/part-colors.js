// The colour of each part of the house, and of the words about it.
import { isActive } from "../../../shared/power.js";

const STATE_COLORS = {
  battery: "batteryText",
  solar: "solarText",
  grid: "gridText",
  selling: "sellingText",
  peak: "peakText",
};

export const gridColor = ({ power, isPeak }, palette) => {
  if (!isActive(power.grid) || power.grid < 0) {
    return palette.selling;
  }
  return isPeak ? palette.alert : palette.buying;
};
export const levelColor = (alert, palette) =>
  ({ critical: palette.alert, low: palette.low })[alert] || palette.battery;

export const partColor = (id, { model, palette }) => {
  if (id === "battery") {
    return levelColor(model.alert, palette);
  }
  if (id === "grid") {
    return model.cut ? palette.alert : gridColor(model, palette);
  }
  return palette[id];
};
// Of the word about a part; undefined for one without a colour
export const stateColor = ({ tone }, palette) => palette[STATE_COLORS[tone]];
// Of the charge as text; undefined while it is fine
export const chargeTextColor = ({ alert }, palette) =>
  ({ critical: palette.peakText, low: palette.lowText })[alert];
