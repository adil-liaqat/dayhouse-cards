// The slider under the graph: the whole day in small, with the shown part in a window.
import { DAY_MINUTES } from "./readings.js";
import { pointsOf } from "./points.js";
import { areaPath, linePath, path, rect, runsOf } from "./svg.js";
import { WHOLE_DAY } from "./zoom.js";

const HEIGHT = 100;
const TOP = 10;

// peak: { start, end } or null
export const overviewView = (model, peak) => {
  const lines = ["solar", "home"].map((id) => model.lines.find((line) => line.id === id)).filter(Boolean);
  const drawn = lines.map((line) => ({
    line,
    points: pointsOf(line, WHOLE_DAY, { isFine: false, end: model.end }),
  }));
  const max = Math.max(1, ...drawn.flatMap(({ points }) => points.map(([, value]) => value || 0)));
  const toXY = (minute, value) => [minute, HEIGHT - (Math.max(0, value) / max) * (HEIGHT - TOP)];
  const shapes = drawn.map(({ line, points }) => {
    const runs = runsOf(points, toXY);
    return line.id === "solar"
      ? path(areaPath(runs, HEIGHT), { class: "solar" })
      : path(linePath(runs), { class: "home" });
  });
  const band = (from, to) => rect({ x: from, y: 0, width: to - from, height: HEIGHT, class: "peak" });
  if (!peak) {
    return shapes.join("");
  }
  const { start, end } = peak;
  const bands = start < end ? [band(start, end)] : [band(0, end), band(start, DAY_MINUTES)];
  return [...bands, ...shapes].join("");
};

// Moves the window and its ends without drawing them again, so a finger can hold them
export const placeWindow = (slider, { from, to }, timeText) => {
  const place = (minute) => `${((minute / DAY_MINUTES) * 100).toFixed(3)}%`;
  const [before, after, view] = ["i:nth-of-type(1)", "i:nth-of-type(2)", ".window"].map((selector) =>
    slider.querySelector(`:scope > ${selector}`),
  );
  before.style.cssText = `left:0;width:${place(from)}`;
  after.style.cssText = `left:${place(to)};right:0`;
  view.style.cssText = `left:${place(from)};width:${place(to - from)}`;
  for (const [edge, minute] of Object.entries({ from, to })) {
    const button = slider.querySelector(`[data-edge="${edge}"]`);
    button.style.left = place(minute);
    button.setAttribute("aria-valuenow", Math.round(minute));
    button.setAttribute("aria-valuetext", minute >= DAY_MINUTES ? "midnight" : timeText(minute));
  }
};
