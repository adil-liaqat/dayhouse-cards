// A white battery with a black panel: a small screen, and ten lamps for its charge.
import { heightIn } from "./battery-size.js";
import { drawBox } from "./box.js";
import { levelColor } from "./part-colors.js";
import { circle, onFront, rounded } from "./shapes.js";

const DEPTH = 0.17;
const WING_DEPTH = 0.12;
const WING = 0.13; // of the width, on each side
const PLUGS = [0.2, 0.36, 0.64, 0.8]; // where they are, as a part of the width
const PANEL = { bottom: 0.2, top: 1.36, half: 0.17, part: 0.24 };
const SCREEN = { bottom: 1.17, bar: 1.21, top: 1.31, side: 0.035 };
const LAMPS = { count: 10, first: 0.32, last: 1.07 };
// As a part of the space from lamp to lamp
const RADIUS = { on: 0.4, off: 0.28, glow: 0.62 };

const drawCase = (layer, battery, cabinet) => {
  const { from, to, bottom, top } = battery;
  const width = to - from;
  for (const part of PLUGS) {
    const x = from + part * width;
    layer.front(
      { from: x - 0.025, to: x + 0.025, bottom: top, top: top + 0.05, y: -DEPTH / 2 },
      cabinet.black,
    );
  }
  drawBox(layer, { ...cabinet, boxFront: cabinet.wings }, { ...battery, depth: WING_DEPTH });
  drawBox(layer, cabinet, {
    from: from + WING * width,
    to: to - WING * width,
    bottom,
    top,
    depth: DEPTH,
  });
};

export const drawLampsBattery = (layer, { battery, model, palette, scale }) => {
  const { cabinet } = palette;
  const { from, to } = battery;
  const height = heightIn(battery);
  const middle = (from + to) / 2;
  const half = Math.min(PANEL.half, (to - from) * PANEL.part);
  const front = (points, out, fill, options) => layer.polygon(onFront(points, DEPTH + out), fill, options);

  drawCase(layer, battery, cabinet);
  const panel = {
    from: middle - half,
    to: middle + half,
    bottom: height(PANEL.bottom),
    top: height(PANEL.top),
  };
  front(rounded(panel, half * 0.95, 0.035), 0.004, cabinet.black);
  const screen = { from: panel.from + SCREEN.side, to: panel.to - SCREEN.side, y: -DEPTH - 0.008 };
  const screenBottom = height(SCREEN.bottom);
  layer.front({ ...screen, bottom: screenBottom, top: height(SCREEN.top) }, cabinet.panelScreen);
  layer.front({ ...screen, bottom: screenBottom, top: height(SCREEN.bar) }, cabinet.panelScreenBar);

  const [first, last] = [LAMPS.first, LAMPS.last].map(height);
  const step = (last - first) / (LAMPS.count - 1);
  const color = levelColor(model.alert, palette);
  const lit = model.level ? Math.max(1, Math.round((model.level / 100) * LAMPS.count)) : 0;
  const lamp = (index, radius) => circle(middle, first + index * step, radius * step);
  for (let index = 0; index < LAMPS.count; index++) {
    if (index < lit) {
      front(lamp(index, RADIUS.glow), 0.008, color, 'fill-opacity=".3"');
      front(lamp(index, RADIUS.on), 0.01, color, 'class="charge"');
    } else {
      front(lamp(index, RADIUS.off), 0.01, cabinet.panelLampOff);
    }
  }
  // each mark is between the lamps below and above that level
  const marks = model.marks.flatMap((percent) => {
    const z = first + (percent / LAMPS.count - 0.5) * step;
    const [near, far] = [RADIUS.glow * step + 0.015, half - 0.02];
    return [-1, 1].map((side) =>
      onFront(
        [
          [middle + side * near, z],
          [middle + side * far, z],
        ],
        DEPTH + 0.012,
      ),
    );
  });
  layer.lines(marks, cabinet.panelMark, 0.9 * scale);
};
