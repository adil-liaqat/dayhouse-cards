// The front view: a corner of the house is towards the viewer. On its left the long side with the garage and the
// roof with the panels, on its right the gable with the battery. See houses.js for what a view consists of.
import { straightAbove } from "./camera.js";
import { CABLE_Y, EAVES, INVERTER_CABLE, WINDOW } from "./dimensions.js";
import { gridLinesOf } from "./grid-line.js";

const WIDTH = 5.8; // of the gable
const LENGTH = 5.3;
const SLOPE = 0.7; // how much the roof rises for each metre
const OVERHANG = 0.3;
const ROOF_THICKNESS = 0.15;
const SHADE = 0.34; // how far the shade of the roof reaches down
const MIDDLE = WIDTH / 2;
const RIDGE = EAVES + SLOPE * MIDDLE;
const [NEAR, FAR] = [-OVERHANG, LENGTH + OVERHANG];
const INVERTER_X = 2.9;
const WINDOWS = [{ from: 4.62, to: 5.22 }];

const roofHeight = (x) => EAVES + SLOPE * Math.min(x, WIDTH - x);
const LOW_EDGE = roofHeight(-OVERHANG);
const onRoof = (x, y, above) => [x, y, roofHeight(x) + above];

// A window at a place along a wall: on the long side, or on the gable
const onSide = (along, z, out) => [-out, along, z];
const onGable = (along, z, out) => [along, -out, z];

const WALLS = [
  {
    paint: "gable",
    points: [
      [0, 0, 0],
      [0, LENGTH, 0],
      [0, LENGTH, EAVES],
      [0, 0, EAVES],
    ],
  },
  {
    paint: "front",
    points: [
      [0, 0, 0],
      [WIDTH, 0, 0],
      [WIDTH, 0, EAVES],
      [MIDDLE, 0, RIDGE],
      [0, 0, EAVES],
    ],
  },
];
// The edge of the roof over the gable, between two of its points
const gableEdge = ([x, z], [otherX, otherZ]) => ({
  paint: "roofEdge",
  points: [
    [x, NEAR, z],
    [otherX, NEAR, otherZ],
    [otherX, NEAR, otherZ - ROOF_THICKNESS],
    [x, NEAR, z - ROOF_THICKNESS],
  ],
});
const ROOF = [
  {
    paint: "roof",
    points: [
      [-OVERHANG, NEAR, LOW_EDGE],
      [-OVERHANG, FAR, LOW_EDGE],
      [MIDDLE, FAR, RIDGE],
      [MIDDLE, NEAR, RIDGE],
    ],
  },
  {
    paint: "gutter",
    points: [
      [-OVERHANG, NEAR, LOW_EDGE],
      [-OVERHANG, FAR, LOW_EDGE],
      [-OVERHANG, FAR, LOW_EDGE - ROOF_THICKNESS],
      [-OVERHANG, NEAR, LOW_EDGE - ROOF_THICKNESS],
    ],
  },
  gableEdge([MIDDLE, RIDGE], [WIDTH + OVERHANG, LOW_EDGE]),
  gableEdge([-OVERHANG, LOW_EDGE], [MIDDLE, RIDGE]),
];

// Leaves the panels over the gable, drops from the edge of the roof to the wall, then goes to the inverter
const solarRoute = (camera) => {
  const onWall = [2, CABLE_Y, 1.72];
  const edge = straightAbove(camera, onWall, (x) => onRoof(x, NEAR - 0.02, 0));
  const [x, y, z] = edge;
  return [
    onRoof(x, 0.75, 0.06),
    onRoof(x, NEAR, 0.05),
    [x, y, z - ROOF_THICKNESS],
    onWall,
    [INVERTER_X, CABLE_Y, onWall[2]],
    [INVERTER_X, CABLE_Y, INVERTER_CABLE],
  ];
};

export const FRONT_HOUSE = {
  eye: [-7.6, -12.6, 7.3],
  direction: [0.58, 0.815],
  corners: [
    [-OVERHANG, FAR, LOW_EDGE],
    [-OVERHANG, LENGTH, 0],
    [0, 0, 0],
    [WIDTH, 0, 0],
    [WIDTH + OVERHANG, NEAR, LOW_EDGE],
    [MIDDLE, FAR, RIDGE],
    [MIDDLE, NEAR, RIDGE],
  ],
  columns: ["solar", "battery", "home", "grid"], // so the lines to the picture do not cross
  shadow: [
    [-0.35, -0.35, 0],
    [WIDTH + 0.2, -0.35, 0],
    [WIDTH + 0.3, LENGTH, 0],
    [-0.35, LENGTH + 0.1, 0],
  ],
  walls: WALLS,
  // on the long side, under the roof
  shade: [
    [-0.004, 0, EAVES],
    [-0.004, LENGTH, EAVES],
    [-0.004, LENGTH, EAVES - SHADE],
    [-0.004, 0, EAVES - SHADE],
  ],
  roof: ROOF,
  // along the ridge, and up the roof
  panels: {
    from: 0.4,
    to: LENGTH - 0.4,
    low: 0.22,
    high: MIDDLE - 0.24,
    at: (y, x) => onRoof(x, y, 0.05),
    isFromRight: true, // `from` is at the right of the picture
  },
  windows: WINDOWS,
  otherWindows: [
    { at: onSide, from: 3.65, to: 4.5, ...WINDOW },
    { at: onGable, from: MIDDLE - 0.28, to: MIDDLE + 0.28, bottom: 2.28, top: 2.95 },
  ],
  roofArea: [0.4, MIDDLE - 0.4].flatMap((x) => [0.8, LENGTH - 0.8].map((y) => onRoof(x, y, 0))),
  targets: {
    besideNumbers: onRoof(MIDDLE - 0.24, LENGTH - 0.75, 0.05),
    ridge: [MIDDLE, 2.7, RIDGE],
    solar: onRoof(1.4, 2.9, 0.05),
    home: [WINDOWS[0].from + 0.3, CABLE_Y, WINDOW.top - 0.1],
  },
  batteries: {
    small: { from: 0.4, to: 0.86, bar: { from: 0.47, to: 0.62 } },
    medium: { from: 0.4, to: 0.94, bar: { from: 0.48, to: 0.65 } },
    large: { from: 0.34, to: 0.96, bar: { from: 0.43, to: 0.63 } },
  },
  inverterX: INVERTER_X,
  solarRoute,
  gridLines: gridLinesOf({
    inverterX: INVERTER_X,
    pathPole: { x: 6.8, y: -1.75, height: 3.1 },
    wirePole: { x: 7.5, y: -0.5, height: 3.5 },
    hookX: WIDTH - 0.13,
    sag: 0.8,
    middle: 4.7,
  }),
  parking: {
    bikeBesideCar: { x: -2.9, y: 0.1 },
    drivewayCorners: () => [
      [-3.6, 0.85, 0],
      [-3.6, 2.7, 0],
      [-3, 0.1, 0],
    ],
    frontCorners: (y, hasBoth) => [
      [3.45, y - 0.85, 0],
      [6.75, y - 0.75, 0],
      ...(hasBoth ? [[0.85, y - 0.85, 0]] : []),
    ],
  },
};
