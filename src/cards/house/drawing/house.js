// The still parts of the picture: the ground, the walls, the roof with its panels, the windows and the pole.
import { WINDOW } from "./dimensions.js";
import { drawClosedGarage, drawDriveway, drawOpenGarage } from "./garage.js";
import { drawGridPole } from "./grid-pole.js";
import { Layer } from "./layer.js";
import { drawPanels } from "./panels.js";

const FRAME = 0.06;
const BAR = 0.03; // half the width of the bars in a window

// A colour, or a gradient of two
const fillOf = (layer, paint) => (Array.isArray(paint) ? layer.gradient(paint) : paint);

const drawGround = (layer, { size, house, model, palette, isLight, card, scale }) => {
  if (!isLight) {
    const sky = layer.gradient([model.isNight ? palette.skyNight : palette.skyDay, card]);
    layer.add(`<rect width="${size.width}" height="${size.height}" fill="${sky}"/>`);
  }
  const blur = `filter="${layer.blur(4 * scale)}"`;
  layer.polygon(house.shadow, palette.shadow, `fill-opacity="${palette.shadowOpacity}" ${blur}`);
  if (model.isLit) {
    drawWindowLight(layer, house.windows, palette.windowLight, scale);
  }
};

// Light from the windows on the ground. It fades out before the path.
const drawWindowLight = (layer, windows, color, scale) => {
  const blur = `filter="${layer.blur(1.6 * scale)}"`;
  for (const { from, to } of windows) {
    const light = [
      [from - 0.04, -0.03, 0],
      [to + 0.04, -0.03, 0],
      [to + 0.12, -0.74, 0],
      [from, -0.74, 0],
    ];
    layer.polygon(light, layer.gradient([color, color], [0.6, 0.04]), blur);
  }
};

// The paved path that the grid cable follows: out from the inverter, then along to the pole
const drawPath = (layer, { gridLine: { pole, paving }, palette, scale }) => {
  const { half, start, end } = paving;
  const [near, far] = [pole.y - half, pole.y + half];
  const [left, right] = [start - half, start + half];
  const outline = [
    [left, -0.02, 0],
    [right, -0.02, 0],
    [right, far, 0],
    [end, far, 0],
    [end, near, 0],
    [left, near, 0],
  ];
  const across = [-0.4, far].map((y) => [
    [left, y, 0],
    [right, y, 0],
  ]);
  const along = [];
  for (let x = right; x < end - 0.1; x += 0.8) {
    along.push([
      [x, far, 0],
      [x, near, 0],
    ]);
  }
  layer.polygon(outline, palette.path);
  layer.lines([[...outline, outline[0]], ...along, ...across], palette.pathJoints, 0.9 * scale);
};

const drawWalls = (layer, { house, palette }) => {
  for (const { points, paint } of house.walls) {
    layer.polygon(points, layer.gradient(palette.walls[paint]));
  }
  if (house.shade) {
    layer.polygon(house.shade, layer.gradient(["#000", "#000"], [palette.roofShade, 0]));
  }
};

const drawRoof = (layer, { house, palette }) => {
  for (const { points, paint } of house.roof) {
    layer.polygon(points, fillOf(layer, palette[paint]));
  }
};

// at(along, z, out): a point `out` metres before the wall
const onFront = (along, z, out) => [along, -out, z];
const drawWindow = (layer, frameColor, glass, { from, to, bottom, top, at = onFront }) => {
  const pane = (edges, out, fill) => {
    const corners = [
      [edges.from, edges.bottom],
      [edges.to, edges.bottom],
      [edges.to, edges.top],
      [edges.from, edges.top],
    ];
    layer.polygon(
      corners.map(([along, z]) => at(along, z, out)),
      fill,
    );
  };
  const [center, middle] = [(from + to) / 2, (bottom + top) / 2];
  const frame = { from: from - FRAME, to: to + FRAME, bottom: bottom - FRAME, top: top + FRAME };
  pane(frame, 0.01, frameColor);
  pane({ from, to, bottom, top }, 0.02, glass);
  pane({ from: center - BAR, to: center + BAR, bottom, top }, 0.03, frameColor);
  pane({ from, to, bottom: middle - BAR, top: middle + BAR }, 0.03, frameColor);
};

const drawWindows = (layer, { house, model, palette }) => {
  const glass = layer.gradient(model.isLit ? palette.windowLit : palette.windowDark);
  const windows = [...house.otherWindows, ...house.windows.map((window) => ({ ...WINDOW, ...window }))];
  windows.forEach((window) => drawWindow(layer, palette.windowFrame, glass, window));
};

// view: from makeView() in scene.js
export const drawHouse = (view, id) => {
  const { camera, model, gridLine, parking } = view;
  const { parts } = model;
  const layer = new Layer(camera, id);
  drawGround(layer, view);
  if (parts.grid && gridLine.paving) {
    drawPath(layer, view);
  }
  if (parking?.isOnDriveway) {
    drawDriveway(layer, view);
  }
  drawWalls(layer, view);
  drawRoof(layer, view);
  if (parts.solar) {
    drawPanels(layer, view);
  }
  (parking?.isOnDriveway ? drawOpenGarage : drawClosedGarage)(layer, view);
  drawWindows(layer, view);
  if (parts.grid) {
    drawGridPole(layer, view);
  }
  return layer.toString();
};
