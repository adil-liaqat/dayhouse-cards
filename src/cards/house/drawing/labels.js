// The texts over the picture: the line at the top, the day with its peak hours, and a number for each part
// with a line that leads to it.
import { esc } from "../../../shared/theme.js";
import { round } from "./layer.js";
import { drawPanelNumbers, hasPanelNumbers } from "./panel-numbers.js";
import { chargeTextColor, partColor, stateColor } from "./part-colors.js";
import { drawPartLabels, partLabels } from "./part-labels.js";

const DAY_MINUTES = 1440;
const LETTER = 0.57; // the usual width of a letter, as a part of its height
const SMALLEST_PART = 0.78; // how much a text may shrink
const NUMBERS_TOP = 53;
const INK = "var(--primary-text-color)";
const DIM = "var(--secondary-text-color)";
const FOUR_COLUMNS = [0.035, 0.29, 0.53, 0.785];

// Where the line of each number ends
const targetsOf = (view) => {
  const { battery } = view;
  const { targets } = view.house;
  return {
    battery: [(battery.from + battery.to) / 2, -0.15, battery.top],
    ...targets,
    solar: hasPanelNumbers(view) ? targets.besideNumbers : targets.solar,
    grid: view.gridLine.end,
  };
};

const ICONS = {
  up: "M0 1V-1M-.8 -.2L0 -1L.8 -.2",
  down: "M0 -1V1M-.8 .2L0 1L.8 .2",
  out: "M-1 0H1M.2 -.8L1 0L.2 .8",
  in: "M1 0H-1M-.2 -.8L-1 0L-.2 .8",
  cross: "M-.7 -.7L.7 .7M.7 -.7L-.7 .7",
  sun: "M.9 0H1.15M-.9 0H-1.15M0 .9V1.15M0 -.9V-1.15M.64 .64L.81 .81M-.64 -.64L-.81 -.81M-.64 .64L-.81 .81M.64 -.64L.81 -.81",
};
const TOP_COLORS = { alert: "peakText", soon: "soonText" };

const textAt = (x, y, content, { size, weight = 400, color = INK, anchor = "start" }) =>
  `<text x="${round(x)}" y="${round(y)}" font-size="${round(size)}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${content}</text>`;

// The columns stand where the four parts have them; with fewer parts they share the width
export const columnPositions = (columns, width) => {
  const positions =
    columns.length === 4
      ? FOUR_COLUMNS
      : columns.map((_, index) => 0.035 + (index * 0.95) / Math.max(columns.length, 2));
  return positions.map((position) => position * width);
};

const drawTopLine = ({ model, palette, size, scale, isNarrow }) => {
  const { text, detail, short, tone } = model.top;
  const y = 19.5 * scale;
  return [
    `<circle cx="${14 * scale}" cy="${15.5 * scale}" r="${4 * scale}" fill="${palette[tone]}"/>`,
    textAt(23 * scale, y, esc(text), {
      size: 12 * scale,
      weight: 600,
      color: palette[TOP_COLORS[tone]],
    }),
    textAt(size.width - 12 * scale, y, esc((isNarrow && short) || detail), {
      size: 11.5 * scale,
      anchor: "end",
      color: DIM,
    }),
  ].join("");
};

// The day from midnight to midnight with the peak hours in red and a dot for now
const drawDayBar = ({ model, palette, size, scale, card }) => {
  const { peakBar, minute } = model;
  const left = 12 * scale;
  const width = size.width - 2 * left;
  const height = 4.5 * scale;
  const y = 27 * scale;
  const xOf = (time) => left + (width * time) / DAY_MINUTES;
  const bar = (from, to, fill, options = "") =>
    `<rect x="${round(xOf(from))}" y="${y}" width="${round(xOf(to) - xOf(from))}" height="${height}" rx="${height / 2}" fill="${fill}" ${options}/>`;
  const { start, end, isNow } = peakBar;
  const parts =
    start < end
      ? [[start, end]]
      : [
          [start, DAY_MINUTES],
          [0, end],
        ];
  return [
    bar(0, DAY_MINUTES, palette.dayBar),
    ...parts.map(([from, to]) => bar(from, to, palette.alert, `class="peak" opacity="${isNow ? 1 : 0.6}"`)),
    `<circle class="now" cx="${round(xOf(minute))}" cy="${y + height / 2}" r="${4.2 * scale}" fill="${INK}" stroke="${card}" stroke-width="${1.6 * scale}"/>`,
  ].join("");
};

const drawIcon = (name, x, y, color, scale) => {
  const size = 3.6 * scale;
  const center = name === "sun" ? `<circle r=".48" fill="${color}" stroke="none"/>` : "";
  return `<g data-icon="${name}" transform="translate(${round(x)} ${round(y)}) scale(${round(size)})" fill="none" stroke="${color}" stroke-width=".47" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name]}"/>${center}</g>`;
};

// Long texts get a little smaller, so they stay in their column
const fittingSize = (text, size, room) => {
  const width = text.length * LETTER * size || 1;
  return size * Math.max(SMALLEST_PART, Math.min(1, room / width));
};

// The coloured word under a number.
const drawState = (state, x, y, room, { palette, scale, isNarrow }) => {
  const isShort = isNarrow && state.short;
  const text = isShort ? state.short : state.text;
  const color = stateColor(state, palette);
  const textX = x + (state.icon ? 18 : 7) * scale;
  const usual = isNarrow ? 10 : 10.5;
  const size = fittingSize(text, usual * scale, room - (textX - x));
  if (!color) {
    return textAt(textX, y, esc(text), { size, color: DIM });
  }
  const icon = state.icon ? drawIcon(state.icon, x + 11.5 * scale, y - 3.7 * scale, color, scale) : "";
  return icon + textAt(textX, y, esc(text), { size, weight: 600, color });
};

const valueColor = (id, { model, palette }) => {
  if (id === "grid" && model.cut) {
    return palette.peakText;
  }
  return id === "battery" ? chargeTextColor(model, palette) : undefined;
};

const drawLeader = (x, target, color, { scale, card, isNarrow }, hasExtraLine) => {
  const top = (NUMBERS_TOP - 11) * scale;
  const underText = (NUMBERS_TOP + (isNarrow && hasExtraLine ? 48 : 35)) * scale;
  const bend = Math.max(underText, target[1] - Math.abs(target[0] - x) * 0.45);
  const [targetX, targetY] = target.map(round);
  return [
    `<path d="M${round(x)} ${round(top)}V${round(bend)}L${targetX} ${targetY}" fill="none" stroke="${INK}" stroke-opacity=".38"/>`,
    `<circle cx="${targetX}" cy="${targetY}" r="${round(3.4 * scale)}" fill="${color}" stroke="${card}" stroke-width="1.6"/>`,
  ].join("");
};

// With labels beside the parts too, a line in the colour of the part is enough
const drawMark = (x, color, { scale }) => {
  const [top, bottom] = [NUMBERS_TOP - 11, NUMBERS_TOP + 29].map((y) => round(y * scale));
  return `<path d="M${round(x)} ${top}V${bottom}" stroke="${color}" stroke-width="${round(2 * scale)}" stroke-linecap="round"/>`;
};

const drawColumn = (column, x, room, view) => {
  const { scale, camera, isNarrow, hasPartLabels } = view;
  const { id, name, value, state, extra } = column;
  const textX = x + 7 * scale;
  const y = NUMBERS_TOP * scale;
  const withUnit = esc(value).replace(
    / (kW|W)$/,
    '<tspan font-size=".68em" font-weight="500" dx="3">$1</tspan>',
  );
  const beside =
    extra && !isNarrow
      ? `<tspan fill="${DIM}" font-weight="400" font-size=".95em" dx="4">${extra}</tspan>`
      : "";
  return [
    hasPartLabels
      ? drawMark(x, partColor(id, view), view)
      : drawLeader(x, camera(targetsOf(view)[id]), partColor(id, view), view, Boolean(extra)),
    textAt(textX, y, withUnit, {
      size: fittingSize(value, (isNarrow ? 13.5 : 15.5) * scale, room - 7 * scale),
      weight: 700,
      color: valueColor(id, view),
    }),
    textAt(textX, y + 14 * scale, name + beside, { size: 11 * scale, weight: 500 }),
    drawState(state, x, y + 27 * scale, room, view),
    extra && isNarrow ? textAt(textX, y + 39.5 * scale, extra, { size: 10 * scale, color: DIM }) : "",
  ].join("");
};

const drawColumns = (view) => {
  const { model, size, scale } = view;
  const positions = columnPositions(model.columns, size.width);
  return model.columns.map((column, index) => {
    const end = positions[index + 1] ?? size.width;
    return drawColumn(column, positions[index], end - positions[index] - 3 * scale, view);
  });
};

// The line with the peak hours, the day, and the numbers when they are at the top
export const drawTop = (view) =>
  [
    drawTopLine(view),
    view.model.peakBar ? drawDayBar(view) : "",
    ...(view.hasColumns ? drawColumns(view) : []),
  ].join("");

export const drawLabels = (view) =>
  [
    drawTop(view),
    drawPanelNumbers(view, view.hasPartLabels ? partLabels(view) : []),
    view.hasPartLabels ? drawPartLabels(view) : "",
  ].join("");
export { NUMBERS_TOP };
