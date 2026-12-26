import { SectionEditor } from "../../shared/editor.js";
import { readEnergyDashboard } from "../../shared/energy-dashboard.js";
import { hasNoSensors, SECTIONS, toConfig, toForm } from "./editor-data.js";

export class DayhouseHouseCardEditor extends SectionEditor {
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
        text: "Please check the sensors. If two words on the card are the wrong way round, turn on the switch for a plus number.",
      };
    }
    return {
      ok: false,
      text: `${this._isEmpty ? "The Energy dashboard has no power sensors. Choose them below." : "No sensors are chosen yet."}
        <button type="button" data-fill>Fill in from the Energy dashboard</button>`,
    };
  }
  async pressed(button) {
    if (button.matches("[data-fill]")) {
      const settings = await readEnergyDashboard(this.hass);
      this._isEmpty = Object.keys(settings).length === 0;
      this.change({ ...this._config, ...settings });
      this.update();
    }
  }
}
