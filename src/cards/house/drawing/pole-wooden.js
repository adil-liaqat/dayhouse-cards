// A wooden pole with insulators and wires, and one with a transformer.
import { drawDisc } from "./shapes.js";
import { drawStreetWires } from "./street-wires.js";

const ARMS = [
  { below: 0.2, half: 0.5 },
  { below: 0.62, half: 0.38 },
];
const BRACE = { half: 0.6, below: 0.26 }; // half: of the arm
const INSULATOR = 0.055;
const TANK = { left: 0.52, right: 0.08, below: 0.72, height: 0.68, depth: 0.32 }; // from the pole and its top
const RIBS = [0.25, 0.5, 0.75];

// Drawing at a pole: places are [to the right of it, height]
const drawingAt = (layer, { x, y }, { palette, scale }) => {
  const { poles } = palette;
  const at = ([across, up]) => [x + across, y, up];
  return {
    at,
    lines: (lines, color, width) =>
      layer.lines(
        lines.map((points) => points.map(at)),
        color,
        width * scale,
        'stroke-linecap="round" stroke-linejoin="round"',
      ),
    insulator: ([across, up]) => {
      const edge = `stroke="${poles.insulatorEdge}" stroke-width="${0.7 * scale}"`;
      drawDisc(layer, [x + across, y - 0.02, up], INSULATOR, poles.insulator, edge);
    },
  };
};

const drawPole = (layer, view, arms) => {
  const { pole } = view.gridLine;
  const { poles } = view.palette;
  const { height } = pole;
  const { at, lines, insulator } = drawingAt(layer, pole, view);
  const armLines = arms.map(({ below, half }) => [
    [-half, height - below],
    [half, height - below],
  ]);
  const braces = arms.map(({ below, half }) => [
    [-half * BRACE.half, height - below],
    [0, height - below - BRACE.below],
    [half * BRACE.half, height - below],
  ]);
  const ends = armLines.flatMap(([[left, up], [right]]) => [
    [left + 0.06, up + 0.08],
    [right - 0.06, up + 0.08],
  ]);
  const top = [0, height + 0.06];
  drawStreetWires(layer, [...ends, top].map(at), view);
  lines(
    [
      [
        [0, 0],
        [0, height],
      ],
    ],
    poles.wood,
    4,
  );
  lines(armLines, poles.woodDark, 3);
  lines(braces, poles.woodDark, 1.3);
  [...ends, top].forEach(insulator);
};

const drawTransformer = (layer, view) => {
  const { gridLine, palette, scale } = view;
  const { pole } = gridLine;
  const { poles } = palette;
  const { lines, insulator } = drawingAt(layer, pole, view);
  const top = pole.height - TANK.below;
  const [from, to, bottom] = [pole.x - TANK.left, pole.x - TANK.right, top - TANK.height];
  const [back, front] = [pole.y, pole.y - TANK.depth];
  const side = [
    [from, back, bottom],
    [from, front, bottom],
    [from, front, top],
    [from, back, top],
  ];
  const lid = [
    [from, back, top],
    [to, back, top],
    [to, front, top],
    [from, front, top],
  ];
  const ribs = RIBS.map((part) => {
    const x = from + part * (to - from);
    return [
      [x, front - 0.005, bottom + 0.08],
      [x, front - 0.005, top - 0.08],
    ];
  });
  layer.polygon(side, poles.tankSide);
  layer.polygon(lid, poles.tankTop);
  layer.front({ from, to, bottom, top, y: front }, layer.gradient(poles.tank));
  layer.lines(ribs, poles.tankSide, scale);
  const plugs = [
    [-0.42, top + 0.1],
    [-0.18, top + 0.1],
  ];
  const leads = [
    [plugs[0], [-0.44, pole.height - 0.12]],
    [plugs[1], [-0.1, pole.height - 0.2]],
  ];
  lines(leads, palette.pole, 1);
  plugs.forEach(insulator);
};

export const drawWoodenPole = (layer, view) => drawPole(layer, view, ARMS);
export const drawTransformerPole = (layer, view) => {
  drawPole(layer, view, ARMS.slice(0, 1));
  drawTransformer(layer, view);
};
