// What several flat houses have: the battery, the pole, the panels, the inverter. All as SVG in units of the drawing.
import { IDLE } from "../../../shared/power.js";
import { levelColor } from "../drawing/part-colors.js";
import { isSplit } from "../drawing/panels.js";

export const pathOf = (points) =>
  `M${points.map((point) => point.map((v) => v.toFixed(1)).join(" ")).join("L")}`;

const INSIDE = 3; // from the edge of the battery to its charge
/** The battery as high as it is charged. box: { x, y, width, height } */
export const batteryShape = (
  { x, y, width, height },
  { model, palette },
  { stroke, line = 2, glow = 0.95 },
) => {
  const { flat } = palette;
  const full = height - 2 * INSIDE;
  const topOf = (percent) => y + INSIDE + full * (1 - percent / 100);
  const level = model.level || 0;
  const marks = model.marks.map((percent) => {
    const at = topOf(percent);
    return `M${x + INSIDE} ${at}h5M${x + width - INSIDE - 5} ${at}h5`;
  });
  return [
    `<rect x="${x + width / 2 - 7}" y="${y - 5}" width="14" height="6" rx="2" fill="${stroke}"/>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${flat.battery}" stroke="${stroke}" stroke-width="${line}"/>`,
    `<rect class="charge" x="${x + INSIDE}" y="${topOf(level)}" width="${width - 2 * INSIDE}" height="${(full * level) / 100}" rx="${Math.min(4, (full * level) / 200)}" fill="${levelColor(model.alert, palette)}" fill-opacity="${glow}"/>`,
    `<path d="${marks.join("")}" stroke="${stroke}" stroke-width="1.4"/>`,
  ].join("");
};

const ARMS = [
  { below: 10, half: 16 },
  { below: 22, half: 12 },
];
// wires: how long the wires are that go on to the street
export const poleShape = ({ x, top, ground }, color, { width = 3, wires = 0 } = {}) => {
  const arms = ARMS.map(({ below, half }) => `M${x - half} ${top + below}h${2 * half}`);
  const lines = ARMS.map(({ below, half }) => `M${x + half} ${top + below}q${wires / 2} 8 ${wires} 3`);
  return [
    `<path d="M${x} ${top}V${ground}${arms.join("")}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`,
    wires
      ? `<path class="street" d="${lines.join("")}" stroke="${color}" stroke-width="1.1" fill="none"/>`
      : "",
  ].join("");
};

const SCREEN = { left: 5, top: 5, height: 9 };
export const inverterShape = ({ x, y, width, height }, { model, palette }) => {
  const { cabinet } = palette;
  const [left, top] = [x + SCREEN.left, y + SCREEN.top];
  const chart = `M${left + 2} ${top + 6}l3-3 3 2 4-4`;
  return [
    `<rect class="inverter" x="${x}" y="${y}" width="${width}" height="${height}" rx="3" fill="${cabinet.boxFront[0]}" stroke="${cabinet.coverEdge}"/>`,
    `<rect x="${left}" y="${top}" width="${width - 2 * SCREEN.left}" height="${SCREEN.height}" rx="1.5" fill="${cabinet.black}"/>`,
    `<path d="${chart}" stroke="${model.cut ? palette.alert : cabinet.lampOn}" stroke-width="1.2" fill="none"/>`,
  ].join("");
};

// The groups of panels: one for each sensor, or one for all
export const panelSources = (view) =>
  isSplit(view) ? view.model.solarSources : [{ id: "solar", power: view.model.power.solar }];

const CELLS = [0.25, 0.5, 0.75];
/**
 * Panels as four-sided shapes. at(along, up): a point of the field, both from 0 to 1.
 * Returns [{ id, corners }] for each source, so that each can be tapped
 */
export const panelGroups = (view, at, gap) => {
  const sources = panelSources(view);
  const part = (1 - gap * (sources.length - 1)) / sources.length;
  return sources.map((source, index) => {
    const from = index * (part + gap);
    const to = from + part;
    return { ...source, from, to, corners: [at(from, 0), at(to, 0), at(to, 1), at(from, 1)] };
  });
};
export const panelShapes = (view, at, gap, { frame, rows = [] }) => {
  const { flat } = view.palette;
  return panelGroups(view, at, gap)
    .map(({ from, to, corners, power }) => {
      const across = (part) => from + (to - from) * part;
      const upright = CELLS.map((part) => pathOf([at(across(part), 0), at(across(part), 1)]));
      const level = rows.map((up) => pathOf([at(from, up), at(to, up)]));
      const fill = power >= IDLE ? flat.panel : flat.panelOff;
      return `<path d="${pathOf(corners)}Z" fill="${fill}" stroke="${frame}" stroke-width="1.4" stroke-linejoin="round"/><path d="${[...upright, ...level].join("")}" stroke="${frame}" stroke-width=".8" stroke-opacity=".7"/>`;
    })
    .join("");
};
// The panels as places to tap
export const panelAreas = (view, at, gap) =>
  panelGroups(view, at, gap).map(({ id, corners }) => ({ id, corners }));

// A strip of panels that lies on a slanting roof. Returns at() for the functions above
export const onSlope = ([x1, y1], [x2, y2], thickness) => {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [away, up] = [(y2 - y1) / length, (x1 - x2) / length]; // at a right angle to the roof
  const ABOVE = 2;
  return (along, height) => {
    const distance = ABOVE + thickness * height;
    return [x1 + (x2 - x1) * along + away * distance, y1 + (y2 - y1) * along + up * distance];
  };
};
