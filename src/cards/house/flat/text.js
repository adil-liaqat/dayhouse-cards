// The texts in a flat house: blocks of a few lines, each at a point of the drawing.
import { esc } from "../../../shared/theme.js";
import { round } from "../drawing/layer.js";
import { stateColor } from "../drawing/part-colors.js";

const LETTER = 0.57; // the usual width of a letter, as a part of its height
const LINE_HEIGHT = 1.14;
const UNDER_LARGE = 0.1; // more space under a large number
const SMALLEST = 8; // pixels; a smaller text is left out
export const INK = "var(--primary-text-color)";
export const DIM = "var(--secondary-text-color)";

// The word about a part: "charging", "mostly solar"
export const wordOf = ({ state }, { isNarrow }) => (isNarrow && state.short) || state.text;
export const columnOf = ({ model }, id) => model.columns.find((column) => column.id === id);

const withSmallUnit = (text) =>
  esc(text).replace(/ (kW|W)$/, '<tspan font-size=".68em" font-weight="500" dx="2">$1</tspan>');

/**
 * The lines about a part: its value, its name and its word.
 * size: of the value; the others are smaller. name: false leaves it out
 */
export const linesOf = (column, view, { size, small = 10.5, name = true, value = column.value } = {}) => [
  { text: value, size, weight: 700, isValue: true },
  ...(name ? [{ text: column.name, extra: column.extra, size: small, weight: 500 }] : []),
  {
    text: wordOf(column, view),
    size: small,
    weight: 600,
    color: stateColor(column.state, view.palette) || DIM,
  },
];

const lengthOf = ({ text, extra, isValue }) =>
  text.length * (isValue ? 0.94 : 1) + (extra ? extra.length + 1 : 0);

const cutLine = (line, room) => {
  const letters = Math.floor(room / (LETTER * line.size));
  return line.text.length > letters ? { ...line, text: `${line.text.slice(0, letters - 1).trim()}…` } : line;
};

/**
 * Puts a label on the picture. label: { id, at: [x, y] of the first line, anchor, room: the width there is,
 * lines: from linesOf(), halo: a colour around the letters, isCut: a long text ends in "…" and does not
 * get smaller }, all in units of the drawing.
 * Returns { id, svg, box }, or null when it would be too small to read
 */
export const placeLabel = (label, { camera, unit, textUnit }) => {
  const { id, at, anchor = "start", room, halo } = label;
  const lines = label.isCut
    ? label.lines.map((line) => cutLine(line, (room * unit) / textUnit))
    : label.lines;
  const [x, top] = camera(at);
  const longest = Math.max(...lines.map((line) => lengthOf(line) * line.size)) * LETTER * textUnit;
  const fitting = textUnit * Math.min(1, (room * unit) / longest);
  const smallest = Math.min(...lines.map(({ size }) => size)) * fitting;
  if (smallest < SMALLEST) {
    return null;
  }
  let y = top;
  const svg = lines.map((line, index) => {
    const size = line.size * fitting;
    y += index ? size * LINE_HEIGHT + lines[index - 1].size * fitting * UNDER_LARGE : 0;
    const extra = line.extra ? ` <tspan fill="${DIM}" font-weight="400">${esc(line.extra)}</tspan>` : "";
    const content = line.isValue ? withSmallUnit(line.text) : esc(line.text) + extra;
    const outline = halo
      ? `stroke="${halo}" stroke-width="${round(size / 4)}" stroke-linejoin="round" paint-order="stroke"`
      : "";
    return `<text x="${round(x)}" y="${round(y)}" font-size="${round(size)}" font-weight="${line.weight}" text-anchor="${anchor}" fill="${line.color || INK}" ${outline}>${content}</text>`;
  });
  const width = Math.min(room * unit, longest);
  const left = { start: x, middle: x - width / 2, end: x - width }[anchor];
  const above = lines[0].size * fitting;
  return { id, svg: svg.join(""), box: { left, top: top - above, width, height: y - top + above * 1.3 } };
};
