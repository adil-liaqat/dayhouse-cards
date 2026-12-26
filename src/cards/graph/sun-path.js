// The way of the sun over the day: a dotted arch, the times of sunrise and sunset, and the sun now.
import { EVENING, HORIZON, MORNING, placeOf, sunMinutes } from "../../shared/sun.js";
import { sinceMidnight } from "./texts.js";
import { path, px, text } from "./svg.js";

const TIME_WIDTH = 48;
const PARTS = 60;

// { rise, set } in minutes since midnight, or null where it cannot be known
export const sunOf = (hass, day) => {
  const place = placeOf(hass);
  const [rise, set] = place
    ? [MORNING, EVENING].map((side) => sunMinutes(day, place, HORIZON, side))
    : [null, null];
  return rise === null || set === null
    ? null
    : { rise: sinceMidnight(day, Math.round(rise)), set: sinceMidnight(day, Math.round(set)) };
};

const partOfDay = ({ rise, set }, minute) => (minute - rise) / (set - rise);

// The arch and the sun, under the lines
export const sunArch = ({ sun, now }, frame, { max, y }) => {
  const { rise, set } = sun;
  const heightAt = (minute) => y(Math.sin(partOfDay(sun, minute) * Math.PI) * max);
  const minutes = Array.from({ length: PARTS + 1 }, (_, index) => rise + ((set - rise) * index) / PARTS);
  const arch = `M${minutes.map((minute) => `${px(frame.x(minute))},${px(heightAt(minute))}`).join("L")}`;
  const isUp = now !== null && now > rise && now < set;
  const disc = isUp ? `<circle class="sun" cx="${px(frame.x(now))}" cy="${px(heightAt(now))}" r="6"/>` : "";
  return path(arch, { class: "sun-path" }) + disc;
};

// The times of sunrise and sunset, beside the daylight and over the lines
export const sunTimes = ({ sun: { rise, set }, texts }, frame, { y }) => {
  const timeAt = (minute, side) => {
    const x = frame.x(minute) + side * 4;
    const [start, end] = side < 0 ? [x - TIME_WIDTH, x] : [x, x + TIME_WIDTH];
    const isInside = start > frame.left && end < frame.right;
    const anchor = side < 0 ? "end" : "start";
    return isInside
      ? text(texts.time(minute), { x, y: y(0) - 5, "text-anchor": anchor, class: "sun-time" })
      : "";
  };
  return timeAt(rise, -1) + timeAt(set, 1);
};
