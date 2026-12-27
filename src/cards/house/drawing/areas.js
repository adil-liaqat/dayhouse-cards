// The places over the numbers at the top that can be tapped, as { id, left, top, width, height }.
import { columnPositions, NUMBERS_TOP } from "./labels.js";

// The battery has three values: its charge, its voltage and its power
const batteryAreas = ({ left, width }, { scale, isNarrow }) => {
  const top = (offset) => (NUMBERS_TOP + offset) * scale;
  const height = (value) => value * scale;
  const areas = [{ id: "level", left, top: top(-14), width, height: height(18) }];
  if (isNarrow) {
    return [
      { ...areas[0], height: height(31) },
      { id: "battery", left, top: top(17), width, height: height(13) },
      { id: "batteryVoltage", left, top: top(30), width, height: height(18) },
    ];
  }
  const name = 47 * scale;
  return [
    ...areas,
    { id: "level", left, top: top(4), width: name, height: height(13) },
    { id: "batteryVoltage", left: left + name, top: top(3), width: width - name, height: height(16) },
    { id: "battery", left, top: top(17), width, height: height(15) },
  ];
};

export const numberAreas = (view) => {
  const { model, size, scale } = view;
  const positions = columnPositions(model.columns, size.width);
  return model.columns.flatMap(({ id }, index) => {
    const left = positions[index];
    const width = (positions[index + 1] ?? size.width) - left - 2;
    if (id === "battery") {
      return batteryAreas({ left, width }, view);
    }
    return [{ id, left, top: (NUMBERS_TOP - 13) * scale, width, height: 44 * scale }];
  });
};

// The box around some points of the picture
export const boxOf = (projected) => {
  const xs = projected.map(([x]) => x);
  const ys = projected.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
};

// A box that is large enough for a finger
export const atLeast = (size, { left, top, width, height }) => {
  const [moreWidth, moreHeight] = [width, height].map((side) => Math.max(0, size - side));
  return {
    left: left - moreWidth / 2,
    top: top - moreHeight / 2,
    width: width + moreWidth,
    height: height + moreHeight,
  };
};
