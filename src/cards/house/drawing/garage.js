// The garage in the gable: with its door closed, or open with the light on and a driveway before it.
import { onGable } from "./box.js";
import { onGround } from "./shapes.js";

const DOOR = { from: 0.7, to: 2.8, bottom: 0, top: 1.45 };
const SLATS = 9;
const OUT = 0.01; // a little before the wall, so it is drawn on it
const INSIDE = 2.6; // how deep the garage is
const FRAME = 0.09;
const SHELVES = { heights: [0.62, 0.95], from: 0.7, to: 2.1 };
const JOINTS = [-0.9, -1.8, -2.7]; // of the driveway

const across = (z, out) => [
  [-out, DOOR.from, z],
  [-out, DOOR.to, z],
];

export const drawClosedGarage = (layer, { palette }) => {
  const slats = Array.from({ length: SLATS - 1 }, (_, index) =>
    across((DOOR.top * (index + 1)) / SLATS, OUT),
  );
  layer.polygon(onGable(DOOR, OUT), palette.garage);
  layer.lines(slats, palette.garageLines, 1);
};

// The paving, with some light from the garage on it
export const drawDriveway = (layer, { palette, scale }) => {
  const paving = [
    [-3.6, 0.85, 0],
    [0, 0.7, 0],
    [0, 2.8, 0],
    [-3.6, 2.65, 0],
  ];
  const joints = JOINTS.map((x) => [
    [x, 0.75, 0],
    [x, 2.75, 0],
  ]);
  const light = [
    [0, DOOR.from, 0],
    [0, DOOR.to, 0],
    [-1.5, DOOR.to + 0.15, 0],
    [-1.5, DOOR.from - 0.1, 0],
  ];
  layer.polygon(paving, palette.path);
  layer.lines(joints, palette.pathJoints, 0.9 * scale);
  const blur = `filter="${layer.blur(8 * scale)}"`;
  layer.polygon(light, palette.garageLight, `fill-opacity="${palette.garageLightOpacity}" ${blur}`);
};

const drawInside = (layer, { palette, scale }) => {
  const { from, to, top } = DOOR;
  const farWall = [
    [0, to, 0],
    [INSIDE, to, 0],
    [INSIDE, to, top],
    [0, to, top],
  ];
  const floor = onGround({ from: 0, to: INSIDE, near: from, far: to });
  const ceiling = floor.map(([x, y]) => [x, y, top]);
  const shelves = SHELVES.heights.map((z) => [
    [SHELVES.from, to - 0.03, z],
    [SHELVES.to, to - 0.03, z],
  ]);
  const lamp = [
    [0.5, 1.75, top - 0.06],
    [1.6, 1.75, top - 0.06],
  ];
  layer.polygon(onGable(DOOR, -INSIDE), layer.gradient(palette.garageBack));
  layer.polygon(farWall, layer.gradient(palette.garageWall));
  layer.polygon(floor, palette.garageFloor);
  layer.polygon(ceiling, palette.garageCeiling);
  layer.lines(shelves, palette.garageShelves, 1.6 * scale);
  layer.lines([lamp], palette.garageLamp, 2.6 * scale, 'stroke-linecap="round"');
};

export const drawOpenGarage = (layer, view) => {
  const { palette, scale } = view;
  const { from, to, bottom, top } = DOOR;
  const frame = { from: from - FRAME, to: to + FRAME, bottom, top: top + FRAME };
  layer.polygon(onGable(frame, OUT), palette.garageFrame);
  layer.clipped(onGable(DOOR, OUT), () => drawInside(layer, view));
  const rolledUp = [across(top - 0.05, 0.03), across(top - 0.12, 0.03)];
  layer.lines(rolledUp, palette.rolledDoor, 1.5 * scale);
};
