// The inverter on the front wall: a plain box, or a white one with a screen, lamps, a cover and plugs.
import { isActive } from "../../../shared/power.js";
import { drawBox } from "./box.js";
import { gridColor } from "./part-colors.js";
import { circle } from "./shapes.js";

export const INVERTERS = {
  large: { bottom: 0.47, top: 1.55, half: 0.4, depth: 0.16 },
  medium: { bottom: 0.56, top: 1.36, half: 0.29, depth: 0.13 },
  plain: { bottom: 0.68, top: 1.28, half: 0.16, depth: 0.1 },
};

// Places on the front, as parts of its width from the left and of its height from the top
const FACE = { across: 0.5, down: 0.31, radius: 0.4, flatBelow: 0.8 };
const LAMP_ROW = { first: 0.29, step: 0.14, down: 0.13, radius: 0.036 };
const SCREEN = { left: 0.27, right: 0.73, top: 0.2, bottom: 0.44 };
const LIGHTS = { left: 0.37, right: 0.63, top: 0.265, bottom: 0.375, radius: 0.062 };
const CHART = [
  [0.35, 0.36],
  [0.45, 0.3],
  [0.54, 0.34],
  [0.65, 0.27],
];
const COVER = { left: 0.07, right: 0.93, top: 0.58, bottom: 0.95 };
const SIGN = [
  [0.5, 0.65],
  [0.64, 0.86],
  [0.36, 0.86],
];
const BOLT = [
  [0.515, 0.7],
  [0.48, 0.775],
  [0.52, 0.775],
  [0.49, 0.84],
];
const PLUGS = { large: [0.12, 0.29, 0.46, 0.63, 0.8], medium: [0.14, 0.36, 0.58, 0.8] };
const PLUG = { width: 0.1, height: 0.065 };

const edge = (color, width) => `stroke="${color}" stroke-width="${width}" stroke-linejoin="round"`;

// Drawing on the front of a box
const frontOf = (layer, { from, to, bottom, top, depth }) => {
  const [width, height] = [to - from, top - bottom];
  const at = ([across, down]) => [from + across * width, -depth - 0.004, top - down * height];
  const shape = (points, fill, options) => layer.polygon(points.map(at), fill, options);
  return {
    shape,
    line: (points, color, thickness) =>
      layer.lines([points.map(at)], color, thickness, 'stroke-linejoin="round"'),
    rectangle: ({ left, right, top: start, bottom: end }, fill, options) =>
      shape(
        [
          [left, start],
          [right, start],
          [right, end],
          [left, end],
        ],
        fill,
        options,
      ),
    // radius: a part of the width. flatBelow: where a flat edge cuts it off, as a part of the radius
    disc: ({ across, down, radius, flatBelow = 1 }, fill, options) =>
      shape(
        circle(0, 0, radius).map(([x, y]) => [
          across + x,
          down + (Math.min(y, radius * flatBelow) * width) / height,
        ]),
        fill,
        options,
      ),
  };
};

// The plugs under the box, and the switch on its side
const drawPlugs = (layer, { from, to, bottom, depth }, places, color) => {
  const width = to - from;
  for (const place of places) {
    const left = from + place * width;
    const plug = { from: left, to: left + PLUG.width * width, bottom: bottom - PLUG.height, top: bottom };
    layer.front({ ...plug, y: -depth * 0.7 }, color);
  }
};
const drawSwitch = (layer, { from, bottom, top, depth }, color) => {
  const at = (forward, up) => [from - 0.004, -depth * forward, bottom + up * (top - bottom)];
  layer.polygon([at(0.25, 0.14), at(0.8, 0.14), at(0.8, 0.24), at(0.25, 0.24)], color);
};

// Power from the panels or the battery, the grid, all is well, and the alarm
const lampColors = ({ power, parts, cut }, { alert, cabinet }) => {
  const isOn = [isActive(power.solar) || isActive(power.battery), parts.grid && !cut, !cut];
  return [...isOn.map((on) => (on ? cabinet.lampOn : cabinet.off)), cut ? alert : cabinet.alarmOff];
};

// A light for each part, in its colour while power flows there
const drawLights = (front, { model, palette, scale }) => {
  const { power } = model;
  const { left, right, top, bottom, radius } = LIGHTS;
  const center = [(left + right) / 2, (top + bottom) / 2];
  const lights = [
    { place: [left, top], power: power.solar, color: palette.solar },
    { place: [right, top], power: power.grid, color: gridColor(model, palette) },
    { place: [left, bottom], power: power.battery, color: palette.battery },
    { place: [right, bottom], power: power.home, color: palette.home },
  ];
  lights.forEach(({ place }) => front.line([place, center], palette.cabinet.off, 0.7 * scale));
  lights.forEach(({ place: [across, down], power: flow, color }) =>
    front.disc({ across, down, radius }, isActive(flow) ? color : palette.cabinet.off, 'class="light"'),
  );
};

const drawWhiteInverter = (layer, view, box) => {
  const { model, palette, scale, inverterLook } = view;
  const { cabinet } = palette;
  const isLarge = inverterLook === "large";
  layer.add('<g class="inverter">');
  drawPlugs(layer, box, PLUGS[inverterLook], cabinet.black);
  drawBox(layer, cabinet, box);
  drawSwitch(layer, box, cabinet.black);

  const front = frontOf(layer, box);
  front.disc(FACE, cabinet.face);
  front.rectangle(SCREEN, cabinet.screen, edge(cabinet.screenEdge, 0.9 * scale));
  lampColors(model, palette).forEach((color, index) =>
    front.disc({ ...LAMP_ROW, across: LAMP_ROW.first + index * LAMP_ROW.step }, color, 'class="lamp"'),
  );
  if (isLarge) {
    drawLights(front, view);
  } else {
    front.line(CHART, model.cut ? palette.alert : cabinet.lampOn, 1.1 * scale);
  }
  front.rectangle(COVER, cabinet.cover, edge(cabinet.coverEdge, 0.7 * scale));
  front.shape(SIGN, cabinet.sign, edge(cabinet.signEdge, 0.6 * scale));
  if (isLarge) {
    front.line(BOLT, cabinet.signEdge, 0.8 * scale);
  }
  layer.add("</g>");
};

export const drawInverter = (layer, view) => {
  const { half, ...sizes } = view.inverter;
  const { inverterX } = view.house;
  const box = { ...sizes, from: inverterX - half, to: inverterX + half };
  if (view.inverterLook === "plain") {
    drawBox(layer, view.palette, box);
  } else {
    drawWhiteInverter(layer, view, box);
  }
};
