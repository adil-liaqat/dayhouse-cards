// Draws a day: shading, scales, lines, the highest point and the path of the sun.
import { powerText } from "../../shared/power.js";
import { labelledMinutes, levelScale, makeFrame, powerScale } from "./frame.js";
import { highestPoint, pointsOf } from "./points.js";
import { DAY_MINUTES } from "./readings.js";
import { sunArch, sunTimes } from "./sun-path.js";
import { areaPath, line as straight, linePath, path, px, rect, runsOf, text, tint } from "./svg.js";

const HEADROOM = 1.12; // over the highest point, for its label
const LEAST_TO_MARK = 0.1; // kW
const GAP_LABEL = 56; // pixels
const LETTER = 6.3; // about the width of one in the label of the highest point

const isPower = ({ kind }) => kind === "power";

const band = (frame, { from, to }, rest) => {
  const [start, end] = [Math.max(frame.left, frame.x(from)), Math.min(frame.right, frame.x(to))];
  return end > start
    ? rect({ x: start, y: 0, width: Math.max(1.5, end - start), height: frame.bottom, ...rest })
    : "";
};

const peakSpans = ({ start, end }) =>
  start < end
    ? [{ from: start, to: end }]
    : [
        { from: 0, to: end },
        { from: start, to: DAY_MINUTES },
      ];

const gapBand = (scene, frame, gap) => {
  const [start, end] = [Math.max(frame.left, frame.x(gap.from)), Math.min(frame.right, frame.x(gap.to))];
  const label =
    end - start > GAP_LABEL
      ? text("No data", { x: (start + end) / 2, y: 11, "text-anchor": "middle", class: "gap-label" })
      : "";
  return band(frame, gap, { fill: `url(#${scene.id}stripes)`, class: "gap" }) + label;
};

const shading = (scene, frame) => {
  const { peak, model, options } = scene;
  const peaks = peak && options.peak ? peakSpans(peak) : [];
  return [
    ...peaks.map((span) => band(frame, span, { class: "peak" })),
    ...(options.power_cuts ? model.cuts : []).map((span) => band(frame, span, { class: "cut" })),
  ].join("");
};

const powerAxis = (frame, { min, max, y }) => {
  const ticks = [max, max / 2, 0, ...(min < 0 ? [min] : [])];
  return ticks
    .map((value) => {
      const height = y(value);
      const name = value === max ? `${value} kW` : String(value).replace("-", "−");
      return (
        straight(frame.left, height, frame.right, height, value === 0 ? "zero" : "tick") +
        text(name, { x: frame.left - 6, y: height + 3.5, "text-anchor": "end" })
      );
    })
    .join("");
};

const timeAxis = (scene, frame) =>
  labelledMinutes(frame, scene.view)
    .map((minute) => {
      const x = frame.x(minute);
      const anchor = x < frame.left + 18 ? "start" : "middle";
      const isAtEnd = x > frame.right - 18;
      const place = isAtEnd ? { x: frame.right, "text-anchor": "end" } : { x, "text-anchor": anchor };
      return text(scene.texts.hour(minute), { ...place, y: frame.height - 4 });
    })
    .join("");

// The scales on the right: up to three small numbers above each other, each in the colour of its line
const levelAxis = (frame, levels) => {
  const place = (share) => frame.top + (1 - share) * (frame.bottom - frame.top);
  return [1, 0.5, 0]
    .flatMap((share) =>
      levels.map(({ line, scale }, index) => {
        const value = Math.round(scale.min + (scale.max - scale.min) * share);
        const shift = (index - (levels.length - 1) * (1 - share)) * 11;
        return text(`${value}${line.kind === "percent" ? "%" : " V"}`, {
          x: frame.right + 6,
          y: place(share) + 3.5 + shift,
          class: "level",
          style: `--line:${line.color}`,
        });
      }),
    )
    .join("");
};

const drawLine = (frame, { line, points, scale }) => {
  const runs = runsOf(points, (minute, value) => [frame.x(minute), scale.y(value)]);
  const area = line.fill
    ? path(areaPath(runs, scale.y(0)), { fill: tint(line.color, line.fill * 100), "data-area": line.id })
    : "";
  return (
    area +
    path(linePath(runs), {
      class: "line",
      stroke: line.color,
      "stroke-width": line.width,
      "stroke-dasharray": line.dash,
      "data-line": line.id,
    })
  );
};

const highestLabel = (scene, frame, drawn) => {
  const solar = drawn.find(({ line }) => line.id === "solar");
  const top = solar && scene.options.highest ? highestPoint(solar.points, scene.view) : null;
  if (!top || top.value < LEAST_TO_MARK) {
    return null;
  }
  const { texts } = scene;
  const time =
    top.from === top.to ? texts.time(top.minute) : `${texts.time(top.from)} – ${texts.time(top.to)}`;
  const label = `${powerText(top.value)} · ${time}`;
  const width = label.length * LETTER + 14;
  const [x, y] = [frame.x(top.minute), solar.scale.y(top.value)];
  const left = Math.max(frame.left + 2, Math.min(frame.right - width - 2, x - width / 2));
  return { x, y, left, width, top: Math.max(1, y - 29), label };
};
const drawHighest = (mark) =>
  mark
    ? `<g class="highest"><circle cx="${px(mark.x)}" cy="${px(mark.y)}" r="4.5"/>
        <g class="tag">${rect({ x: mark.left, y: mark.top, width: mark.width, height: 19, rx: 9.5 })}
        ${text(mark.label, { x: mark.left + mark.width / 2, y: mark.top + 13.5, "text-anchor": "middle" })}</g></g>`
    : "";

// What is drawn first lies under the rest: the large areas, then the appliances, and the home on top
const FIRST = ["grid", "battery", "solar"];
const rankOf = ({ line: { id } }) => {
  if (id === "home") {
    return FIRST.length + 1;
  }
  return FIRST.includes(id) ? FIRST.indexOf(id) : FIRST.length;
};

const messageOf = ({ status, model }) => {
  if (status === "loading") {
    return "Loading…";
  }
  if (status === "failed") {
    return "Home Assistant did not give the history";
  }
  return model.lines.some(({ readings }) => readings.length) ? "" : "No readings on this day";
};

const definitions = (id, frame) => `<defs>
  <clipPath id="${id}clip">${rect({ x: frame.left, y: 0, width: frame.right - frame.left, height: frame.height })}</clipPath>
  <pattern id="${id}stripes" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="3" height="7" class="stripe"/></pattern></defs>`;

/**
 * scene: { id, size, view, model (from buildDay), status, shown: ids of the lines, options, peak, sun, now, texts,
 * isFine }. Gives { html, frame, drawn: [{ line, points, scale }], mark: the highest point }.
 */
export const drawDay = (scene) => {
  const { model, view, options, now, id } = scene;
  const lines = model.lines.filter((line) => scene.shown.includes(line.id));
  const withPoints = lines.map((line) => ({ line, points: pointsOf(line, view, scene) }));
  const valuesOf = ({ points }) => points.map(([, value]) => value).filter((value) => value !== null);
  const levels = withPoints.filter((item) => !isPower(item.line) && valuesOf(item).length);
  const powers = withPoints.filter(({ line }) => isPower(line));
  const frame = makeFrame({ ...scene.size, view, hasAxis: levels.length > 0 });
  const isMarked = options.highest && scene.shown.includes("solar");
  const scale = powerScale(frame, powers.flatMap(valuesOf), isMarked ? HEADROOM : 1);
  const drawnPowers = powers.map((item) => ({ ...item, scale }));
  const drawnLevels = levels.map((item) => ({
    ...item,
    scale: levelScale(frame, item.line, valuesOf(item)),
  }));
  const sorted = [...drawnPowers].sort((a, b) => rankOf(a) - rankOf(b));
  const drawn = [...drawnPowers, ...drawnLevels];
  const mark = highestLabel(scene, frame, drawn);
  const message = messageOf(scene);
  const hasSun = options.sun_path && scene.sun;
  const clipped = [
    shading(scene, frame),
    hasSun ? sunArch(scene, frame, scale) : "",
    ...[...sorted, ...drawnLevels].map((item) => drawLine(frame, item)),
    ...(options.data_gaps ? model.gaps : []).map((gap) => gapBand(scene, frame, gap)),
    hasSun ? sunTimes(scene, frame, scale) : "",
    now === null ? "" : straight(frame.x(now), 0, frame.x(now), frame.bottom, "now"),
  ];
  const html = `${definitions(id, frame)}
    ${powerAxis(frame, scale)}${levelAxis(frame, drawnLevels)}${timeAxis(scene, frame)}
    <g clip-path="url(#${id}clip)">${clipped.join("")}</g>${drawHighest(mark)}
    ${message ? text(message, { x: (frame.left + frame.right) / 2, y: frame.height / 2, "text-anchor": "middle", class: "message" }) : ""}`;
  return { html, frame, drawn, mark };
};
