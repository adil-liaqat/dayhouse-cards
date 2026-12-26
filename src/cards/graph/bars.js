// Draws the days of a month or the last twelve months as bars: solar and home on top, the grid under them.
import { makeFrame } from "./frame.js";
import { dateText } from "./texts.js";
import { line as straight, rect, text } from "./svg.js";

export const SERIES = [
  { id: "solar", name: "Solar", color: "var(--solar)" },
  { id: "home", name: "Home", color: "var(--home)" },
  { id: "bought", name: "Bought", color: "var(--grid)" },
  { id: "sold", name: "Sold", color: "var(--sold)" },
];
const GRID = ["bought", "sold"];
const GRID_SHARE = 0.4; // of the height, when both parts are there
const SPACE = 14; // between the parts
const LABEL_WIDTH = { month: 24, year: 26 };

export const availableSeries = (bars) =>
  SERIES.filter(({ id }) => bars.some((bar) => Number.isFinite(bar[id])));
export const sumOf = (bars, id) => bars.reduce((sum, bar) => sum + (bar[id] || 0), 0);

// 1, 2 or 5 times a power of ten, or a half of it
const roundUp = (value) => {
  const size = 10 ** Math.floor(Math.log10(Math.max(1, value)));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((step) => step * size >= value) * size;
};
const highestOf = (bars, series) =>
  roundUp(Math.max(1, ...bars.flatMap((bar) => series.map(({ id }) => bar[id] || 0))));

const axis = (frame, y, name, { className = "tick", unit = "" } = {}) => {
  const place = { x: frame.left - 6, "text-anchor": "end" };
  return [
    straight(frame.left, y, frame.right, y, className),
    text(name, { ...place, y: y + 3.5 }),
    unit ? text(unit, { ...place, y: y + 14.5 }) : "",
  ].join("");
};

const column = ({ x, width, y, height, color, id }) =>
  rect({ x, y, width, height: Math.max(0, height), rx: Math.min(2, width / 3), fill: color, "data-bar": id });

const ZERO = { className: "zero" };

// Solar and home beside each other
const powerPart = ({ bars, series, frame, slot, top, bottom }) => {
  const max = highestOf(bars, series);
  const width = (slot * 0.72) / series.length;
  const columns = bars.flatMap((bar, index) =>
    series.map(({ id, color }, place) => {
      const height = ((bar[id] || 0) / max) * (bottom - top);
      const x = frame.left + index * slot + slot * 0.14 + place * width;
      return column({ x, width: width * 0.92, y: bottom - height, height, color, id });
    }),
  );
  return axis(frame, top, max, { unit: "kWh" }) + columns.join("") + axis(frame, bottom, 0, ZERO);
};
// Bought above the line, sold below it
const gridPart = ({ bars, series, frame, slot, top, bottom, hasUnit }) => {
  const [bought, sold] = GRID.map((id) => series.find((item) => item.id === id));
  const max = highestOf(bars, series);
  const parts = (bought ? 1 : 0) + (sold ? 1 : 0);
  const size = (bottom - top) / parts;
  const zero = bought ? top + size : top;
  const columns = bars.flatMap((bar, index) => {
    const place = { x: frame.left + index * slot + slot * 0.18, width: slot * 0.64 };
    return [bought, sold].filter(Boolean).map((item) => {
      const height = ((bar[item.id] || 0) / max) * size;
      return column({
        ...place,
        y: item === bought ? zero - height : zero,
        height,
        color: item.color,
        id: item.id,
      });
    });
  });
  return [
    bought ? axis(frame, top, max, { unit: hasUnit ? "kWh" : "" }) : "",
    ...columns,
    sold ? axis(frame, bottom, max) : "",
    axis(frame, zero, 0, ZERO),
  ].join("");
};

const labels = ({ bars, level, frame, slot, language }) => {
  const every = Math.ceil(LABEL_WIDTH[level] / slot);
  return bars
    .map(({ from }, index) => {
      const month = slot < LABEL_WIDTH.year ? "narrow" : "short";
      const name = level === "month" ? String(from.getDate()) : dateText(from, language, { month });
      const isLabelled = level === "year" || index % every === 0;
      const x = frame.left + (index + 0.5) * slot;
      return isLabelled ? text(name, { x, y: frame.height - 4, "text-anchor": "middle" }) : "";
    })
    .join("");
};

/** Gives { html, frame, slot: the width of one bar with its space } */
export const drawBars = ({ size, bars, level, status, hidden, language, now }) => {
  const frame = makeFrame({ ...size, view: { from: 0, to: 1 }, hasAxis: false });
  const slot = (frame.right - frame.left) / bars.length;
  const shown = availableSeries(bars).filter(({ id }) => !hidden.includes(id));
  if (!bars.length || !shown.length) {
    const message = { loading: "Loading…", failed: "Home Assistant did not give the statistics" }[status];
    const place = { x: size.width / 2, y: size.height / 2, "text-anchor": "middle", class: "message" };
    return { html: text(message || "Nothing to show", place), frame, slot };
  }
  const grid = shown.filter(({ id }) => GRID.includes(id));
  const power = shown.filter(({ id }) => !GRID.includes(id));
  const height = frame.bottom - frame.top;
  const hasBoth = grid.length > 0 && power.length > 0;
  const middle = frame.top + height * (1 - GRID_SHARE);
  const part = { bars, frame, slot };
  const touch = bars
    .map(({ from }, index) =>
      from <= now
        ? rect({
            x: frame.left + index * slot,
            y: 0,
            width: slot,
            height: frame.height,
            class: "column",
            "data-act": "open",
            "data-v": String(index),
          })
        : "",
    )
    .join("");
  const html = [
    power.length
      ? powerPart({ ...part, series: power, top: frame.top, bottom: hasBoth ? middle : frame.bottom })
      : "",
    grid.length
      ? gridPart({
          ...part,
          series: grid,
          top: hasBoth ? middle + SPACE : frame.top,
          bottom: frame.bottom,
          hasUnit: !hasBoth,
        })
      : "",
    labels({ bars, level, frame, slot, language }),
    touch,
  ].join("");
  return { html, frame, slot };
};
