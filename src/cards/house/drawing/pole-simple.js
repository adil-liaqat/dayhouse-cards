// A thin grey pole. With the overhead wire, its wires go on to the street.
import { drawStreetWires } from "./street-wires.js";

const ARMS = [
  { below: 0.25, half: 0.46 },
  { below: 0.62, half: 0.34 },
];

export const drawSimplePole = (layer, view) => {
  const { gridLine, model, palette, scale } = view;
  const { x, y, height } = gridLine.pole;
  const faded = model.cut ? ' opacity=".5"' : "";
  const pole = [
    [x, y, 0],
    [x, y, height],
  ];
  const arms = ARMS.map(({ below, half }) => [
    [x - half, y, height - below],
    [x + half, y, height - below],
  ]);
  layer.lines([pole, ...arms], palette.pole, 2.8 * scale, `stroke-linecap="round"${faded}`);
  if (!gridLine.paving) {
    const ends = arms.map(([, end]) => end);
    drawStreetWires(layer, ends, view, faded);
  }
};
