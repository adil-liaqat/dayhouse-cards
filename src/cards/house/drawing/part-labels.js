// The number of each part in a small label beside it, and the charge on top of the battery.
import { powerText } from "../../../shared/power.js";
import { esc } from "../../../shared/theme.js";
import { chipBox, drawChip } from "./chip.js";
import { CABLE_Y, WINDOW } from "./dimensions.js";
import { round } from "./layer.js";
import { chargeTextColor, partColor, stateColor } from "./part-colors.js";
import { vehicleLabelBoxes } from "./vehicles.js";

const CHARGE = { font: 13, letter: 8, above: 4.5 };
const GAP = 2; // between two labels
const STEP = 4; // the places a label can move to are this far from each other
const FARTHEST = 15; // steps to each side

// What the label of a part says: { value, word }, or null when there is nothing to say
const TEXTS = {
  solar: ({ value }) => ({ value }),
  home: ({ value }) => ({ value }),
  battery: ({ state }, { power }) =>
    state.short ? { value: powerText(power.battery), word: state.short } : null,
  grid: ({ value, state }, { cut }) => {
    if (cut) {
      return { value: "No power" };
    }
    return state.tone ? { value, word: state.text } : { value };
  },
};

// Where the label of a part belongs: a point of the house, how far it is above that, in pixels
const placesOf = ({ battery, house, gridLine }) => {
  const [first, last] = [house.windows[0], house.windows.at(-1)];
  const middle = ({ from, to }) => (from + to) / 2;
  return {
    solar: { point: house.targets.ridge, above: 13 },
    battery: { point: [middle(battery), CABLE_Y, 0], above: -13 },
    home: {
      point: [middle({ from: first.from, to: last.to }), CABLE_Y, WINDOW.top + 0.38],
      above: 0,
    },
    grid: { point: gridLine.end, above: 15 },
  };
};

const isOver = (a, b) =>
  a.left < b.left + b.width + GAP &&
  b.left < a.left + a.width + GAP &&
  a.top < b.top + b.height + GAP &&
  b.top < a.top + a.height + GAP;

// All moves a label can make, the shortest first
const steps = Array.from({ length: 2 * FARTHEST + 1 }, (_, index) => (index - FARTHEST) * STEP);
const MOVES = steps
  .flatMap((x) => steps.map((y) => ({ x, y, length: Math.hypot(x, y) })))
  .sort((a, b) => a.length - b.length);

// The box at the nearest place where it lies on nothing else, or null without any
const withRoom = (box, others, { labelSpace, size }) => {
  const isFree = (moved) =>
    moved.left >= 0 &&
    moved.left + moved.width <= size.width &&
    moved.top >= labelSpace.top &&
    moved.top + moved.height <= labelSpace.bottom &&
    !others.some((other) => isOver(moved, other));
  const boxes = MOVES.map(({ x, y }) => ({ ...box, left: box.left + x, top: box.top + y }));
  return boxes.find(isFree) || null;
};

// The charge has no frame, so it is short enough to stand on the battery
const chargeLabel = ({ value }, { battery, camera, model, palette, scale }) => {
  const { from, to } = battery;
  const [x, y] = camera([(from + to) / 2, -0.15, battery.top]);
  const width = value.length * CHARGE.letter * scale;
  const height = CHARGE.font * scale;
  const bottom = y - CHARGE.above * scale;
  return {
    id: "level",
    value,
    color: chargeTextColor(model, palette) || palette.batteryText,
    box: { left: x - width / 2, top: bottom - height, width, height },
  };
};

// The battery in the picture, which no label may cover
const batteryBox = ({ battery, camera }) => {
  const [left, top] = camera([battery.from, -0.15, battery.top]);
  const [right] = camera([battery.to, -0.15, battery.top]);
  const [, bottom] = camera([battery.from, -0.15, battery.bottom]);
  return { left, top, width: right - left, height: bottom - top };
};

const chipLabel = (column, others, view) => {
  const text = TEXTS[column.id](column, view.model);
  if (!text) {
    return null;
  }
  const { camera, hasColumns, isNarrow, palette, scale } = view;
  const word = isNarrow ? "" : text.word || "";
  const { point, above } = placesOf(view)[column.id];
  const [x, y] = camera(point);
  const box = chipBox(`${text.value} ${word}`.trim(), [x, y - above * scale], view);
  const freeBox = withRoom(box, others, view);
  if (!freeBox && hasColumns) {
    return null; // the number is at the top too
  }
  return {
    id: column.id,
    value: text.value,
    word,
    wordColor: stateColor(column.state, palette),
    color: column.id === "battery" ? palette.battery : partColor(column.id, view),
    box: freeBox || box,
  };
};

// All labels, as { id, value, word, color, wordColor, box: { left, top, width, height } }
export const partLabels = (view) => {
  const { columns } = view.model;
  const battery = columns.find(({ id }) => id === "battery");
  const labels = battery ? [chargeLabel(battery, view)] : [];
  const taken = [...(view.parking ? vehicleLabelBoxes(view) : []), ...(battery ? [batteryBox(view)] : [])];
  for (const column of columns) {
    const others = [...taken, ...labels.map(({ box }) => box)];
    const label = chipLabel(column, others, view);
    if (label) {
      labels.push(label);
    }
  }
  return labels;
};

const drawCharge = ({ value, color, box }, { card, scale }) => {
  const x = round(box.left + box.width / 2);
  const outline = `stroke="${card}" stroke-width="${round(3 * scale)}" stroke-linejoin="round" paint-order="stroke"`;
  return `<text x="${x}" y="${round(box.top + box.height)}" font-size="${round(CHARGE.font * scale)}" font-weight="700" text-anchor="middle" fill="${color}" ${outline}>${esc(value)}</text>`;
};

const drawPartLabel = (label, view) => {
  if (label.id === "level") {
    return drawCharge(label, view);
  }
  const { value, word, wordColor, color, box } = label;
  const coloured = word ? ` <tspan fill="${wordColor}">${esc(word)}</tspan>` : "";
  return drawChip(box, { content: esc(value) + coloured, color }, view);
};
export const drawPartLabels = (view) =>
  partLabels(view)
    .map((label) => drawPartLabel(label, view))
    .join("");
