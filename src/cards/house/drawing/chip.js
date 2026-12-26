// The small labels in the picture: a dot and a text in a rounded frame.
import { round } from "./layer.js";

const LETTER = 6.1; // the usual width of a letter
const SIDES = 31; // the dot and the room around the text
const HEIGHT = 18;
const FONT = 11.5;
const MARGIN = 2; // to the sides of the picture

// middle: the point of the picture where the chip belongs. It stays inside the picture.
export const chipBox = (text, [x, y], { scale, size }) => {
  const width = (text.length * LETTER + SIDES) * scale;
  const height = HEIGHT * scale;
  const left = Math.max(MARGIN, Math.min(size.width - width - MARGIN, x - width / 2));
  return { left, top: y - height / 2, width, height };
};

// content: the text as SVG. opacity: of the frame and the dot
export const drawChip = (box, { content, color, opacity = 1 }, { card, scale }) => {
  const [left, top, width, height] = [box.left, box.top, box.width, box.height].map(round);
  const middle = top + height / 2;
  return [
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${round(height / 2)}" fill="${card}" fill-opacity=".9" stroke="${color}" stroke-opacity="${opacity}"/>`,
    `<circle cx="${round(left + 11 * scale)}" cy="${round(middle)}" r="${round(3.2 * scale)}" fill="${color}" fill-opacity="${opacity}"/>`,
    `<text x="${round(left + 18 * scale)}" y="${round(middle + 4 * scale)}" font-size="${round(FONT * scale)}" font-weight="600" fill="var(--primary-text-color)">${content}</text>`,
  ].join("");
};
