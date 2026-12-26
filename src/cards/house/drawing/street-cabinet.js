// A green cabinet at the end of the paved path, instead of a pole.
const SIZE = { left: 0.36, right: 0.4, height: 1, depth: 0.4 };
const BASE = 0.07; // how far the ground plate reaches out
const SLOTS = [0.78, 0.84, 0.9]; // heights of the air slots
const SIGN = { half: 0.13, bottom: 0.42, top: 0.66 };

export const drawStreetCabinet = (layer, { gridLine, palette, scale }) => {
  const { poles } = palette;
  const { x, y } = gridLine.pole;
  const [from, to] = [x - SIZE.left, x + SIZE.right];
  const [front, back] = [y - SIZE.depth / 2, y + SIZE.depth / 2];
  const top = SIZE.height;
  const middle = (from + to) / 2;
  // a level rectangle, and a line on the doors
  const level = (z, out = 0) => [
    [from - out, back, z],
    [to + out, back, z],
    [to + out, front - out, z],
    [from - out, front - out, z],
  ];
  const onDoors = (points) => points.map(([across, up]) => [across, front - 0.01, up]);

  layer.polygon(level(0, BASE), palette.pathJoints);
  layer.polygon(
    [
      [from, back, 0],
      [from, front, 0],
      [from, front, top],
      [from, back, top],
    ],
    poles.boxSide,
  );
  layer.polygon(level(top), poles.boxTop);
  layer.front({ from, to, bottom: 0, top, y: front }, layer.gradient(poles.box));
  const gap = [
    [middle, 0.04],
    [middle, top - 0.04],
  ];
  const slots = SLOTS.flatMap((up) => [
    [
      [from + 0.07, up],
      [middle - 0.06, up],
    ],
    [
      [middle + 0.06, up],
      [to - 0.07, up],
    ],
  ]);
  layer.lines([gap, ...slots].map(onDoors), poles.boxLines, 0.85 * scale);
  const center = (from + middle) / 2;
  const sign = [
    [center, SIGN.top],
    [center + SIGN.half, SIGN.bottom],
    [center - SIGN.half, SIGN.bottom],
  ];
  const edge = `stroke="${poles.signEdge}" stroke-width="${0.6 * scale}" stroke-linejoin="round"`;
  layer.polygon(onDoors(sign), poles.sign, edge);
};
