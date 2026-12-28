// A ring that gets shorter as the time runs out, beside a list of the prayers.
import { esc } from "../../../shared/theme.js";
import { boxesView, progressLabel, shortable, topView } from "../parts.js";

const SIZE = 128;
const WIDTH = 9;
const RADIUS = (SIZE - WIDTH) / 2 - 1;
const LENGTH = 2 * Math.PI * RADIUS;

const circle = (name, dashes = "") =>
  `<circle class="${name}" cx="${SIZE / 2}" cy="${SIZE / 2}" r="${RADIUS}" stroke-width="${WIDTH}"${dashes}/>`;

const dialView = (model, { t }) => {
  const { title, left, note } = model.dial;
  const rest = LENGTH * (1 - model.bar.value / 100);
  return `<div class="dial" role="img" aria-label="${progressLabel(model, t)}">
    <svg viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">
      ${circle("track")}${circle(model.bar.fast ? "rest fst" : "rest", ` stroke-dasharray="${rest.toFixed(1)} ${LENGTH.toFixed(1)}"`)}
    </svg>
    <div><span>${esc(title)}</span><b>${esc(left)}</b><small>${esc(note)}</small></div>
  </div>`;
};

export const ringLook = (model, options) => {
  const { under, eidWait, big } = model;
  const note = eidWait ? { text: big.name } : under;
  const list = options.config.prayer_row ? `<div class="ps">${boxesView(model, options)}</div>` : "";
  return {
    top: `${topView(model, options, "chip")}<div class="rg">${dialView(model, options)}${list}</div>`,
    progress: `<div class="un note">${shortable("span", "", note.text, note.short)}</div>`,
    prayers: "",
  };
};
