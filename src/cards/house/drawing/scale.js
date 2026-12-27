// How large the texts and lines of the picture are.
const USUAL = { width: 410, height: 262 }; // the texts have their usual size in a picture like this
const MAX_SCALE = 1.35;
const SMALLEST_WIDTH = 225; // below this the texts get smaller
const NARROW = 330;

export const scaleFor = ({ width, height }) => {
  const smallest = Math.min(1, width / SMALLEST_WIDTH);
  return Math.max(smallest, Math.min(MAX_SCALE, width / USUAL.width, height / USUAL.height));
};
export const isNarrowAt = (width, scale) => width / scale < NARROW;
