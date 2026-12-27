// Puts a flat house together: where it stands in the card, its three layers, and where a tap opens what.
import { isActive } from "../../../shared/power.js";
import { atLeast, boxOf, numberAreas } from "../drawing/areas.js";
import { drawCable, drawCutCable } from "../drawing/cables.js";
import { drawArrow, drawCross } from "../drawing/flow.js";
import { drawTop } from "../drawing/labels.js";
import { Layer } from "../drawing/layer.js";
import { makePalette } from "../drawing/palette.js";
import { gridColor } from "../drawing/part-colors.js";
import { isNarrowAt, scaleFor } from "../drawing/scale.js";
import { BLUEPRINT, FLAT_COLORS } from "./flat-palette.js";
import { INSIDE_HOUSE } from "./inside.js";
import { BLUEPRINT_HOUSE, LINE_HOUSE } from "./line.js";
import { PICTURE_HOUSE } from "./picture.js";
import { RING_HOUSE } from "./ring.js";
import { placeLabel } from "./text.js";

/*
 * Each house is drawn in units of its own, 400 wide. It has:
 *   height(view), background(view, layer) over the whole card, draw(view), drawOver(view) on top of the cables
 *   cables(view): [{ id, points }] from where the power starts when its number is above 0; cross: where the grid is cut
 *   labels(view): see placeLabel() in text.js. areas(view): what can be tapped, a box or the corners of a shape
 *   hasNumbersOnTop: the numbers are always at the top; else only when the card is too small for them in the picture
 */
const HOUSES = {
  line: LINE_HOUSE,
  picture: PICTURE_HOUSE,
  inside: INSIDE_HOUSE,
  blueprint: BLUEPRINT_HOUSE,
  ring: RING_HOUSE,
};
export const isFlat = (view) => view in HOUSES;

const WIDTH = 400;
const SIDE = 6; // pixels beside the house
const UNDER_DAY_BAR = 38;
const UNDER_NUMBERS = { usual: 88, narrow: 101 }; // narrow cards have one line more
const TILES = 20; // with more space below than this, tiles lie on the picture
const UNDER_HOUSE = 10; // the house may go this far into the free space below
const MAIN_NUMBERS = ["battery", "level", "solar", "home", "grid"];
// The texts grow and shrink with the house, but not as much. In pixels, for a text of 10.5 units
const TEXT = { units: 10.5, wanted: 10, most: 14, grow: 1.25, readable: 8.6 };
const FINGER = 26; // pixels

const flatPalette = ({ isLight, config }) => {
  const isBlueprint = config.view === "blueprint";
  const index = isLight && !isBlueprint ? 0 : 1;
  const flat = Object.fromEntries(Object.entries(FLAT_COLORS).map(([name, pair]) => [name, pair[index]]));
  const { roof, walls, car_color: carColor } = config;
  const palette = makePalette({ isLight: index === 0, roof, walls, carColor });
  if (!isBlueprint) {
    return { ...palette, flat };
  }
  const { dayBar, sellingText, peakText, gridText, lowText, vehicle } = BLUEPRINT;
  const texts = { dayBar, sellingText, peakText, gridText, lowText, vehicle };
  return { ...palette, ...texts, flat: { ...flat, ...BLUEPRINT } };
};

const textUnitFor = (unit, scale) => {
  const [wanted, most] = [TEXT.wanted, TEXT.most].map((pixels) => (pixels * scale) / TEXT.units);
  return Math.min(Math.max(unit, Math.min(unit * TEXT.grow, wanted)), most);
};

// Where the house stands, below the numbers or below the day
const placeHouse = (view, hasColumns) => {
  const { size, scale, spaceBelow, isNarrow, flatHouse } = view;
  const hasTilesOnPicture = spaceBelow > TILES;
  const under = hasColumns ? UNDER_NUMBERS[isNarrow ? "narrow" : "usual"] : UNDER_DAY_BAR;
  const top = under * scale;
  const bottom = size.height - (spaceBelow - (hasTilesOnPicture ? 0 : UNDER_HOUSE)) * scale;
  const height = flatHouse.height(view);
  const unit = Math.max(0.05, Math.min((size.width - 2 * SIDE) / WIDTH, (bottom - top) / height));
  return {
    hasColumns,
    unit,
    textUnit: textUnitFor(unit, scale),
    left: (size.width - WIDTH * unit) / 2,
    top: top + Math.max(0, bottom - top - height * unit) / 2,
  };
};

/** options: as for makeView() in drawing/scene.js */
export const makeFlatView = (model, { size, isLight, card, spaceBelow, config }) => {
  const scale = scaleFor(size);
  const view = {
    flatHouse: HOUSES[config.view],
    isBlueprint: config.view === "blueprint",
    model,
    size,
    isLight,
    card,
    scale,
    spaceBelow,
    isNarrow: isNarrowAt(size.width, scale),
    hasPartLabels: true, // the numbers at the top have a mark in their colour, and no line to the house
    solarSplit: config.solar_split,
    solarNumbers: config.solar_numbers,
    showArrows: config.arrows,
    lineStyle: config.line_style,
    byPower: config.flow_speed,
    palette: flatPalette({ isLight, config }),
  };
  const inside = placeHouse(view, false);
  const isReadable = TEXT.units * inside.textUnit >= TEXT.readable * Math.min(1, scale);
  const isInside = !view.flatHouse.hasNumbersOnTop && isReadable;
  const place = isInside ? inside : placeHouse(view, true);
  const camera = ([x, y]) => [place.left + x * place.unit, place.top + y * place.unit];
  return { ...view, ...place, camera };
};

const inUnits = ({ left, top, unit }, svg) =>
  `<g transform="translate(${left.toFixed(1)} ${top.toFixed(1)}) scale(${unit.toFixed(4)})">${svg}</g>`;

const drawFlatHouse = (view, id) => {
  const { flatHouse, camera } = view;
  const layer = new Layer(camera, id);
  layer.add(flatHouse.background(view, layer));
  layer.add(inUnits(view, flatHouse.draw(view)));
  return layer.toString();
};

const isThere = ({ parts, vehicles }, id) => {
  const kind = { level: "battery", battery: "battery", solar: "solar", grid: "grid" }[id];
  return kind
    ? parts[kind]
    : id === "home" || id.startsWith("solar-") || vehicles.some((item) => item.id === id);
};

// The way the power goes: against the points when the battery charges or power is sold
const directed = ({ id, points }, power) =>
  ["battery", "grid"].includes(id) && power < 0 ? [...points].reverse() : points;

const drawArrowAt = (layer, points, cable, view) => {
  const [from, to] = points.slice(-2);
  drawArrow(layer, { from, to, color: cable.color, isLarge: cable.isPeak }, view);
};

const drawFlatFlow = (view, id) => {
  const { flatHouse, camera, model, palette } = view;
  const { power, cut, isPeak } = model;
  const layer = new Layer(camera, id);
  const colors = { ...palette, grid: gridColor(model, palette) };
  const arrows = [];
  for (const cable of flatHouse.cables(view).filter((item) => isThere(model, item.id))) {
    const flow = cable.power ?? power[cable.id];
    const points = directed(cable, flow);
    if (cable.id === "grid" && cut) {
      drawCutCable(layer, points, view);
      continue;
    }
    const isBuying = cable.id === "grid" && flow > 0;
    const line = {
      color: colors[cable.id],
      ...cable,
      points,
      power: flow,
      isMoving: isActive(flow),
      isPeak: isPeak && isBuying,
    };
    drawCable(layer, line, view);
    if (view.showArrows && line.isMoving) {
      arrows.push(() => drawArrowAt(layer, points, line, view));
    }
  }
  if (flatHouse.drawOver) {
    layer.add(inUnits(view, flatHouse.drawOver(view)));
  }
  arrows.forEach((draw) => draw());
  if (model.parts.grid && cut) {
    const { cross } = flatHouse;
    drawCross(layer, typeof cross === "function" ? cross(view) : cross, view);
  }
  return layer.toString();
};

const placedLabels = (view) =>
  view.flatHouse
    .labels(view)
    .filter(({ id }) => !view.hasColumns || !MAIN_NUMBERS.includes(id))
    .map((label) => placeLabel(label, view))
    .filter(Boolean);

const drawFlatLabels = (view) => {
  const svg =
    drawTop(view) +
    placedLabels(view)
      .map((label) => label.svg)
      .join("");
  if (!view.isBlueprint) {
    return svg;
  }
  const { text, dimText } = BLUEPRINT;
  return `<g style="--primary-text-color:${text};--secondary-text-color:${dimText}">${svg}</g>`;
};

export const drawFlatLayers = (view, id) => ({
  house: drawFlatHouse(view, `${id}h`),
  flow: drawFlatFlow(view, `${id}f`),
  labels: drawFlatLabels(view),
});

const cornersOf = ({ box, corners }) =>
  corners || [
    [box.x, box.y],
    [box.x + box.width, box.y + box.height],
  ];
export const flatAreas = (view) => {
  const { flatHouse, model, camera } = view;
  const parts = flatHouse
    .areas(view)
    .filter(({ id }) => isThere(model, id))
    .map((area) => {
      const points = cornersOf(area).map(camera);
      const box = boxOf(points);
      const shape = area.corners && points.map(([x, y]) => [x - box.left, y - box.top]);
      return { id: area.id, ...(shape ? { ...box, shape } : atLeast(FINGER, box)) };
    });
  const labels = placedLabels(view)
    .filter(({ id }) => id)
    .map(({ id, box }) => ({ id, ...box }));
  return [...parts, ...labels, ...(view.hasColumns ? numberAreas(view) : [])];
};
