// Turns points of the house into points of the picture: a perspective view in which upright lines stay upright.
const FILLED = { width: 0.94, height: 0.99 }; // of the area
const STEPS = 24;

const projection = ({ eye, direction }) => {
  const length = Math.hypot(...direction);
  const [forwardX, forwardY] = direction.map((part) => part / length);
  return ([x, y, z]) => {
    const dx = x - eye[0];
    const dy = y - eye[1];
    const distance = dx * forwardX + dy * forwardY;
    return [(dx * forwardY - dy * forwardX) / distance, -(z - eye[2]) / distance];
  };
};

// How the house and the other points fit into the area
const fit = (area, house, otherPoints) => {
  const project = projection(house);
  const points = [...house.corners, ...otherPoints].map(project);
  const [xs, ys] = [0, 1].map((axis) => points.map((point) => point[axis]));
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const areaWidth = area.right - area.left;
  const areaHeight = area.bottom - area.top;
  const scale = Math.min((FILLED.width * areaWidth) / width, (FILLED.height * areaHeight) / height);
  const x0 = area.left + (areaWidth - width * scale) / 2 - left * scale;
  const y0 = area.top + (areaHeight - height * scale) * 0.6 - top * scale;
  return { project, scale, x0, y0 };
};

// How large the house becomes, to compare two sets of other points
export const houseSize = (area, house, otherPoints) => fit(area, house, otherPoints).scale;

// area: { left, right, top, bottom } in pixels. house: from houses.js. otherPoints: must be in the picture too.
// Returns (point of the house) => point of the picture.
export const makeCamera = (area, house, otherPoints) => {
  const { project, scale, x0, y0 } = fit(area, house, otherPoints);
  return (point) => {
    const [x, y] = project(point);
    return [x * scale + x0, y * scale + y0];
  };
};

// The point on a line that stands straight above another point in the picture. lineAt(x): the line's point at x
export const straightAbove = (camera, point, lineAt) => {
  const [target] = camera(point);
  let left = point[0] - 2;
  let right = point[0] + 2;
  for (let step = 0; step < STEPS; step++) {
    const middle = (left + right) / 2;
    if (camera(lineAt(middle))[0] < target) {
      left = middle;
    } else {
      right = middle;
    }
  }
  return lineAt(left);
};
