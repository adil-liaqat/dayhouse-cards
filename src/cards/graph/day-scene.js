// Everything about the day that is shown, ready to be drawn.
import { peakHours } from "../../shared/energy-settings.js";
import { MIN } from "../../shared/time.js";
import { buildDay } from "./day-model.js";
import { sensorsOf } from "./lines.js";
import { DAY_MINUTES, energyBetween } from "./readings.js";
import { sunOf } from "./sun-path.js";
import { dayTexts, kwhText, sinceMidnight } from "./texts.js";
import { rangeButtons, WHOLE_DAY } from "./zoom.js";

const peakOf = (config, hass, day) => {
  const hours = peakHours(config, hass);
  return hours && { start: sinceMidnight(day, hours.start), end: sinceMidnight(day, hours.end) };
};

export class DayScenes {
  /** history: a DayHistory. id: starts the names inside the SVG. */
  constructor(history, id) {
    this.history = history;
    this.id = id;
  }

  // range: the id of a button, or { from, to }
  make({ hass, config, lines, choices, day, isToday, range, clock }) {
    const history = this.history.get(hass, sensorsOf(lines, config), day);
    const now = isToday ? (Date.now() - day) / MIN : null;
    const peak = peakOf(config, hass, day);
    const buttons = rangeButtons(peak, now ?? DAY_MINUTES);
    const view = typeof range === "string" ? buttons.find(({ id }) => id === range)?.view : range;
    const model = this._model({ hass, config, lines, history, day });
    const options = choices.values;
    const shownView = view || WHOLE_DAY;
    const length = shownView.to - shownView.from;
    return {
      id: this.id,
      status: history.status,
      version: history.version,
      model,
      now,
      peak,
      buttons,
      options,
      view: shownView,
      texts: dayTexts(day, clock),
      shown: lines.map(({ id }) => id).filter((id) => choices.isShown(id)),
      sun: options.sun_path ? sunOf(hass, day) : null,
      isFine: !history.isHourly && length <= options.every_reading * 60 + 1,
    };
  }

  // Worked out again only when there are new readings
  _model({ hass, config, lines, history, day }) {
    const isKnown = this.known?.history === history && this.known.version === history.version;
    if (!isKnown || this.known.lines !== lines) {
      const end = history.loadedTo ? Math.min(DAY_MINUTES, (history.loadedTo - day) / MIN) : 0;
      const model = buildDay({ config, hass, lines, history, end });
      this.known = { history, version: history.version, lines, model };
    }
    return this.known.model;
  }
}

const lastValue = ({ readings }, { to }) =>
  readings.filter(([minute, value]) => value !== null && minute <= to).at(-1)?.[1] ?? null;

// What a line adds up to in the shown part: "14.2 kWh", "4.9 in · 4.0 out"; levels give their last value
export const amountText = (line, view) => {
  if (line.kind !== "power") {
    const value = lastValue(line, view);
    const unit = line.kind === "percent" ? "%" : " V";
    return value === null ? "" : `${value.toFixed(line.digits || 0)}${unit}`;
  }
  if (!line.readings.length) {
    return "";
  }
  const { above, below } = energyBetween(line.slots, view.from, view.to);
  return line.words ? `${above.toFixed(1)} in · ${below.toFixed(1)} out` : kwhText(above);
};
