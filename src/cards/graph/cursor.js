// What the graph says at one moment.
import { SLOT, valueAt } from "./readings.js";
import { lineText } from "./texts.js";

const CUT_COLOR = "var(--c-dim)";
const GAP_COLOR = "var(--gap)";

const nearestReading = (lines, minute, { from, to }, end) => {
  const last = Math.min(to, end);
  let nearest = null;
  for (const { readings } of lines) {
    for (const [time, value] of readings) {
      const isCloser = nearest === null || Math.abs(time - minute) < Math.abs(nearest - minute);
      if (value !== null && time >= from && time <= last && isCloser) {
        nearest = time;
      }
    }
  }
  return nearest;
};

const covers = (minute, length) => (span) => span.from < minute + length && span.to > minute;

/**
 * scene and drawing: see plot.js. Gives { minute, title, rows: [{ color, text }], dots: [{ x, y, color }] },
 * or null where there is nothing to read.
 */
export const readDay = (scene, { frame, drawn }, wanted) => {
  const { model, view, texts, isFine, options } = scene;
  const minuteInView = Math.max(view.from, Math.min(view.to, model.end - 0.01, wanted));
  const lines = drawn.map(({ line }) => line);
  const slot = Math.floor(minuteInView / SLOT);
  const reading = isFine ? nearestReading(lines, minuteInView, view, model.end) : null;
  const minute = reading ?? (slot + 0.5) * SLOT;
  if (!lines.length || minuteInView > model.end) {
    return null;
  }
  const isAt = reading === null ? covers(slot * SLOT, SLOT) : covers(reading, 0.001);
  const valueOf = (line) =>
    reading === null ? (line.slots[slot]?.average ?? null) : valueAt(line.readings, reading);
  const values = drawn
    .map(({ line, scale }) => ({ line, scale, value: valueOf(line) }))
    .filter(({ line, value }) => value !== null || !line.isAppliance);
  const gap = options.data_gaps ? model.gaps.find(isAt) : null;
  const isCut = options.power_cuts && model.cuts.some(isAt);
  const isKnown = values.some(({ value }) => value !== null);
  const rows = [
    ...(isCut ? [{ color: CUT_COLOR, text: "Power cut" }] : []),
    ...(gap ? [{ color: GAP_COLOR, text: `No data ${texts.span(gap)}` }] : []),
    ...(isKnown || !gap
      ? values.map(({ line, value }) => ({ color: line.color, text: lineText(line, value) }))
      : []),
  ];
  const dots = values
    .filter(({ value }) => value !== null)
    .map(({ line, scale, value }) => ({ x: frame.x(minute), y: scale.y(value), color: line.color }));
  const title =
    reading === null ? texts.span({ from: slot * SLOT, to: (slot + 1) * SLOT }) : texts.time(reading);
  return { minute, x: frame.x(minute), title, rows, dots };
};
