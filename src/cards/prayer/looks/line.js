// The day as one line from midnight to midnight, where every prayer has its own stretch and colour.
import { minutesOf } from "../../../shared/time.js";
import { boxesView, progressLabel, topView, underView } from "../parts.js";

const DAY_MINUTES = 1440;
const EID_MINUTES = 30; // how long the Eid prayer is drawn

const share = (minutes) => `${((minutes / DAY_MINUTES) * 100).toFixed(2)}%`;

// A part of the day; one that passes midnight is drawn at both ends of the line
const stretch = (name, from, to) => {
  if (to < from) {
    return stretch(name, from, DAY_MINUTES) + stretch(name, 0, to);
  }
  return `<i class="${name}" style="inset-inline-start:${share(from)};width:${share(to - from)}"></i>`;
};

const prayerStretch = ({ id, from, to }, isNow) =>
  stretch(`p-${id} ${isNow ? "on" : ""}`, minutesOf(from), minutesOf(to));

const eidStretch = ({ eidWait }) => {
  if (!eidWait) {
    return "";
  }
  const start = minutesOf(eidWait);
  return stretch("p-eid on", start, start + EID_MINUTES);
};

const stripView = (model, { clock, t }) => {
  const now = share(minutesOf(model.now));
  const prayers = model.prayers.map((prayer, index) => prayerStretch(prayer, index === model.cur)).join("");
  return `<div class="strip" role="img" aria-label="${progressLabel(model, t)}" style="--at:${now}">
    <span>${clock(model.now, true)}</span>
    <div>${prayers}${eidStretch(model)}</div>
    <i class="mark"></i>
  </div>`;
};

export const lineLook = (model, options) => ({
  top: topView(model, options),
  progress: `<div class="bl">${stripView(model, options)}${underView(model)}</div>`,
  prayers: `<div class="ps">${boxesView(model, options)}</div>`,
});
