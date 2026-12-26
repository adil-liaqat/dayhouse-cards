// Light that shoots along a line and fades where it arrives: jagged like lightning, or smooth.
import { round } from "./layer.js";
import { USUAL_SPEED } from "./speed.js";
import { strokeOf } from "./strokes.js";

const FASTER = 3.2; // than the dashes
const TRAVELS = 0.58; // the part of the time before it has arrived (see the animation in house.css)
const SHORTEST = 2; // seconds at the usual speed, so a short line does not flash
const LONG = 170; // pixels from where on two are on their way
const CORNER_EVERY = 6.5; // pixels between the corners of a bolt
const CORNERS = [2.6, -2.1, 1.3, -3.1, 2.2, -1.2, 3.2, -2.5]; // how far each is beside the line
// From the faint tail to the white tip; the length is a part of 100
const LIGHTS = [
  { length: 46, width: 8, opacity: 0.13 },
  { length: 38, width: 5, opacity: 0.22 },
  { length: 44, width: 1.5, opacity: 0.4 },
  { length: 32, width: 2.2, opacity: 0.6 },
  { length: 20, width: 2.8, opacity: 1 },
  { length: 13, width: 1.4, opacity: 0.95, isWhite: true },
];

const distance = ([x1, y1], [x2, y2]) => Math.hypot(x2 - x1, y2 - y1);
const lengthOf = (points) =>
  points.slice(1).reduce((sum, point, index) => sum + distance(points[index], point), 0);

// The same line with the corners of a bolt. It is the same every time, so it does not jump when a number changes.
export const jaggedPath = (points, scale) => {
  const corners = [points[0]];
  points.slice(1).forEach((end, index) => {
    const start = points[index];
    const length = distance(start, end) || 1;
    const [x, y] = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
    const count = Math.max(1, Math.round(length / (CORNER_EVERY * scale)));
    for (let step = 1; step <= count; step++) {
      const isEnd = step === count && index === points.length - 2;
      const aside = isEnd ? 0 : CORNERS[(corners.length - 1) % CORNERS.length] * scale;
      const along = (length * step) / count;
      corners.push([start[0] + x * along - y * aside, start[1] + y * along + x * aside]);
    }
  });
  return `M${corners.map((corner) => corner.map(round).join(" ")).join("L")}`;
};

/** line: { id, color, isPeak, points of the picture, scale }. path: that the light follows */
export const lightsView = ({ id, color, isPeak, points, scale }, path) => {
  const stroke = strokeOf(path, scale);
  const length = lengthOf(points) / scale;
  const seconds = Math.max(SHORTEST, length / (USUAL_SPEED * FASTER) / TRAVELS);
  const count = length > LONG ? 2 : 1;
  const bolts = Array.from({ length: count }, (_, index) => (-seconds * index) / count);
  return bolts
    .flatMap((delay) =>
      LIGHTS.map((light) => {
        const style = `stroke-dasharray:${light.length}px 300px;--from:${light.length}px;--to:${light.length - 100}px;--time:${seconds.toFixed(2)}s;--delay:${delay.toFixed(2)}s`;
        const options = `pathLength="100" class="flow scaled bolt" data-flow="${id}" style="${style}"`;
        const width = light.width * (isPeak ? 1.3 : 1);
        return stroke(light.isWhite ? "#fff" : color, width, light.opacity, options);
      }),
    )
    .join("");
};
