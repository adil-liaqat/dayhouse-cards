import { SectionEditor } from "../../shared/editor.js";
import { readEnergyDashboard } from "../../shared/energy-dashboard.js";
import { settingsFromHouse } from "./card.js";
import { hasNoSensors, SECTIONS, toConfig, toForm } from "./editor-data.js";

const SOURCES = {
  house: { read: settingsFromHouse, missing: "There is no Energy house card on this dashboard." },
  dashboard: { read: readEnergyDashboard, missing: "The Energy dashboard has no power sensors." },
};

export class DayhouseGraphCardEditor extends SectionEditor {
  sections() {
    return SECTIONS;
  }
  toForm(config) {
    return toForm(config);
  }
  toConfig(values, config) {
    return toConfig(values, config);
  }
  found(hass, config) {
    if (!hasNoSensors(config)) {
      return {
        ok: true,
        text: "The sensors are set. Everything else can stay as it is.",
      };
    }
    return {
      ok: false,
      text: `${this._missing || "No sensors are chosen yet."}
        <button type="button" data-from="house">Copy from the Energy house card</button>
        <button type="button" data-from="dashboard">Fill in from the Energy dashboard</button>`,
    };
  }
  async pressed(button) {
    const source = SOURCES[button.dataset.from];
    const settings = await source.read(this.hass);
    this._missing = Object.keys(settings).length ? "" : source.missing;
    this.change({ ...this._config, ...settings });
    this.update();
  }
}
