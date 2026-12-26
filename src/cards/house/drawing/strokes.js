// The strokes that the lines are made of. Widths and lengths are for scale 1.
import { round } from "./layer.js";
import { USUAL_SPEED } from "./speed.js";

// Gives a function that draws the whole path once
export const strokeOf =
  (path, scale) =>
  (color, width, opacity = 1, options = "") =>
    `<path d="${path}" fill="none" stroke="${color}" stroke-width="${round(width * scale)}" stroke-opacity="${opacity}" stroke-linejoin="round" ${options}/>`;

/**
 * Gives a function that draws pieces which travel along the path, one in every `every` pixels.
 * All pieces of a line end at the same place, so shorter ones on longer ones make a bright head with a tail.
 * speed: how much faster than the dashes
 */
export const travellerOf = (stroke, { id, scale, every, speed = 1 }) => {
  const seconds = (every / (USUAL_SPEED * speed)).toFixed(2);
  return (color, width, opacity, length) => {
    const [piece, gap, end] = [length, every - length, length - every].map((value) => round(value * scale));
    const style = `stroke-dasharray:${piece}px ${gap}px;--from:${piece}px;--to:${end}px;--time:${seconds}s`;
    return stroke(color, width, opacity, `class="flow scaled travel" data-flow="${id}" style="${style}"`);
  };
};
