// How large the battery on the front wall is.
const BOTTOM = 0.08;
const TOPS = { small: 1, medium: 1.18, large: 1.42 };
const CABLE = { usual: 1.02, underTop: 0.1 };

/**
 * The battery of a house in a size, as { from, to, bottom, top, bar: { from, to }, cable: the height of its cable,
 * part: its height compared with the large one }
 */
export const batteryShape = (house, size) => {
  const top = TOPS[size];
  return {
    ...house.batteries[size],
    bottom: BOTTOM,
    top,
    cable: Math.min(CABLE.usual, top - CABLE.underTop),
    part: (top - BOTTOM) / (TOPS.large - BOTTOM),
  };
};

// The looks are drawn for the large battery. Returns (height on that one) => height on this one
export const heightIn =
  ({ bottom, part }) =>
  (height) =>
    bottom + (height - bottom) * part;
