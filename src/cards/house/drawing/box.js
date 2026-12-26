// Boxes on the walls: the inverter, the battery and the charger.

// A box on the front wall
export const drawBox = (layer, palette, { from, to, bottom, top, depth }) => {
  const lid = [
    [from, 0, top],
    [to, 0, top],
    [to, -depth, top],
    [from, -depth, top],
  ];
  const side = [
    [from, 0, bottom],
    [from, -depth, bottom],
    [from, -depth, top],
    [from, 0, top],
  ];
  layer.polygon(lid, palette.boxTop);
  layer.polygon(side, palette.boxSide);
  layer.front({ from, to, bottom, top, y: -depth }, layer.gradient(palette.boxFront));
};

// An upright rectangle on the gable, `out` metres before the wall
export const onGable = ({ from, to, bottom, top }, out) => [
  [-out, from, bottom],
  [-out, to, bottom],
  [-out, to, top],
  [-out, from, top],
];

// A box on the gable; from and to are its near and its far side
export const drawGableBox = (layer, palette, { depth, ...box }) => {
  const { from, bottom, top } = box;
  const side = [
    [0, from, bottom],
    [-depth, from, bottom],
    [-depth, from, top],
    [0, from, top],
  ];
  layer.polygon(side, palette.boxSide);
  layer.polygon(onGable(box, depth), layer.gradient(palette.boxFront));
};
