// Where things are in the drawing, in pixels.
const MARGIN = { left: 36, right: 9, axis: 42, top: 12, bottom: 19 };
const LABEL_WIDTH = 64;
const HOUR_STEPS = [5, 15, 30, 60, 120, 180, 360]; // minutes

export const makeFrame = ({ width, height, view, hasAxis }) => {
  const left = MARGIN.left;
  const right = width - (hasAxis ? MARGIN.axis : MARGIN.right);
  const length = view.to - view.from;
  return {
    width,
    height,
    left,
    right,
    top: MARGIN.top,
    bottom: height - MARGIN.bottom,
    x: (minute) => left + ((minute - view.from) / length) * (right - left),
    minuteAt: (x) => view.from + ((x - left) / (right - left)) * length,
  };
};

// The kW scale fits what is shown, and goes below zero only when something does
export const powerScale = (frame, values, headroom) => {
  const highest = values.reduce((max, value) => Math.max(max, value), 0);
  const lowest = values.reduce((min, value) => Math.min(min, value), 0);
  const max = Math.max(1, Math.ceil(highest * headroom));
  const min = lowest < 0 ? Math.min(-1, Math.floor(lowest)) : 0;
  const y = (value) => frame.top + ((max - value) / (max - min)) * (frame.bottom - frame.top);
  return { max, min, y };
};

const levelRange = ({ kind, step, minRange }, values) => {
  if (kind === "percent") {
    return { min: 0, max: 100 };
  }
  let min = Math.floor(Math.min(...values) / step) * step;
  let max = Math.ceil(Math.max(...values) / step) * step;
  if (max - min < minRange) {
    min = Math.floor((min + max - minRange) / 2 / step) * step;
    max = min + minRange;
  }
  return { min, max };
};

// A line of percents or volts has a scale of its own, on the right
export const levelScale = (frame, line, values) => {
  const { min, max } = levelRange(line, values);
  const y = (value) => frame.top + ((max - value) / (max - min)) * (frame.bottom - frame.top);
  return { min, max, y };
};

// Minutes with a label under the drawing
export const labelledMinutes = (frame, { from, to }) => {
  const count = Math.max(2, Math.floor((frame.right - frame.left) / LABEL_WIDTH));
  const step = HOUR_STEPS.find((minutes) => minutes >= (to - from) / count) || HOUR_STEPS.at(-1);
  const minutes = [];
  for (let minute = Math.ceil(from / step) * step; minute <= to; minute += step) {
    minutes.push(minute);
  }
  return minutes;
};
