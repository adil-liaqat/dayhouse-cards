import { SectionEditor } from "../../shared/editor.js";
import { SECTIONS, toConfig, toForm } from "./editor-data.js";

export class DayhouseCalendarCardEditor extends SectionEditor {
  sections() {
    return SECTIONS;
  }
  toForm(config) {
    return toForm(config);
  }
  toConfig(values, config) {
    return toConfig(values, config);
  }
  found(hass) {
    const count = Object.keys(hass.states).filter((id) => id.startsWith("calendar.")).length;
    if (!count) {
      return { ok: true, text: "No calendars were found. The card works without them." };
    }
    const calendars = count === 1 ? "1 calendar" : `${count} calendars`;
    return { ok: true, text: `Found <b>${calendars}</b>. You can also use the card with none.` };
  }
}
