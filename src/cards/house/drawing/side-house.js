// The side view: the long wall with the battery and the roof with the panels are towards the viewer.
// See houses.js for what a view consists of.
import { straightAbove } from "./camera.js";
import { CABLE_Y, EAVES, INVERTER_CABLE, WINDOW } from "./dimensions.js";
import { gridLinesOf } from "./grid-line.js";

const LENGTH = 6.4;
const DEPTH = 4.7;
const SLOPE = 0.82; // how much the roof rises for each metre
const OVERHANG = 0.28;
const ROOF_THICKNESS = 0.14;
const MIDDLE = DEPTH / 2;
const RIDGE = EAVES + SLOPE * MIDDLE;
const [LEFT, RIGHT] = [-OVERHANG, LENGTH + OVERHANG];
const INVERTER_X = 2.75;
const WINDOWS = [
  { from: 4.75, to: 5.25 },
  { from: 5.5, to: 6 },
];

const roofHeight = (y) => EAVES + SLOPE * y;
const FRONT_EDGE = roofHeight(-OVERHANG);
const onRoof = (x, y, above) => [x, y, roofHeight(y) + above];

const WALLS = [
  {
    paint: "gable",
    points: [
      [0, 0, 0],
      [0, DEPTH, 0],
      [0, DEPTH, EAVES],
      [0, MIDDLE, RIDGE],
      [0, 0, EAVES],
    ],
  },
  {
    paint: "front",
    points: [
      [0, 0, 0],
      [LENGTH, 0, 0],
      [LENGTH, 0, EAVES],
      [0, 0, EAVES],
    ],
  },
];
const ROOF = [
  {
    paint: "roofEdge", // the far edge
    points: [
      [0, MIDDLE, RIDGE],
      [0, DEPTH, EAVES],
      [0, DEPTH, EAVES - ROOF_THICKNESS],
      [0, MIDDLE, RIDGE - ROOF_THICKNESS],
    ],
  },
  {
    paint: "roof",
    points: [
      [LEFT, -OVERHANG, FRONT_EDGE],
      [RIGHT, -OVERHANG, FRONT_EDGE],
      [RIGHT, MIDDLE, RIDGE],
      [LEFT, MIDDLE, RIDGE],
    ],
  },
  {
    paint: "roofEdge", // the near edge
    points: [
      [LEFT, -OVERHANG, FRONT_EDGE - ROOF_THICKNESS],
      [LEFT, MIDDLE, RIDGE - ROOF_THICKNESS],
      [LEFT, MIDDLE, RIDGE],
      [LEFT, -OVERHANG, FRONT_EDGE],
    ],
  },
  {
    paint: "gutter",
    points: [
      [LEFT, -OVERHANG, FRONT_EDGE - ROOF_THICKNESS],
      [RIGHT, -OVERHANG, FRONT_EDGE - ROOF_THICKNESS],
      [RIGHT, -OVERHANG, FRONT_EDGE],
      [LEFT, -OVERHANG, FRONT_EDGE],
    ],
  },
];

// Leaves the panels on the left, runs down and along the eave, then drops to the inverter
const SOLAR_START = onRoof(0.33, 1.25, 0.06);
const solarRoute = (camera) => {
  const inverter = [INVERTER_X, CABLE_Y, INVERTER_CABLE];
  const eave = -0.07;
  return [
    SOLAR_START,
    onRoof(0.12, 1.25, 0.06),
    onRoof(0.12, eave, 0.06),
    straightAbove(camera, inverter, (x) => onRoof(x, eave, 0.06)),
    straightAbove(camera, inverter, (x) => [x, -OVERHANG - 0.03, FRONT_EDGE + 0.03]),
    inverter,
  ];
};

export const SIDE_HOUSE = {
  eye: [-3.7, -11, 5.7],
  direction: [0.42, 0.907],
  corners: [
    [LEFT, 3, 1],
    [RIGHT, -OVERHANG, FRONT_EDGE],
    [RIGHT, MIDDLE, RIDGE],
    [0, 0, 0],
  ],
  columns: ["battery", "solar", "home", "grid"],
  shadow: [
    [-0.05, -0.3, 0],
    [LENGTH + 0.1, -0.3, 0],
    [LENGTH + 0.2, DEPTH, 0],
    [-0.15, DEPTH, 0],
  ],
  walls: WALLS,
  roof: ROOF,
  panels: { from: 0.45, to: LENGTH - 0.35, low: 0.2, high: MIDDLE - 0.2, at: (x, y) => onRoof(x, y, 0.05) },
  windows: WINDOWS,
  otherWindows: [],
  roofArea: [0.2, 2.1].flatMap((y) => [0.6, LENGTH - 0.6].map((x) => onRoof(x, y, 0))),
  targets: {
    solar: SOLAR_START,
    besideNumbers: SOLAR_START,
    ridge: [3.1, MIDDLE, RIDGE],
    home: [5.375, CABLE_Y, WINDOW.middle],
  },
  batteries: {
    small: { from: 0.5, to: 1.08, bar: { from: 0.57, to: 0.73 } },
    medium: { from: 0.5, to: 1.22, bar: { from: 0.59, to: 0.78 } },
    large: { from: 0.32, to: 1.3, bar: { from: 0.44, to: 0.7 } },
  },
  inverterX: INVERTER_X,
  solarRoute,
  gridLines: gridLinesOf({
    inverterX: INVERTER_X,
    pathPole: { x: 7.35, y: -1.42, height: 3.3 },
    wirePole: { x: 8.15, y: -0.2, height: 3.5 },
    hookX: 6.27,
    sag: 1,
    middle: 4.9,
  }),
  parking: {
    bikeBesideCar: { x: -1.75, y: -0.3 },
    drivewayCorners: (hasBoth) => [[-3.45, 2.5, 0], hasBoth ? [-0.65, -1.1, 0] : [-2.2, -0.25, 0]],
    frontCorners: (y) => [[INVERTER_X - 0.46, y - 0.85, 0]],
  },
};
