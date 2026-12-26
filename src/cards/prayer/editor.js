import { SectionEditor } from "../../shared/editor.js";
import { normalize, sensorsOf, TIMES } from "./config.js";
import { SECTIONS, toConfig, toForm } from "./editor-data.js";

export class DayhousePrayerCardEditor extends SectionEditor {
  sections() {
    return SECTIONS;
  }
  toForm(config) {
    return toForm(config);
  }
  toConfig(values, config) {
    return toConfig(values, config);
  }
  found(hass, raw) {
    const config = normalize(raw);
    const sensors = sensorsOf(config, hass);
    const count = TIMES.filter((id) => sensors[id] && hass.states[sensors[id]]).length;
    const ok = count === TIMES.length;
    if (config.source === "sensors") {
      return { ok, text: ok ? "All six sensors are set." : `Choose the sensors: ${count} of 6 are set.` };
    }
    return {
      ok,
      text: ok
        ? "Found <b>Islamic Prayer Times</b>. All six times are filled in."
        : "The <b>Islamic Prayer Times</b> integration was not found. Add it in Home Assistant, or choose your own sensors here.",
    };
  }
}
