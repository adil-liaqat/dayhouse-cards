// Puts the picture together: where everything stands for a size, its three layers, and where a tap opens what.
import { batteryShape } from "./battery-size.js";
import { makeCamera } from "./camera.js";
import { drawFlow } from "./flow.js";
import { drawHouse } from "./house.js";
import { HOUSES } from "./houses.js";
import { runOut, withEnd } from "./grid-end.js";
import { INVERTERS } from "./inverter.js";
import { atLeast, boxOf, numberAreas } from "./areas.js";
import { drawLabels } from "./labels.js";
import { isNarrowAt, scaleFor } from "./scale.js";
import { drawFlatLayers, flatAreas, isFlat, makeFlatView } from "../flat/scene.js";
import { partLabels } from "./part-labels.js";
import { makePalette } from "./palette.js";
import { groupOutline, isSplit, panelGroups, TAP_MARGIN } from "./panels.js";
import { parkingFor } from "./parking.js";
import { drawVehicleLabels, vehicleLabelBoxes, vehicleOutline } from "./vehicles.js";

// Over the house for the numbers (narrow cards have one line more) and the label on the roof, and under it for the label of the battery
const ROOM = {
  top: { over: 84, narrow: 98, under: 0 },
  beside: { over: 62, narrow: 62, under: 15 },
  both: { over: 117, narrow: 117, under: 15 },
};
const UNDER_DAY_BAR = 36;
const UNDER_NUMBERS = { usual: 86, narrow: 99 }; // narrow cards have one line more
const POLE_MARGIN = 14;

const inOrder = (columns, ids) => [...columns].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

/** options: { size: { width, height }, isLight, card: the colour of the card, spaceBelow, config } */
export const makeView = (readings, options) => {
  const { size, isLight, card, spaceBelow, config } = options;
  if (isFlat(config.view)) {
    return makeFlatView(readings, options);
  }
  const scale = scaleFor(size);
  const isNarrow = isNarrowAt(size.width, scale);
  const hasColumns = config.labels !== "beside";
  const house = HOUSES[config.view];
  const model = { ...readings, columns: inOrder(readings.columns, house.columns) };
  const gridLine = withEnd(house.gridLines[config.grid_line], config.grid_pole);
  const room = ROOM[config.labels];
  const area = {
    left: 0,
    right: size.width * 0.99,
    top: room[isNarrow ? "narrow" : "over"] * scale,
    bottom: size.height - (spaceBelow + room.under) * scale,
  };
  const gridCorners = model.parts.grid ? gridLine.corners : [];
  const parking = parkingFor({
    house,
    vehicles: model.vehicles,
    chosen: config.vehicle_place,
    hasPath: model.parts.grid && Boolean(gridLine.paving),
    area: { ...area, bottom: size.height }, // does not change when a tile comes or goes
    corners: gridCorners,
  });
  const camera = makeCamera(area, house, [...gridCorners, ...(parking?.corners || [])]);
  return {
    house,
    model,
    size,
    isLight,
    card,
    scale,
    isNarrow,
    hasColumns,
    hasPartLabels: config.labels !== "top",
    labelSpace: {
      top: (hasColumns ? UNDER_NUMBERS[isNarrow ? "narrow" : "usual"] : UNDER_DAY_BAR) * scale,
      bottom: size.height - (spaceBelow - 12) * scale,
    },
    solarSplit: config.solar_split,
    solarNumbers: config.solar_numbers,
    showArrows: config.arrows,
    lineStyle: config.line_style,
    byPower: config.flow_speed,
    battery: batteryShape(house, config.battery_size),
    batteryLook: config.battery_look,
    inverter: INVERTERS[config.inverter],
    inverterLook: config.inverter,
    gridLine: runOut(gridLine, camera, size.width),
    parking,
    camera,
    palette: makePalette({ isLight, roof: config.roof, walls: config.walls, carColor: config.car_color }),
  };
};

// The layers from back to front. id: starts the names inside the SVG.
export const drawLayers = (view, id) => {
  if (view.flatHouse) {
    return drawFlatLayers(view, id);
  }
  return {
    house: drawHouse(view, `${id}h`),
    flow: drawFlow(view, `${id}f`),
    labels: drawLabels(view) + drawVehicleLabels(view),
  };
};

const boxAround = (points, camera) => boxOf(points.map(camera));

// Each group of panels opens its own sensor. The groups are slanting, so their boxes alone would overlap.
const solarAreas = (view) => {
  if (!isSplit(view)) {
    return [{ id: "solar", ...boxAround(view.house.roofArea, view.camera) }];
  }
  return panelGroups(view).map((group) => {
    const outline = groupOutline(group, view, TAP_MARGIN);
    const box = boxOf(outline);
    return { id: group.id, ...box, shape: outline.map(([x, y]) => [x - box.left, y - box.top]) };
  });
};

// The parts of the picture that can be tapped, as { id, left, top, width, height } and for some the corners of a shape
const pictureAreas = (view) => {
  const { camera, house, gridLine } = view;
  const { from, to, top } = view.battery;
  const { parts } = view.model;
  const [first, last] = [house.windows[0], house.windows.at(-1)];
  const windows = [first.from - 0.15, last.to + 0.1].flatMap((side) => [0.3, 1.4].map((z) => [side, 0, z]));
  const battery = [from, to].flatMap((side) => [0, top + 0.02].map((z) => [side, -0.15, z]));
  return [
    ...(parts.solar ? solarAreas(view) : []),
    { id: "home", ...boxAround(windows, camera) },
    parts.battery && { id: "level", ...boxAround(battery, camera) },
    parts.grid && { id: "grid", ...atLeast(2 * POLE_MARGIN, boxAround(gridLine.tap, camera)) },
  ].filter(Boolean);
};

const vehicleAreas = (view) => [
  ...view.model.vehicles.map((vehicle) => ({
    id: vehicle.id,
    ...boxAround(vehicleOutline(vehicle, view), view.camera),
  })),
  ...vehicleLabelBoxes(view),
];

const houseAreas = (view) => [
  ...pictureAreas(view),
  ...vehicleAreas(view),
  ...(view.hasPartLabels ? partLabels(view).map(({ id, box }) => ({ id, ...box })) : []),
  ...(view.hasColumns ? numberAreas(view) : []),
];
export const tapAreas = (view) => (view.flatHouse ? flatAreas(view) : houseAreas(view));
