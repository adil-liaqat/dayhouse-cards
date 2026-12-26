// The window behind "More": every line, the shading and the tools, each with a switch.
import { Dialog, doneButton } from "../../shared/dialog.js";
import { esc } from "../../shared/theme.js";
import { sampleView } from "./view.js";

const HOURS = [0, 1, 2, 3, 4, 8];
const GROUP_OF_KIND = { power: "Power", percent: "Levels", voltage: "Levels" };
const SHADING = [
  ["peak", "Peak hours"],
  ["power_cuts", "Power cuts"],
  ["data_gaps", "Times without data"],
];
const TOOLS = [
  ["highest", "Highest point of solar"],
  ["sun_path", "Path of the sun"],
  ["slider", "Slider"],
];

const switchRow = ({ action, id, name, isOn, sample = "", value = "" }) =>
  `<button type="button" class="choice" role="switch" aria-checked="${isOn}" data-do="${action}" data-k="${esc(id)}">
    ${sample}<span>${esc(name)}</span><small>${value}</small><i class="switch"></i></button>`;

const group = (name, rows) =>
  rows.length ? `<h3>${name}</h3><div class="group">${rows.join("")}</div>` : "";

class LinesWindow extends Dialog {
  /** source: { choices, lines(): [{ …line, value }], hasPeak, changed() } */
  constructor(root, source) {
    super(root, "Lines and tools");
    this.source = source;
  }
  act({ do: action, k: id, v: value }) {
    const { choices, changed } = this.source;
    const actions = {
      line: () => choices.toggleChip(id),
      option: () => choices.change({ [id]: !choices.values[id] }),
      hours: () => choices.change({ every_reading: Number(value) }),
      reset: () => choices.reset(),
    };
    actions[action]?.();
    changed();
    this.paint();
  }
  html() {
    const { choices, lines, hasPeak } = this.source;
    const all = lines();
    const lineRows = (name) =>
      all
        .filter((line) => (line.isAppliance ? "Appliances" : GROUP_OF_KIND[line.kind]) === name)
        .map((line) =>
          switchRow({ ...line, action: "line", isOn: choices.isShown(line.id), sample: sampleView(line) }),
        );
    const optionRows = (options) =>
      options.map(([id, name]) => switchRow({ action: "option", id, name, isOn: choices.values[id] }));
    return `<div class="dh"><span>Lines and tools</span><button type="button" class="reset" data-do="reset">Reset</button>${doneButton}</div>
      <div class="list" data-keep>
        ${["Power", "Levels", "Appliances"].map((name) => group(name, lineRows(name))).join("")}
        ${group("Shading", optionRows(SHADING.filter(([id]) => id !== "peak" || hasPeak)))}
        ${group("Tools", [...optionRows(TOOLS), this._hoursRow()])}
      </div>`;
  }
  _hoursRow() {
    const chosen = this.source.choices.values.every_reading;
    const buttons = HOURS.map((hours) => {
      const name = hours ? `${hours}h` : "Off";
      return `<button type="button" aria-pressed="${hours === chosen}" data-do="hours" data-v="${hours}">${name}</button>`;
    });
    return `<div class="hours"><span>Every reading<small>when zoomed in this far or more; otherwise averages of 5 minutes</small></span>
      <div class="pick" role="group" aria-label="Every reading">${buttons.join("")}</div></div>`;
  }
}

// Gives null when a window is open already
export const openLines = (root, source) =>
  Dialog.isOpen(root) ? null : new LinesWindow(root, source).open();
