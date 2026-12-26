// The power of each group of panels, written on it.
import { IDLE, isActive } from "../../../shared/power.js";
import { round } from "./layer.js";
import { groupOutline, isSplit, panelGroups } from "./panels.js";

const DIGIT = 0.6; // the width of a digit, as a part of the size of the text
const UNIT = { size: 0.72, letter: 0.7, gap: 2 };
const HEIGHT = 0.72; // of a digit
const EDGE = 2; // space to the edge of the panels
// The first way in which all numbers fit is taken (see chooseWay). Without the unit every number is in kW.
const WAYS = [
  { size: 12.5, hasUnit: true },
  { size: 11.5, hasUnit: true },
  { size: 12.5, hasUnit: false },
  { size: 11, hasUnit: false },
  { size: 9.5, hasUnit: false },
];

// { number, unit } of a power in kW
const textOf = (power, hasUnit) => {
  if (power === null) {
    return { number: "–", unit: "" };
  }
  if (power < IDLE) {
    return { number: "0", unit: "" };
  }
  if (hasUnit && power < 0.9995) {
    return { number: String(Math.round(power * 1000)), unit: "W" };
  }
  return { number: power.toFixed(1), unit: hasUnit ? "kW" : "" };
};

const widthOf = ({ number, unit }, size) =>
  number.length * DIGIT * size + (unit ? UNIT.gap + unit.length * UNIT.letter * UNIT.size * size : 0);

const middleOf = (corners) =>
  [0, 1].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / 4);

// How far it is from the middle of a slanting shape to its side, on a level line
const reachOf = ({ corners, middle: [x, y] }) => {
  const crossings = corners.flatMap(([x1, y1], index) => {
    const [x2, y2] = corners[(index + 1) % corners.length];
    return y1 > y !== y2 > y ? [x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)] : [];
  });
  return Math.min(...crossings.map((crossing) => Math.abs(crossing - x)));
};

const boxesOf = (groups, { size, hasUnit }) =>
  groups.map(({ power, middle }) => ({
    middle,
    width: widthOf(textOf(power, hasUnit), size) + 2 * EDGE,
    height: size * HEIGHT + 2 * EDGE,
  }));
const areOnPanels = (groups, way) =>
  boxesOf(groups, way).every(({ width }, index) => width / 2 <= reachOf(groups[index]));
const areApart = (groups, way) => {
  const boxes = boxesOf(groups, way);
  return boxes.every((a, index) =>
    boxes
      .slice(index + 1)
      .every(
        (b) =>
          Math.abs(a.middle[0] - b.middle[0]) >= (a.width + b.width) / 2 ||
          Math.abs(a.middle[1] - b.middle[1]) >= (a.height + b.height) / 2,
      ),
  );
};

// On narrow groups a number may reach over the edge, but never onto another number
const chooseWay = (groups, scale) => {
  const ways = WAYS.map((way) => ({ ...way, size: way.size * scale }));
  return (
    ways.find((way) => areOnPanels(groups, way) && areApart(groups, way)) ||
    ways.find((way) => !way.hasUnit && areApart(groups, way))
  );
};

const drawNumber = ({ middle: [x, y], isMaking }, { number, unit }, size, { palette, scale }) => {
  const small = unit
    ? `<tspan font-size="${UNIT.size}em" font-weight="500" dx="${UNIT.gap}">${unit}</tspan>`
    : "";
  const outline = `stroke="${isMaking ? palette.panelEdge : palette.panelEdgeIdle}" stroke-width="${round(3.4 * scale)}" stroke-linejoin="round" paint-order="stroke"`;
  return `<text class="on-panel" x="${round(x)}" y="${round(y + (size * HEIGHT) / 2)}" font-size="${round(size)}" font-weight="700" text-anchor="middle" fill="${palette.panelText}" ${outline}>${number}${small}</text>`;
};

// Whether there are numbers on the panels. In the evening a row of zeros would say nothing.
export const hasPanelNumbers = (view) =>
  view.solarNumbers && isSplit(view) && view.model.solarSources.some(({ power }) => isActive(power));

const isCovered = ({ middle: [x, y], width, height }, { box }) =>
  x + width / 2 > box.left &&
  x - width / 2 < box.left + box.width &&
  y + height / 2 > box.top &&
  y - height / 2 < box.top + box.height;

// labels: those beside the parts, as { box }. In a very small card they need the place, and the numbers go.
export const drawPanelNumbers = (view, labels) => {
  if (!hasPanelNumbers(view)) {
    return "";
  }
  const groups = panelGroups(view).map((group) => {
    const corners = groupOutline(group, view);
    return { ...group, corners, middle: middleOf(corners) };
  });
  const way = chooseWay(groups, view.scale);
  if (!way || boxesOf(groups, way).some((box) => labels.some((label) => isCovered(box, label)))) {
    return "";
  }
  return groups.map((group) => drawNumber(group, textOf(group.power, way.hasUnit), way.size, view)).join("");
};
