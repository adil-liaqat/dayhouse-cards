// The moving parts: cables with light that travels the way the power goes, the inverter and the battery.
import { isActive } from "../../../shared/power.js";
import { CABLE_Y, WINDOW } from "./dimensions.js";
import { drawBattery } from "./battery.js";
import { drawCable, drawCutCable } from "./cables.js";
import { drawInverter } from "./inverter.js";
import { Layer, round } from "./layer.js";
import { gridColor } from "./part-colors.js";
import { drawChargerFeed, drawVehicles } from "./vehicles.js";

const atHeight = (z) => (x) => [x, CABLE_Y, z];
const beforeWindow = atHeight(WINDOW.middle);

// Each cable from where the power starts when its number is above 0 (the battery and the grid give power then)
const cableRoutes = ({ battery, camera, gridLine, house: { inverterX, solarRoute, windows } }) => ({
  solar: solarRoute(camera),
  battery: [0.62, inverterX - 0.15].map(atHeight(battery.cable)),
  home: [beforeWindow(inverterX + 0.15), beforeWindow(windows[0].from - 0.06)],
  grid: gridLine.route,
});

const drawCables = (layer, view) => {
  const { model, palette } = view;
  const { parts, power, cut, isPeak } = model;
  const routes = cableRoutes(view);
  // from where the power starts to where it goes
  const directed = (id, isReverse) => (isReverse ? [...routes[id]].reverse() : routes[id]);
  if (parts.solar) {
    drawCable(layer, cable("solar", routes.solar, palette.solar, power), view);
  }
  if (parts.battery) {
    drawCable(layer, cable("battery", directed("battery", power.battery < 0), palette.battery, power), view);
  }
  drawCable(layer, cable("home", routes.home, palette.home, power), view);
  if (view.parking) {
    drawChargerFeed(layer, view);
  }
  if (parts.grid && cut) {
    drawCutCable(layer, routes.grid, view);
  } else if (parts.grid) {
    const isSelling = power.grid < 0;
    const grid = cable("grid", directed("grid", isSelling), gridColor(model, palette), power);
    drawCable(layer, { ...grid, isPeak: isPeak && !isSelling }, view);
  }
};
const cable = (id, points, color, power) => ({
  id,
  points,
  color,
  power: power[id],
  isMoving: isActive(power[id]),
});

// An arrow at `to` that points away from `from`
export const drawArrow = (layer, { from, to, color, isLarge }, { card, scale }) => {
  const [x, y] = layer.camera(to);
  const [fromX, fromY] = layer.camera(from);
  const angle = (Math.atan2(y - fromY, x - fromX) * 180) / Math.PI;
  const size = (isLarge ? 5.3 : 4.7) * scale;
  const [back, half, tip, notch] = [-1.15, 0.95, 0.75, -0.75].map((part) => round(part * size));
  layer.add(
    `<path class="arrow" d="M${back} ${-half}L${tip} 0L${back} ${half}L${notch} 0Z" transform="translate(${round(x)} ${round(y)}) rotate(${round(angle)})" fill="${color}" stroke="${card}" stroke-width="${round(1.1 * scale)}" stroke-linejoin="round" paint-order="stroke"/>`,
  );
};

const batteryArrow = ({ battery, house, inverter }, isInUse, color) => {
  const beforeInverter = house.inverterX - inverter.half - 0.14;
  const [from, to] = isInUse ? [beforeInverter - 0.4, beforeInverter] : [2, 1.5];
  const onCable = atHeight(battery.cable);
  return { from: onCable(from), to: onCable(to), color };
};
// The first arrow points to the inverter from below, and stays under it
const gridArrows = ({ gridLine, inverter }, isBuying, color, isLarge) => {
  if (!isBuying) {
    return gridLine.arrows.selling.map((arrow) => ({ ...arrow, color }));
  }
  const [first, ...others] = gridLine.arrows.buying;
  const [x, y, z] = first.to;
  const under = { ...first, to: [x, y, Math.min(z, inverter.bottom - 0.12)] };
  return [under, ...others].map((arrow) => ({ ...arrow, color, isLarge }));
};

// Each line ends in an arrow at the place the power goes to; the long grid line has one more on the way
const drawArrows = (layer, view) => {
  const { model, palette, house, inverter } = view;
  const { parts, power, isPeak } = model;
  const { inverterX } = house;
  const arrows = [];
  if (parts.solar && isActive(power.solar)) {
    const end = inverter.top + 0.12;
    arrows.push({ from: atHeight(end + 0.4)(inverterX), to: atHeight(end)(inverterX), color: palette.solar });
  }
  if (parts.battery && isActive(power.battery)) {
    arrows.push(batteryArrow(view, power.battery > 0, palette.battery));
  }
  if (isActive(power.home)) {
    const window = house.windows[0].from;
    arrows.push({ from: beforeWindow(window - 0.75), to: beforeWindow(window - 0.25), color: palette.home });
  }
  if (parts.grid && isActive(power.grid)) {
    arrows.push(...gridArrows(view, power.grid > 0, gridColor(model, palette), isPeak));
  }
  if (view.parking && isActive(power.charger)) {
    arrows.push({ ...view.parking.arrow, color: palette.vehicle });
  }
  arrows.forEach((arrow) => drawArrow(layer, arrow, view));
};

// A red cross on the cable during a power cut
export const drawCross = (layer, place, { palette, card, scale }) => {
  const [x, y] = layer.camera(place).map(round);
  const half = round(3.6 * scale);
  layer.add(
    `<circle cx="${x}" cy="${y}" r="${round(9 * scale)}" fill="${palette.alert}" stroke="${card}" stroke-width="${round(2 * scale)}"/><path d="M${x - half} ${y - half}l${2 * half} ${2 * half}m0 ${-2 * half}l${-2 * half} ${2 * half}" stroke="#fff" stroke-width="${round(2.2 * scale)}" stroke-linecap="round"/>`,
  );
};

export const drawFlow = (view, id) => {
  const { camera, model, showArrows } = view;
  const layer = new Layer(camera, id);
  drawCables(layer, view);
  drawInverter(layer, view);
  if (model.parts.battery) {
    drawBattery(layer, view);
  }
  if (view.parking) {
    drawVehicles(layer, view);
  }
  if (showArrows) {
    drawArrows(layer, view);
  }
  if (model.parts.grid && model.cut) {
    drawCross(layer, view.gridLine.cross, view);
  }
  return layer.toString();
};
