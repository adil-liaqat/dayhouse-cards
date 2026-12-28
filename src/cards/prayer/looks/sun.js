// The path of the sun over the day. The prayers stand where the sun is at that time; at night a moon goes under the
// horizon.
import { minutesOf } from "../../../shared/time.js";
import { boxesView, progressLabel, topView, underView } from "../parts.js";

const LAST_MINUTE = 1439;
// Places along the path: -1 is sunrise, 0 the middle of the day, 1 sunset, and beyond them it is night
const EDGE = 1.5; // midnight
const NIGHT_PRAYER = 1.3; // Fajr and Isha are drawn no further out than this
const SPREAD = 31; // percent of the width between two whole places
const HORIZON = 70; // percent of the height
const RISE = 58; // from the horizon to the top of the path
const NIGHT_DEPTH = 0.42; // the path is flatter under the horizon

const heightAt = (place) => {
  const height = Math.cos((place * Math.PI) / 2);
  return HORIZON - RISE * (height < 0 ? height * NIGHT_DEPTH : height);
};
const pointAt = (place) => ({ x: 50 + place * SPREAD, y: heightAt(place) });

// Between two known times the sun moves evenly
const between = (minute, [fromMinute, from], [toMinute, to]) =>
  from + ((to - from) * (minute - fromMinute)) / Math.max(1, toMinute - fromMinute);

// Gives placeOf(minute of the day) for the times of today
const pathOf = ({ fajr, sunrise, maghrib, isha }) => {
  const [rise, set] = [sunrise, maghrib].map(minutesOf);
  const outside = (minute) => Math.min(NIGHT_PRAYER, Math.abs(((minute - rise) / (set - rise)) * 2 - 1));
  const dawn = minutesOf(fajr);
  const night = minutesOf(isha) < set ? LAST_MINUTE : minutesOf(isha); // after midnight, in the far north
  const stops = [
    [0, -EDGE],
    [dawn, -outside(dawn)],
    [rise, -1],
    [set, 1],
    [night, outside(night)],
    [LAST_MINUTE, EDGE],
  ];
  return (minute) => {
    const next = Math.max(
      1,
      stops.findIndex(([start]) => minute <= start),
    );
    return between(minute, stops[next - 1], stops[next]);
  };
};

const curve = (from, to) => {
  const steps = 40;
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const { x, y } = pointAt(from + ((to - from) * step) / steps);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${points.join("L")}`;
};
const PATH = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path class="night" d="${curve(-EDGE, EDGE)}"/>
  <path class="day" d="${curve(-1, 1)}"/>
  <path class="horizon" d="M0 ${HORIZON}H100"/>
</svg>`;

const dot = (name, place) => {
  const { x, y } = pointAt(place);
  return `<i class="${name}" style="inset-inline-start:${x.toFixed(1)}%;top:${y.toFixed(1)}%"></i>`;
};

const sunView = (model, { t }) => {
  const placeOf = pathOf(model.starts);
  const now = minutesOf(model.now);
  const isDay = model.now >= model.starts.sunrise && model.now < model.starts.maghrib;
  const prayers = model.boxes.map(({ time, state }) => dot(`dot ${state}`, placeOf(minutesOf(time))));
  const eid = model.eidWait ? dot("dot eid", placeOf(minutesOf(model.eidWait))) : "";
  return `<div class="sun" role="img" aria-label="${progressLabel(model, t)}">
    ${PATH}${prayers.join("")}${eid}${dot(isDay ? "orb" : "orb moon", placeOf(now))}
  </div>`;
};

export const sunLook = (model, options) => ({
  top: topView(model, options, "chip"),
  progress: `<div class="bl">${sunView(model, options)}${underView(model)}</div>`,
  prayers: `<div class="ps">${boxesView(model, options)}</div>`,
});
