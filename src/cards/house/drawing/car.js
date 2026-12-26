// The electric car. It faces left. Its shape is given by lines on its side: [from its nose, height], in metres.
import { drawDisc, drawShadow, mix, smooth } from "./shapes.js";

export const CAR = { length: 2.75, width: 1.25, height: 1.02 };
const BLACK = "#000000";
const BOTTOM = 0.19;
const CABIN_INSET = 0.12; // the cabin is narrower than the body
const WHEELS = [0.53, 2.17];
const WHEEL = { middle: 0.25, arch: 0.285, tyre: 0.25, rim: 0.185, hub: 0.035 };
const SPOKES = 5;
const LEVEL_BAR = { from: 0.9, length: 0.9, height: 0.31 };

const BODY = smooth([
  [0.05, BOTTOM],
  [0.01, 0.33],
  [0.03, 0.46],
  [0.14, 0.555],
  [0.42, 0.635],
  [0.86, 0.72],
  [1.4, 0.765],
  [2.0, 0.785],
  [2.45, 0.775],
  [2.7, 0.735],
  [2.745, 0.6],
  [2.73, 0.4],
  [2.68, BOTTOM],
]);
const CABIN = smooth([
  [0.74, 0.69],
  [1.0, 0.845],
  [1.27, 0.965],
  [1.55, 1.02],
  [1.85, 1.015],
  [2.12, 0.955],
  [2.38, 0.86],
  [2.64, 0.755],
]);
const SIDE_WINDOW = smooth([
  [0.97, 0.757],
  [1.13, 0.86],
  [1.33, 0.945],
  [1.57, 0.983],
  [1.84, 0.975],
  [2.07, 0.92],
  [2.25, 0.85],
  [2.36, 0.795],
]);
const CABIN_BOTTOM = [
  [2.64, 0.74],
  [0.74, 0.68],
];
const SILL = [
  [0.2, BOTTOM],
  [2.6, BOTTOM],
  [2.58, 0.245],
  [0.22, 0.245],
];
const FRONT_LAMP = [
  [0.045, 0.485],
  [0.09, 0.54],
  [0.36, 0.605],
  [0.24, 0.53],
];
const REAR_LAMP = [
  [2.52, 0.675],
  [2.742, 0.655],
  [2.743, 0.615],
  [2.58, 0.64],
];
const MIRROR = [
  [0.99, 0.765],
  [1.13, 0.775],
  [1.14, 0.83],
  [1.02, 0.82],
];
const PILLAR = [
  [1.62, 0.985],
  [1.66, 0.78],
];
const DOOR_LINES = [
  [
    [0.98, 0.735],
    [0.94, 0.55],
    [1.0, 0.26],
  ],
  [
    [1.66, 0.775],
    [1.66, 0.26],
  ],
  [
    [2.3, 0.775],
    [2.12, 0.56],
  ],
];
const HANDLES = [1.42, 2.02].map((start) => [
  [start, 0.675],
  [start + 0.14, 0.68],
]);

// Points of the near side as points of the house. out: how far before the side, towards the viewer
const nearSide =
  ({ x, y }) =>
  (points, out = 0) =>
    points.map(([along, z]) => [x + along, y - out, z]);

// The surface over a line of the side, from the near to the far side; only the pieces that face the viewer.
// colorOf(up): up is 1 for a level piece and 0 for an upright one
const drawSurface = (layer, eye, { x, y }, line, inset, colorOf) => {
  const [near, far] = [y + inset, y + CAR.width - inset];
  line.slice(1).forEach(([nextAlong, nextZ], index) => {
    const [along, z] = line[index];
    const [run, rise] = [nextAlong - along, nextZ - z];
    const isVisible = run * (eye[2] - z) - rise * (eye[0] - x - along) > 0;
    if (!isVisible) {
      return;
    }
    const color = colorOf(Math.max(0, run / Math.hypot(run, rise)));
    const piece = [
      [x + along, near, z],
      [x + nextAlong, near, nextZ],
      [x + nextAlong, far, nextZ],
      [x + along, far, z],
    ];
    layer.polygon(piece, color, `stroke="${color}" stroke-width=".6"`); // the stroke hides the joints
  });
};

// The thin lamps at the front, and the dark opening low in the bumper
const drawNose = (layer, { palette }, { x, y }) => {
  const [near, far] = [y, y + CAR.width];
  const lamps = [
    [0.03, 0.33],
    [CAR.width - 0.33, CAR.width - 0.03],
  ];
  for (const [from, to] of lamps) {
    const lamp = [
      [x + 0.033, near + from, 0.485],
      [x + 0.033, near + to, 0.5],
      [x + 0.078, near + to, 0.535],
      [x + 0.078, near + from, 0.535],
    ];
    layer.polygon(lamp, palette.carLamp);
  }
  const opening = [
    [x + 0.035, near + 0.2, 0.22],
    [x + 0.035, far - 0.2, 0.22],
    [x + 0.012, far - 0.3, 0.31],
    [x + 0.012, near + 0.3, 0.31],
  ];
  layer.polygon(opening, mix(palette.carPaint.shade, BLACK, 0.55));
};

const drawSide = (layer, { palette }, place) => {
  const { shade, side, shine } = palette.carPaint;
  const points = nearSide(place);
  layer.polygon(points(BODY), layer.gradient([mix(side, shine, 0.55), mix(side, shade, 0.45)]));
  layer.polygon(points(SILL, 0.005), mix(shade, BLACK, 0.6));
  layer.polygon(points(FRONT_LAMP, 0.005), palette.carLamp);
  layer.polygon(points(REAR_LAMP, 0.005), palette.carRearLamp);
};

// One arc of glass from the windscreen to the back
const drawCabin = (layer, { house, palette, scale }, place) => {
  const { carPaint, carGlass, carGlassShine, carWindow } = palette;
  const points = nearSide(place);
  drawSurface(layer, house.eye, place, CABIN, CABIN_INSET, (up) => mix(carGlass, carGlassShine, up * 0.75));
  layer.polygon(points([...CABIN, ...CABIN_BOTTOM], -CABIN_INSET), mix(carPaint.side, carPaint.shine, 0.5));
  const glass = layer.gradient([mix(carWindow, carGlassShine, 0.35), carWindow]);
  layer.polygon(points(SIDE_WINDOW, 0.01 - CABIN_INSET), glass);
  layer.lines([points(PILLAR, 0.02 - CABIN_INSET)], mix(carPaint.side, BLACK, 0.75), 1.5 * scale);
};

const drawDoors = (layer, { palette, scale }, place) => {
  const { shade, side, shine } = palette.carPaint;
  const points = nearSide(place);
  const seam = mix(side, shade, 0.85);
  layer.lines(
    DOOR_LINES.map((line) => points(line, 0.006)),
    seam,
    0.6 * scale,
  );
  layer.lines(
    HANDLES.map((line) => points(line, 0.007)),
    seam,
    1.3 * scale,
    'stroke-linecap="round"',
  );
  layer.polygon(points(MIRROR, 0.06), mix(side, shine, 0.3));
};

const drawWheel = (layer, { palette }, x, y) => {
  const at = (out) => [x, y - out, WHEEL.middle];
  drawDisc(layer, at(0.008), WHEEL.arch, mix(palette.carPaint.shade, BLACK, 0.75));
  drawDisc(layer, at(0.02), WHEEL.tyre, palette.carTyre);
  drawDisc(layer, at(0.03), WHEEL.rim, palette.carRim);
  for (let spoke = 0; spoke < SPOKES; spoke++) {
    const turn = (spoke / SPOKES) * 2 * Math.PI + 0.3;
    const point = (radius, angle) => [
      x + Math.cos(turn + angle) * radius,
      y - 0.035,
      WHEEL.middle + Math.sin(turn + angle) * radius,
    ];
    layer.polygon([point(0.06, 0.62), point(0.165, 0.34), point(0.165, 0.92)], palette.carSpokes);
  }
  drawDisc(layer, at(0.04), WHEEL.hub, palette.carSpokes);
};

// How full it is: a line of light along the sill
const drawLevel = (layer, { palette, scale }, place, level) => {
  const { from, length, height } = LEVEL_BAR;
  const bar = (percent, color, width, opacity = 1) => {
    const line = [
      [from, height],
      [from + (length * percent) / 100, height],
    ];
    const options = `stroke-linecap="round" stroke-opacity="${opacity}"`;
    layer.lines([nearSide(place)(line, 0.03)], color, width * scale, options);
  };
  bar(100, mix(palette.carPaint.shade, BLACK, 0.45), 3.4);
  bar(level, palette.vehicle, 6.4, 0.3);
  bar(level, palette.vehicle, 2.8);
};

/** place: { x, y } of the corner nearest to the viewer. level: in percent, or null when it is not known */
export const drawCar = (layer, view, place, level) => {
  const { x, y } = place;
  const { shade, shine } = view.palette.carPaint;
  const shadow = { from: x - 0.1, to: x + CAR.length + 0.1, near: y - 0.12, far: y + CAR.width + 0.05 };
  drawShadow(layer, view, shadow, 2.6);
  for (const wheel of WHEELS) {
    drawDisc(layer, [x + wheel, y + CAR.width - 0.05, WHEEL.middle], WHEEL.tyre, view.palette.carTyre);
  }
  drawSurface(layer, view.house.eye, place, BODY, 0, (up) => mix(shade, shine, 0.15 + up * 0.85));
  drawNose(layer, view, place);
  drawSide(layer, view, place);
  drawCabin(layer, view, place);
  drawDoors(layer, view, place);
  WHEELS.forEach((wheel) => drawWheel(layer, view, x + wheel, y));
  if (level !== null) {
    drawLevel(layer, view, place, level);
  }
};
