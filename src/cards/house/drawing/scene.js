// Puts the picture together: where everything stands for a size, its three layers, and where a tap opens what.
import { batteryShape } from "./battery-size.js";
import { makeCamera } from "./camera.js";
import { drawFlow } from "./flow.js";
import { drawHouse } from "./house.js";
import { HOUSES } from "./houses.js";
import { runOut, withEnd } from "./grid-end.js";
import { INVERTERS } from "./inverter.js";
import { columnPositions, drawLabels, NUMBERS_TOP } from "./labels.js";
import { partLabels } from "./part-labels.js";
import { makePalette } from "./palette.js";
import { groupOutline, isSplit, panelGroups, TAP_MARGIN } from "./panels.js";
import { parkingFor } from "./parking.js";
import { drawVehicleLabels, vehicleLabelBoxes, vehicleOutline } from "./vehicles.js";

const USUAL = { width: 410, height: 262 }; // the texts have their usual size in a picture like this
const MAX_SCALE = 1.35;
const SMALLEST_WIDTH = 225; // below this the texts get smaller
const NARROW = 330;
// Over the house for the numbers and the label on the roof, and under it for the label of the battery
const ROOM = {
  top: { over: 91, under: 0 },
  beside: { over: 62, under: 15 },
  both: { over: 117, under: 15 },
};
const UNDER_DAY_BAR = 36;
const UNDER_NUMBERS = { usual: 86, narrow: 99 }; // narrow cards have one line more
const POLE_MARGIN = 14;

const scaleFor = ({ width, height }) => {
  const smallest = Math.min(1, width / SMALLEST_WIDTH);
  return Math.max(smallest, Math.min(MAX_SCALE, width / USUAL.width, height / USUAL.height));
};

const inOrder = (columns, ids) => [...columns].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

/** options: { size: { width, height }, isLight, card: the colour of the card, spaceBelow, config } */
export const makeView = (readings, { size, isLight, card, spaceBelow, config }) => {
  const scale = scaleFor(size);
  const isNarrow = size.width / scale < NARROW;
  const hasColumns = config.labels !== "beside";
  const house = HOUSES[config.view];
  const model = { ...readings, columns: inOrder(readings.columns, house.columns) };
  const gridLine = withEnd(house.gridLines[config.grid_line], config.grid_pole);
  const room = ROOM[config.labels];
  const area = {
    left: 0,
    right: size.width * 0.99,
    top: room.over * scale,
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
export const drawLayers = (view, id) => ({
  house: drawHouse(view, `${id}h`),
  flow: drawFlow(view, `${id}f`),
  labels: drawLabels(view) + drawVehicleLabels(view),
});

const boxOf = (projected) => {
  const xs = projected.map(([x]) => x);
  const ys = projected.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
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

// A box that is large enough for a finger
const atLeast = (size, { left, top, width, height }) => {
  const [moreWidth, moreHeight] = [width, height].map((side) => Math.max(0, size - side));
  return {
    left: left - moreWidth / 2,
    top: top - moreHeight / 2,
    width: width + moreWidth,
    height: height + moreHeight,
  };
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

// The battery has three values: its charge, its voltage and its power
const batteryAreas = ({ left, width }, { scale, isNarrow }) => {
  const top = (offset) => (NUMBERS_TOP + offset) * scale;
  const height = (value) => value * scale;
  const areas = [{ id: "level", left, top: top(-14), width, height: height(18) }];
  if (isNarrow) {
    return [
      { ...areas[0], height: height(31) },
      { id: "battery", left, top: top(17), width, height: height(13) },
      { id: "batteryVoltage", left, top: top(30), width, height: height(18) },
    ];
  }
  const name = 47 * scale;
  return [
    ...areas,
    { id: "level", left, top: top(4), width: name, height: height(13) },
    { id: "batteryVoltage", left: left + name, top: top(3), width: width - name, height: height(16) },
    { id: "battery", left, top: top(17), width, height: height(15) },
  ];
};

const vehicleAreas = (view) => [
  ...view.model.vehicles.map((vehicle) => ({
    id: vehicle.id,
    ...boxAround(vehicleOutline(vehicle, view), view.camera),
  })),
  ...vehicleLabelBoxes(view),
];

const numberAreas = (view) => {
  const { model, size, scale } = view;
  const positions = columnPositions(model.columns, size.width);
  return model.columns.flatMap(({ id }, index) => {
    const left = positions[index];
    const width = (positions[index + 1] ?? size.width) - left - 2;
    if (id === "battery") {
      return batteryAreas({ left, width }, view);
    }
    return [{ id, left, top: (NUMBERS_TOP - 13) * scale, width, height: 44 * scale }];
  });
};

export const tapAreas = (view) => [
  ...pictureAreas(view),
  ...vehicleAreas(view),
  ...(view.hasPartLabels ? partLabels(view).map(({ id, box }) => ({ id, ...box })) : []),
  ...(view.hasColumns ? numberAreas(view) : []),
];
