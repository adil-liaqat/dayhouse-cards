// The prayer card as HTML, from the model. How the times are drawn is up to the chosen look.
import { askView } from "../../shared/moon.js";
import { esc } from "../../shared/theme.js";
import { lineLook } from "./looks/line.js";
import { ringLook } from "./looks/ring.js";
import { skyBackground } from "./looks/sky.js";
import { sunLook } from "./looks/sun.js";
import { tableLook } from "./looks/table.js";
import { barView, boxesView, topView, underView } from "./parts.js";
import { SKYLINE } from "./skyline.js";

const barLook = (model, options) => ({
  top: topView(model, options, options.config.look === "sky" ? "chip" : ""),
  progress: `<div class="bl">${barView(model, options)}${underView(model)}</div>`,
  prayers: `<div class="ps">${boxesView(model, options)}</div>`,
});

// Each gives { top, progress, prayers }; the settings can leave out the last two
const LOOKS = { bar: barLook, sky: barLook, sun: sunLook, line: lineLook, ring: ringLook, table: tableLook };

const backgroundView = ({ eid }, { look, skyline }) =>
  `${look === "sky" ? skyBackground(eid && skyline) : ""}${eid && skyline ? SKYLINE : ""}`;

// options: { config, clock, canEdit }. canEdit: an admin may change the iqamah times on the card.
export const prayerView = (model, options) => {
  const { config, t } = options;
  const { top, progress, prayers } = LOOKS[config.look](model, options);
  return `${backgroundView(model, config)}
  <div class="z ${config.size === "auto" ? "auto" : ""}">
    ${config.title ? `<h3>${esc(config.title)}</h3>` : ""}
    ${top}
    ${config.progress_bar ? progress : ""}
    ${config.prayer_row ? prayers : ""}
  </div>
  ${model.moon ? askView(model.moon.title, t) : ""}`;
};

// What people see before the six times are known. sensors: the ones that were found; missing: names of times.
export const missingView = ({ sensors, missing, source }, t) => {
  const message = (title, text) => `<div class="none"><b>${esc(title)}</b><span>${esc(text)}</span></div>`;
  if (Object.keys(sensors).length) {
    return message(t("missing.some"), t("missing.waiting", { names: missing.join(t("comma")) }));
  }
  return message(t("missing.all"), t(source === "auto" ? "missing.auto" : "missing.sensors"));
};
