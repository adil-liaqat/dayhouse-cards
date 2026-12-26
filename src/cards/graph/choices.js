// What each person has chosen to see, kept on their device. The card's settings are the start; when those
// change, the choices start anew.
const STORAGE = "dayhouse-graph";
export const OPTIONS = ["peak", "power_cuts", "data_gaps", "highest", "sun_path", "slider", "every_reading"];

const startOf = (config) => ({
  chips: config.lines, // lines with a button over the graph
  hidden: [], // of those, the ones switched off for now
  ...Object.fromEntries(OPTIONS.map((name) => [name, config[name]])),
});

const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE)) || {};
  } catch {
    return {};
  }
};

export class Choices {
  constructor(config) {
    this.start = startOf(config);
    this.name = `${config.title}|${JSON.stringify(this.start)}`;
    this.isKept = config.remember;
    this.values = { ...this.start, ...(this.isKept ? readAll()[this.name] : null) };
  }
  change(values) {
    this.values = { ...this.values, ...values };
    this._keep();
  }
  reset() {
    this.values = this.start;
    this._keep();
  }
  _keep() {
    if (!this.isKept) {
      return;
    }
    const all = readAll();
    if (this.values === this.start) {
      delete all[this.name];
    } else {
      all[this.name] = this.values;
    }
    try {
      localStorage.setItem(STORAGE, JSON.stringify(all));
    } catch {
      // no storage in this browser: the choice lasts until the page is closed
    }
  }

  isShown(id) {
    return this.values.chips.includes(id) && !this.values.hidden.includes(id);
  }
  // A button over the graph: hides its line and shows it again, but stays
  toggleLine(id) {
    const { hidden } = this.values;
    this.change({ hidden: hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id] });
  }
  // A switch in the window: adds the button with its line, or takes both away
  toggleChip(id) {
    const { chips, hidden } = this.values;
    const others = (ids) => ids.filter((other) => other !== id);
    this.change({ chips: this.isShown(id) ? others(chips) : [...others(chips), id], hidden: others(hidden) });
  }
}
