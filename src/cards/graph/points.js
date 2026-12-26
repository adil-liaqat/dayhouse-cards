// The points a line is drawn through, and what is read from them.
import { SLOT } from "./readings.js";

const STEP = 2; // minutes; a value that stayed longer than this is drawn level, not as a slope
const FLAT_TOP = { share: 0.995, minutes: 20 }; // panels at the limit of their inverter

const slotPoints = ({ slots }, { from, to }) => {
  const first = Math.max(0, Math.floor(from / SLOT) - 1);
  return slots
    .slice(first, Math.ceil(to / SLOT) + 1)
    .map((slot, index) => [(first + index + 0.5) * SLOT, slot ? slot.average : null]);
};

// Every reading in view, with the one before and after so the line goes to both edges
const readingPoints = ({ readings }, { from, to }, end) => {
  const after = readings.findIndex(([minute]) => minute > to);
  const last = after < 0 ? readings.length : after + 1;
  const isBefore = readings.findIndex(([minute]) => minute >= from);
  const first = Math.max(0, (isBefore < 0 ? readings.length : isBefore) - 1);
  return readings.slice(first, last).flatMap(([minute, value], index) => {
    const next = readings[first + index + 1]?.[0] ?? end;
    const isSteady = value !== null && next - minute > STEP;
    return isSteady
      ? [
          [minute, value],
          [next, value],
        ]
      : [[minute, value]];
  });
};

// [[minute, value or null], …]
export const pointsOf = (line, view, { isFine, end }) =>
  isFine ? readingPoints(line, view, end) : slotPoints(line, view);

// The highest point in view: { minute, value, from, to }; from and to differ on a flat top
export const highestPoint = (points, view) => {
  const inView = points.filter(
    ([minute, value]) => value !== null && minute >= view.from && minute <= view.to,
  );
  if (!inView.length) {
    return null;
  }
  const best = inView.reduce((top, point) => (point[1] > top[1] ? point : top));
  const isTop = ([, value]) => value >= best[1] * FLAT_TOP.share;
  const index = inView.indexOf(best);
  let first = index;
  let last = index;
  while (first > 0 && isTop(inView[first - 1])) {
    first--;
  }
  while (last < inView.length - 1 && isTop(inView[last + 1])) {
    last++;
  }
  const [from, to] = [inView[first][0], inView[last][0]];
  if (to - from < FLAT_TOP.minutes) {
    return { minute: best[0], value: best[1], from: best[0], to: best[0] };
  }
  return { minute: (from + to) / 2, value: best[1], from, to };
};
