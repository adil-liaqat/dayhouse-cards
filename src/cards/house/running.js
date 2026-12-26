// The window with every appliance that is running, the largest first.
import { Dialog, doneButton } from "../../shared/dialog.js";
import { esc } from "../../shared/theme.js";
import { powerText } from "../../shared/power.js";

class RunningAppliances extends Dialog {
  /** running(): the appliances that are on now. showMore(entity) opens one in Home Assistant. */
  constructor(root, running, showMore) {
    super(root, "Running now");
    this.running = running;
    this.showMore = showMore;
  }
  act({ k: entity }) {
    this.close();
    this.showMore(entity);
  }
  html() {
    const running = this.running();
    const total = running.reduce((sum, { power }) => sum + power, 0);
    const rows = running.map(
      ({ entity, name, power }) =>
        `<button type="button" class="row" data-do="more" data-k="${esc(entity)}"><span>${esc(name)}</span><b>${powerText(power)}</b></button>`,
    );
    return `<div class="dh"><span>Running now, ${powerText(total)}</span>${doneButton}</div><div>${rows.join("")}</div>`;
  }
}

// Gives null when a window is open already
export const openRunning = (root, running, showMore) =>
  Dialog.isOpen(root) ? null : new RunningAppliances(root, running, showMore).open();
