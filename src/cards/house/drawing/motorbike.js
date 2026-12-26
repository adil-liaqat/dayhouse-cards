// The electric motorbike, seen from its side. It faces left. Points are [from its front, height], in metres.
import { drawDisc, drawShadow } from "./shapes.js";

export const MOTORBIKE = { length: 1.5, width: 0.5, height: 0.9 };
const ROUND = 'stroke-linecap="round" stroke-linejoin="round"';
const WHEEL_RADIUS = 0.27;
const WHEELS = [
  [0.27, WHEEL_RADIUS],
  [1.22, WHEEL_RADIUS],
];
const SWINGARM = [WHEELS[1], [0.86, 0.36]];
const FORK = [WHEELS[0], [0.47, 0.8]];
const SEAT = [
  [0.92, 0.6],
  [1.0, 0.71],
  [1.3, 0.75],
  [1.46, 0.86],
  [1.5, 0.82],
  [1.36, 0.66],
  [1.1, 0.56],
];
const BODY = [
  [0.46, 0.64],
  [0.58, 0.82],
  [0.8, 0.84],
  [1.0, 0.7],
  [0.92, 0.58],
  [0.62, 0.55],
];
const BATTERY = { from: 0.57, to: 0.92, bottom: 0.25, top: 0.53 };
const LAMP = [0.39, 0.74];

const rectangle = ({ from, to, bottom, top }) => [
  [from, bottom],
  [from, top],
  [to, top],
  [to, bottom],
];

const drawWheel = (layer, { palette, scale }, [x, y, z]) => {
  const edge = `stroke="${palette.bikeTyreEdge}" stroke-width="${0.8 * scale}"`;
  drawDisc(layer, [x, y + 0.08, z], WHEEL_RADIUS, palette.bikeTyre);
  drawDisc(layer, [x, y, z], WHEEL_RADIUS, palette.bikeTyre, edge);
  drawDisc(layer, [x, y - 0.01, z], 0.17, palette.bikeWheel);
  drawDisc(layer, [x, y - 0.02, z], 0.06, palette.bikeMetal);
};

// The battery between the wheels shows how full it is
const drawBattery = (layer, { palette }, shape, level) => {
  shape(rectangle(BATTERY), palette.bikeBattery);
  if (level === null) {
    return;
  }
  const { from, to, bottom, top } = BATTERY;
  const charge = { from: from + 0.02, to: to - 0.02, bottom, top: bottom + ((top - bottom) * level) / 100 };
  shape(rectangle(charge), palette.vehicle, { out: 0.05, edge: "none" });
};

/** place: { x, y } of its front. level: in percent, or null when it is not known */
export const drawMotorbike = (layer, view, { x, y }, level) => {
  const { palette, scale } = view;
  const at = ([along, z], out = 0) => [x + along, y - out, z];
  const shape = (points, fill, { out = 0.04, edge = fill } = {}) => {
    const options = `stroke="${edge}" stroke-width="${1.2 * scale}" stroke-linejoin="round"`;
    layer.polygon(
      points.map((point) => at(point, out)),
      fill,
      options,
    );
  };
  const bar = (points, out) => {
    const line = points.map((point) => at(point, out));
    layer.lines([line], palette.bikeMetal, 3 * scale, ROUND);
  };
  const shadow = { from: x - 0.05, to: x + MOTORBIKE.length + 0.05, near: y - 0.12, far: y + 0.22 };
  drawShadow(layer, view, shadow, 1.8);
  WHEELS.forEach((wheel) => drawWheel(layer, view, at(wheel)));
  bar(SWINGARM, 0);
  bar(FORK, 0.03);
  shape(SEAT, palette.bikeSeat);
  shape(BODY, layer.gradient(palette.bikeBody), { edge: palette.bikeEdge });
  drawBattery(layer, view, shape, level);
  const handlebar = [at([0.5, 0.88], 0.26), at([0.47, 0.84], 0.03), at([0.5, 0.88], -0.2)];
  layer.lines([handlebar], palette.bikeHandle, 2.2 * scale, ROUND);
  const lampEdge = `stroke="${palette.bikeLampEdge}" stroke-width="${0.9 * scale}"`;
  drawDisc(layer, at(LAMP, 0.05), 0.075, palette.bikeLamp, lampEdge);
};
