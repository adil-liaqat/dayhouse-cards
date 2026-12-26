// How a cable looks, in the styles that can be chosen. The class "flow" marks what moves (see speed.js).
import { roundedPath } from "./layer.js";
import { jaggedPath, lightsView } from "./lightning.js";
import { strokeOf, travellerOf } from "./strokes.js";

const CORNER = 6;
const LARGE = 1.15; // from this scale on the dashes are longer
const CALM = { thinnest: 2.2, perKilowatt: 1.15, most: 6, usual: 1.6, step: 0.4 }; // kW, and pixels of width
// Under the dashes: its width, and its opacity
const THIN_LINE = { width: 2.2, idle: 0.24, moving: 0.32, peak: 0.4 };
// A glow of a few wide faint strokes. A blur filter would be drawn again on every frame of the animation.
const GLOW = {
  usual: [
    { width: 9, opacity: 0.12 },
    { width: 6.5, opacity: 0.18 },
    { width: 4.6, opacity: 0.26 },
  ],
  peak: [
    { width: 14, opacity: 0.13 },
    { width: 10.5, opacity: 0.2 },
    { width: 7, opacity: 0.32 },
  ],
};

// The line that is always there. Light travels on it while power runs.
const thinLine = ({ color, isMoving, isPeak }, stroke) => {
  const usual = isMoving ? THIN_LINE.moving : THIN_LINE.idle;
  return stroke(color, THIN_LINE.width, isPeak ? THIN_LINE.peak : usual);
};

// Short glowing dashes. widths: { usual, peak }, each with the width of the dash and of its glow
const dashesOf = (widths) => (cable, stroke) => {
  const { id, color, isPeak, scale } = cable;
  const { dash, glow } = widths[isPeak ? "peak" : "usual"];
  const moving = `class="flow ${scale >= LARGE ? "large" : ""}" data-flow="${id}"`;
  return stroke(color, glow, 0.28, moving) + stroke(color, dash, 1, moving);
};
const dashes = dashesOf({ usual: { dash: 3.6, glow: 7.4 }, peak: { dash: 4.4, glow: 9 } });
// As wide as the line they travel on
const narrow = dashesOf({
  usual: { dash: THIN_LINE.width, glow: 4.6 },
  peak: { dash: THIN_LINE.width, glow: 6 },
});

// A grey cable that lights up while power runs, with small white dots that travel on it
const dots = ({ id, color, isMoving, isPeak }, stroke, palette) => {
  const cable = stroke(palette.cable, 2.6);
  if (!isMoving) {
    return cable + (isPeak ? stroke(color, 2.6, 0.6) : "");
  }
  const glow = GLOW[isPeak ? "peak" : "usual"].map(({ width, opacity }) => stroke(color, width, opacity));
  return [
    cable,
    `<g class="${isPeak ? "pulse" : ""}">${glow.join("")}</g>`,
    stroke(color, isPeak ? 3.8 : 2.8),
    stroke("#fff", isPeak ? 2 : 1.5, 0.9, `class="flow dots" data-flow="${id}"`),
  ].join("");
};

// Bright heads with a tail that fades
const comets = (cable, stroke) => {
  const { color, isPeak } = cable;
  const travelling = travellerOf(stroke, { ...cable, every: 78, speed: 1.7 });
  const tail = [
    { length: 46, width: 2.2, opacity: 0.16 },
    { length: 36, width: 2.8, opacity: 0.2 },
    { length: 26, width: 3.4, opacity: 0.28 },
    { length: 16, width: 4, opacity: 0.42 },
    { length: 7, width: 4.6, opacity: 0.8 },
  ];
  const strength = isPeak ? 1.25 : 1;
  const parts = tail.map(({ length, width, opacity }) =>
    travelling(color, width * strength, opacity, length),
  );
  return parts.join("") + travelling("#fff", 2.2, 1, 2);
};

// Glowing balls with a white centre: dashes without a length, with round ends
const beads = (cable, stroke) => {
  const { color, isPeak } = cable;
  const travelling = travellerOf(stroke, { ...cable, every: 24 });
  const DOT = 0.1;
  return [
    travelling(color, isPeak ? 13 : 11, 0.16, DOT),
    travelling(color, isPeak ? 8.6 : 7.2, 1, DOT),
    travelling("#fff", 3, 0.85, DOT),
  ].join("");
};

const lightning = (cable) => lightsView(cable, jaggedPath(cable.points, cable.scale));
const shooting = (cable) => lightsView(cable, cable.path);

// Nothing travels: the line is thicker with more power, and its glow breathes slowly
const calm = ({ color, power, byPower }, stroke) => {
  const thickness = byPower ? Math.min(CALM.most, Math.abs(power)) * CALM.perKilowatt : CALM.usual;
  const width = CALM.thinnest + Math.round(thickness / CALM.step) * CALM.step; // drawn again only when it shows
  return stroke(color, width + 6, 0.2, 'class="breath"') + stroke(color, width);
};

// What is drawn on the thin line while power runs. "dots" has a cable of its own.
const LIGHT = { dashes, narrow, comets, lightning, shooting, beads, calm };

/** cable: { id, points of the house, color, power, isMoving, isPeak }. byPower: whether more power shows */
export const drawCable = (layer, cable, { palette, scale, lineStyle, byPower }) => {
  const points = cable.points.map(layer.camera);
  const path = roundedPath(points, CORNER * scale);
  const stroke = strokeOf(path, scale);
  const line = { ...cable, points, path, scale, byPower };
  if (lineStyle === "dots") {
    layer.add(dots(line, stroke, palette));
    return;
  }
  layer.add(thinLine(line, stroke) + (line.isMoving ? LIGHT[lineStyle](line, stroke) : ""));
};

// The cable of the grid during a power cut
export const drawCutCable = (layer, points, { palette, scale }) => {
  const path = roundedPath(points.map(layer.camera), CORNER * scale);
  const gaps = `stroke-dasharray="${4 * scale} ${4.5 * scale}"`;
  layer.add(strokeOf(path, scale)(palette.noPower, 2.6, 1, gaps));
};
