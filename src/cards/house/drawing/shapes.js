// Shapes and colours that the vehicles, the batteries and the inverter are made of.
const CIRCLE_CORNERS = 28;
const CORNER_STEPS = 5;
const STEPS = 5; // between two points of a smooth line

// The place between b and c on a smooth line through all four (a Catmull-Rom curve). part: 0 at b, 1 at c
const onCurve = ([a, b, c, d], part) =>
  0.5 *
  (2 * b + (c - a) * part + (2 * a - 5 * b + 4 * c - d) * part ** 2 + (3 * b - a - 3 * c + d) * part ** 3);

// A smooth line through the points, as more points
export const smooth = (points) => {
  const last = points.length - 1;
  const line = points.slice(0, last).flatMap((_, index) => {
    const around = [index - 1, index, index + 1, index + 2].map(
      (near) => points[Math.min(last, Math.max(0, near))],
    );
    return Array.from({ length: STEPS }, (_step, step) =>
      [0, 1].map((axis) =>
        onCurve(
          around.map((point) => point[axis]),
          step / STEPS,
        ),
      ),
    );
  });
  return [...line, points[last]];
};

const channels = (color) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
// A colour between two others, written as #rrggbb. part: 0 for the first, 1 for the second
export const mix = (first, second, part) => {
  const others = channels(second);
  const mixed = channels(first).map((value, index) => Math.round(value + (others[index] - value) * part));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
};

// The edge of a circle, as [across, up]
export const circle = (across, up, radius) =>
  Array.from({ length: CIRCLE_CORNERS }, (_, index) => {
    const angle = (index / CIRCLE_CORNERS) * 2 * Math.PI;
    return [across + Math.cos(angle) * radius, up + Math.sin(angle) * radius];
  });

// The edge of a rectangle with round corners, as [across, up]. upperRadius: when the upper corners differ
export const rounded = ({ from, to, bottom, top }, radius, upperRadius = radius) => {
  const corner = (across, up, size, start) =>
    Array.from({ length: CORNER_STEPS + 1 }, (_, step) => {
      const angle = start + (step / CORNER_STEPS) * (Math.PI / 2);
      return [across + Math.cos(angle) * size, up + Math.sin(angle) * size];
    });
  return [
    ...corner(to - upperRadius, top - upperRadius, upperRadius, 0),
    ...corner(from + upperRadius, top - upperRadius, upperRadius, Math.PI / 2),
    ...corner(from + radius, bottom + radius, radius, Math.PI),
    ...corner(to - radius, bottom + radius, radius, 1.5 * Math.PI),
  ];
};

// Points given as [across, up], on an upright plane `out` metres before the front wall
export const onFront = (points, out) => points.map(([across, up]) => [across, -out, up]);

// An upright circle that faces the viewer
export const drawDisc = (layer, [x, y, z], radius, fill, options) =>
  layer.polygon(onFront(circle(x, z, radius), -y), fill, options);

// A rectangle on the ground
export const onGround = ({ from, to, near, far }) => [
  [from, near, 0],
  [to, near, 0],
  [to, far, 0],
  [from, far, 0],
];

export const drawShadow = (layer, { palette, scale }, place, softness) => {
  const blur = `filter="${layer.blur(softness * scale)}"`;
  layer.polygon(onGround(place), palette.shadow, `fill-opacity="${palette.vehicleShadow}" ${blur}`);
};
