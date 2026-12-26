// Where the grid line of the house ends: at a pole, at a street cabinet, or outside the picture.
const TOWER = { higher: 0.35, half: 0.75 }; // compared with the usual pole, in metres
const CABINET = { height: 1, half: 0.36 };
// From the house, without a pole. The wire is nearly level, so it stays under the numbers.
const WIRE_AWAY = { direction: [1, 0, 0.1], end: 1.9, cross: 0.95 };
const OUTSIDE = { margin: 12, farthest: 60, steps: 24 }; // pixels, metres

const moved = (point, direction, distance) => point.map((value, axis) => value + direction[axis] * distance);

const topOf = ({ x, y, height }) => [x, y, height];
const atPole = (line, look, pole = line.pole) => ({
  ...line,
  look,
  pole,
  end: topOf(pole),
  tap: [[pole.x, pole.y, 0], topOf(pole)],
});

const atTower = (line) => {
  const pole = { ...line.pole, height: line.pole.height + TOWER.higher };
  const [, ...others] = line.corners;
  const corner = [pole.x + TOWER.half, pole.y, pole.height - 0.15];
  return { ...atPole(line, "tower", pole), corners: [corner, ...others] };
};

// The path without its last part, which goes up the pole
const alongPath = (line) => line.route.slice(2);

const atCabinet = (line) => {
  const { x, y } = line.pole;
  const { height, half } = CABINET;
  const [toStreet, ...others] = line.arrows.selling;
  const arrow = { from: [x - half - 0.8, y, 0], to: [x - half - 0.15, y, 0] };
  return {
    ...line,
    look: "cabinet",
    route: [[x - half + 0.06, y, 0], ...alongPath(line)],
    corners: [[x + 0.55, y, height + 0.1], ...line.corners.slice(1)],
    arrows: { ...line.arrows, selling: [{ ...toStreet, ...arrow }, ...others] },
    end: [x, y, height],
    tap: [
      [x - half, y, 0],
      [x + half, y, height],
    ],
  };
};

const pathAway = (line) => {
  const { x, y } = line.pole;
  const { half } = line.paving;
  const end = [x, y, 0.02];
  return {
    ...line,
    look: "none",
    route: alongPath(line),
    corners: [[x + 0.3, y, 0.3], ...line.corners.slice(1)],
    exit: { from: [x, y, 0], direction: [1, 0, 0] },
    end,
    tap: [
      [x - 1, y - half, 0],
      [x + 0.3, y + half, 0],
    ],
  };
};

const wireAway = (line) => {
  const { direction, end, cross } = WIRE_AWAY;
  const onWire = (distance) => moved(line.hook, direction, distance);
  const [, ...others] = line.arrows.selling;
  return {
    ...line,
    look: "none",
    route: line.route.slice(line.route.indexOf(line.hook)),
    corners: [onWire(end + 0.2)],
    cross: onWire(cross),
    arrows: { ...line.arrows, selling: [{ from: onWire(0.6), to: onWire(1.1) }, ...others] },
    exit: { from: line.hook, direction },
    end: onWire(end),
    tap: [onWire(0.4), onWire(end + 0.2)],
  };
};

/**
 * The grid line with its end. look: what is drawn there. end: the point for its number. tap: corners of what can be
 * tapped. exit: when it goes on, out of the picture (see runOut)
 */
export const withEnd = (line, chosen) => {
  const isPath = Boolean(line.paving);
  switch (chosen) {
    case "none":
      return isPath ? pathAway(line) : wireAway(line);
    case "cabinet": // stands on the path; a wire needs a pole
      return isPath ? atCabinet(line) : atPole(line, "simple");
    case "tower":
      return atTower(line);
    default:
      return atPole(line, chosen);
  }
};

// Lets a line with an exit go on just past the right edge of the picture
export const runOut = (line, camera, width) => {
  if (!line.exit) {
    return line;
  }
  const { from, direction } = line.exit;
  let [near, far] = [0, OUTSIDE.farthest];
  for (let step = 0; step < OUTSIDE.steps; step++) {
    const middle = (near + far) / 2;
    if (camera(moved(from, direction, middle))[0] < width + OUTSIDE.margin) {
      near = middle;
    } else {
      far = middle;
    }
  }
  const outside = moved(from, direction, far);
  return {
    ...line,
    route: [outside, ...line.route],
    paving: line.paving && { ...line.paving, end: outside[0] },
  };
};
