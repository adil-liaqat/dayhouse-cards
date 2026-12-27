// The house as a line drawing, with each number at its place. The blueprint is the same in other colours.
import { isActive, powerText } from "../../../shared/power.js";
import { batteryShape, onSlope, panelAreas, panelShapes, poleShape } from "./shapes.js";
import { columnOf, linesOf, wordOf } from "./text.js";
import { vehicleAreas, vehicleCables, vehicleLabels, vehicleShapes } from "./vehicles.js";
import { stateColor } from "../drawing/part-colors.js";

const GROUND = 232;
const WALLS = { left: 122, right: 278, top: 112 };
const BATTERY = { x: 30, y: 150, width: 42, height: GROUND - 152 };
const POLE = { x: 356, top: 128, ground: GROUND };
const HALF_FULL = 55; // percent; from here on the number stands in the charge, else over it
const PANEL_GAP = 0.055;
const onRoof = onSlope([116, 106], [192, 46], 9);
const SPOTS = {
  car: {
    x: 286,
    ground: GROUND - 1,
    label: { at: [312, 246], room: 104 },
    cable: [
      [WALLS.right, 222],
      [288, 222],
    ],
  },
  motorbike: {
    x: 80,
    ground: GROUND - 1,
    label: { at: [97, 246], room: 90 },
    cable: [
      [WALLS.left, 222],
      [110, 222],
    ],
  },
};

const houseShape = (color, width) => `
  <g fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 ${GROUND}H380" stroke-opacity=".5"/>
    <path d="M${WALLS.left} ${WALLS.top}V${GROUND}M${WALLS.right} ${WALLS.top}V${GROUND}"/>
    <path d="M104 118L200 42L296 118"/>
  </g>`;

const lightInside = ({ windowLight }, isLight) =>
  `<rect class="lit" x="${WALLS.left + 2}" y="${WALLS.top + 2}" width="${WALLS.right - WALLS.left - 4}" height="${GROUND - WALLS.top - 3}" fill="${windowLight}" fill-opacity="${isLight ? 0.16 : 0.08}"/>`;

const batteryLabels = (view) => {
  const column = columnOf(view, "battery");
  if (!column) {
    return [];
  }
  const { model, palette } = view;
  const { battery: power } = model.power;
  const level = {
    id: "level",
    at: [BATTERY.x + BATTERY.width / 2, model.level < HALF_FULL ? 174 : 210],
    anchor: "middle",
    room: BATTERY.width - 6,
    lines: [{ text: column.value, size: 13, weight: 700 }],
  };
  const word = {
    text: column.state.short || wordOf(column, view),
    extra: column.extra,
    size: 10.5,
    weight: 600,
    color: stateColor(column.state, palette),
  };
  const value = {
    text: isActive(power) ? powerText(power) : column.name,
    size: 14,
    weight: 700,
    isValue: true,
  };
  return [level, { id: "battery", at: [18, 127], room: 88, lines: word.text ? [value, word] : [value] }];
};

const PLACES = {
  solar: { at: [18, 58], room: 92, size: 19 },
  home: { at: [200, 160], anchor: "middle", room: WALLS.right - WALLS.left - 14, size: 25 },
  grid: { at: [386, 84], anchor: "end", room: 88, size: 17 },
};

const lineHouse = ({ lineWidth, background = () => "", extras = () => "" }) => ({
  height: ({ model }) => (model.vehicles.length ? 252 : 240),
  background,
  draw: (view) => {
    const { model, palette, isLight } = view;
    const { parts } = model;
    const { line } = palette.flat;
    return [
      model.isLit ? lightInside(palette, isLight) : "",
      houseShape(line, lineWidth),
      parts.solar ? panelShapes(view, onRoof, PANEL_GAP, { frame: line }) : "",
      parts.battery ? batteryShape(BATTERY, view, { stroke: line, line: lineWidth, glow: 0.55 }) : "",
      parts.grid ? poleShape(POLE, model.cut ? palette.alert : line, { width: lineWidth + 0.4 }) : "",
      vehicleShapes(view, SPOTS),
      extras(palette.flat),
    ].join("");
  },
  cables: (view) => [
    {
      id: "solar",
      points: [
        [150, 86],
        [150, 104],
        [200, 104],
        [200, 124],
      ],
    },
    {
      id: "battery",
      points: [
        [BATTERY.x + BATTERY.width, 204],
        [152, 204],
      ],
    },
    {
      id: "grid",
      points: [
        [POLE.x, 204],
        [248, 204],
      ],
    },
    ...vehicleCables(view, SPOTS),
  ],
  cross: [303, 204],
  labels: (view) => [
    ...batteryLabels(view),
    ...Object.entries(PLACES).flatMap(([id, { size, ...place }]) => {
      const column = columnOf(view, id);
      return column ? [{ id, ...place, lines: linesOf(column, view, { size }) }] : [];
    }),
    ...vehicleLabels(view, SPOTS),
  ],
  areas: (view) => [
    { id: "home", box: { x: WALLS.left, y: WALLS.top, width: 156, height: GROUND - WALLS.top } },
    { id: "level", box: BATTERY },
    { id: "grid", box: { x: POLE.x - 18, y: POLE.top, width: 36, height: GROUND - POLE.top } },
    ...panelAreas(view, onRoof, PANEL_GAP),
    ...vehicleAreas(view, SPOTS),
  ],
});

const CELL = 14; // of the paper
const paper = ({ size, scale, palette: { flat } }) => {
  const step = CELL * scale;
  const linesTo = (end, draw) =>
    Array.from({ length: Math.ceil(end / step) }, (_, i) => draw((i * step).toFixed(1)));
  const upright = linesTo(size.width, (x) => `M${x} 0V${size.height}`);
  const level = linesTo(size.height, (y) => `M0 ${y}H${size.width}`);
  return [
    `<rect width="${size.width}" height="${size.height}" fill="${flat.paper}"/>`,
    `<path d="${[...upright, ...level].join("")}" stroke="${flat.grid}" stroke-opacity=".07"/>`,
  ].join("");
};
const measures = ({ measure }) =>
  `<path d="M${WALLS.left} 238H${WALLS.right}M${WALLS.left} 235v6M${WALLS.right} 235v6M302 44V${GROUND - 34}M298 44h8M298 ${GROUND - 34}h8" stroke="${measure}" stroke-width=".8" fill="none"/>`;

export const LINE_HOUSE = lineHouse({ lineWidth: 2.4 });
export const BLUEPRINT_HOUSE = lineHouse({ lineWidth: 1.6, background: paper, extras: measures });
