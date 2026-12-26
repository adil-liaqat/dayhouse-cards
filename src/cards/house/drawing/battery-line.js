// A dark battery with one bright line of light, as high as its charge.
import { heightIn } from "./battery-size.js";
import { drawBox } from "./box.js";
import { circle, onFront, rounded } from "./shapes.js";

const DEPTH = 0.17;
const LINE = { bottom: 0.24, top: 1.26, half: 0.045, part: 0.062 }; // part: of the width, for a narrow battery
const GLOWS = [
  { size: 0.13, opacity: 0.1 },
  { size: 0.08, opacity: 0.18 },
  { size: 0.035, opacity: 0.34 },
];
const VENT = { z: 1.14, radius: 0.055 };
const FOOT = 0.17; // of the width
const MARK = { gap: 0.05, length: 0.1 };

const drawCabinet = (layer, battery, colors) => {
  const { from, to, bottom } = battery;
  const foot = (to - from) * FOOT;
  for (const start of [from + foot * 0.6, to - foot * 1.6]) {
    layer.front(
      { from: start, to: start + foot, bottom: bottom - 0.05, top: bottom, y: -DEPTH * 0.8 },
      colors.foot,
    );
  }
  drawBox(layer, colors, { ...battery, depth: DEPTH });
  const vent = circle(-DEPTH / 2, heightIn(battery)(VENT.z), VENT.radius);
  layer.polygon(
    vent.map(([y, z]) => [from - 0.004, y, z]),
    colors.vent,
  );
};

export const drawLineBattery = (layer, { battery, model, palette, scale }) => {
  const { graphite } = palette;
  const { from, to } = battery;
  const [bottom, top] = [LINE.bottom, LINE.top].map(heightIn(battery));
  const middle = (from + to) / 2;
  const half = Math.min(LINE.half, (to - from) * LINE.part);
  const heightOf = (percent) => bottom + ((top - bottom) * percent) / 100;
  const drawLight = (end, around, out, fill, options) => {
    const edges = { from: middle - half - around, to: middle + half + around };
    const shape = rounded({ ...edges, bottom: bottom - around, top: end + around }, half + around);
    layer.polygon(onFront(shape, DEPTH + out), fill, options);
  };

  drawCabinet(layer, battery, graphite);
  drawLight(top, 0, 0.004, graphite.track);
  if (model.level) {
    const color = graphite[model.alert || "charge"];
    const charge = Math.max(heightOf(model.level), bottom + 2 * half);
    GLOWS.forEach(({ size, opacity }) => drawLight(charge, size, 0.006, color, `fill-opacity="${opacity}"`));
    drawLight(charge, 0, 0.01, color, 'class="charge"');
    drawLight(charge, -half * 0.6, 0.012, graphite.shine, 'fill-opacity=".55"');
  }
  const marks = model.marks.map((percent) => {
    const start = middle + half + MARK.gap;
    return onFront(
      [
        [start, heightOf(percent)],
        [start + MARK.length, heightOf(percent)],
      ],
      DEPTH + 0.012,
    );
  });
  layer.lines(marks, graphite.mark, 1.3 * scale);
};
