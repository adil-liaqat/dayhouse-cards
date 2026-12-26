// A dark battery with a wide bar of light as high as its charge, and a mark at each level that matters.
import { heightIn } from "./battery-size.js";
import { drawBox } from "./box.js";
import { levelColor } from "./part-colors.js";

const LIGHT_BAR = { bottom: 0.18, top: 1.32 };
const GLOWS = [
  { size: 0.1, opacity: 0.12 },
  { size: 0.065, opacity: 0.16 },
  { size: 0.03, opacity: 0.24 },
];

export const drawBarBattery = (layer, { battery, model, palette }) => {
  const { from, to } = battery.bar;
  const { part } = battery;
  const [bottom, top] = [LIGHT_BAR.bottom, LIGHT_BAR.top].map(heightIn(battery));
  const heightOf = (percent) => bottom + ((top - bottom) * percent) / 100;
  const charge = heightOf(model.level || 0);
  const color = levelColor(model.alert, palette);
  drawBox(layer, palette, { ...battery, depth: 0.15 });
  layer.front({ ...battery, y: -0.155 }, layer.gradient(palette.batteryFront));
  const shine = { from: to, to: battery.to - 0.08 * part, bottom, top: charge, y: -0.16 };
  layer.front(shine, layer.gradient([color, color], [0.3, 0.12]));
  for (const { size, opacity } of GLOWS) {
    const around = size * part;
    const glow = { from: from - around, to: to + around, bottom: bottom - around, top: charge + around };
    layer.front({ ...glow, y: -0.165 }, color, `fill-opacity="${opacity}"`);
  }
  layer.front({ from, to, bottom, top, y: -0.17 }, palette.lightBar);
  layer.front({ from, to, bottom, top: charge, y: -0.175 }, color, 'class="charge"');
  const reflection = {
    from: from + 0.05 * part,
    to: from + 0.1 * part,
    bottom: bottom + 0.04 * part,
    top: Math.max(bottom + 0.05 * part, charge - 0.04 * part),
  };
  layer.front({ ...reflection, y: -0.18 }, "#fff", 'fill-opacity=".45"');
  for (const percent of model.marks) {
    const z = heightOf(percent);
    const side = 0.04 * part;
    const mark = { from: from - side, to: to + side, bottom: z - 0.016, top: z + 0.016, y: -0.185 };
    layer.front(mark, palette.mark);
  }
};
