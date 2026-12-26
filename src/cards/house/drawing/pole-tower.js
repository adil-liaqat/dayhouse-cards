// A steel tower of a power line.
import { drawStreetWires } from "./street-wires.js";

// Heights are parts of the whole height, widths are in metres
const LEGS = { base: 0.46, neck: 0.11, waist: 0.6, shoulder: 0.94 };
const LEVELS = [0, 0.24, 0.44, 0.6, 0.72, 0.84, 0.94];
const ARMS = [
  { up: 0.9, half: 0.5 },
  { up: 0.77, half: 0.68 },
  { up: 0.64, half: 0.5 },
];
const ARM_RISE = 0.17;
const INSULATOR = 0.16;

const halfWidthAt = (up) =>
  up < LEGS.waist ? LEGS.base + ((LEGS.neck - LEGS.base) * up) / LEGS.waist : LEGS.neck;

export const drawTower = (layer, view) => {
  const { gridLine, palette, scale } = view;
  const { x, y, height } = gridLine.pole;
  const { steel, insulator } = palette.poles;
  const at = (across, up, more = 0) => [x + across, y, up * height + more];
  const draw = (lines, color, width) =>
    layer.lines(lines, color, width * scale, 'stroke-linecap="round" stroke-linejoin="round"');

  const legs = [-1, 1].map((side) => [
    at(side * LEGS.base, 0),
    at(side * LEGS.neck, LEGS.waist),
    at(side * LEGS.neck, LEGS.shoulder),
    at(0, 1),
  ]);
  const braces = LEVELS.slice(1).flatMap((upper, index) => {
    const lower = LEVELS[index];
    const [below, above] = [lower, upper].map(halfWidthAt);
    return [
      [at(-below, lower), at(above, upper), at(-above, upper), at(below, lower)], // an X with its top
    ];
  });
  const arms = ARMS.map(({ up, half }) => [at(-half, up), at(0, up, ARM_RISE), at(half, up), at(-half, up)]);
  const insulators = ARMS.flatMap(({ up, half }) =>
    [-half, half].map((side) => [at(side, up), at(side, up, -INSULATOR)]),
  );
  const wires = ARMS.map(({ up, half }) => at(half, up, -INSULATOR));
  drawStreetWires(layer, wires, view);
  draw(braces, steel, 0.8);
  draw(legs, steel, 1.7);
  draw(arms, steel, 1.3);
  draw(insulators, insulator, 1.8);
};
