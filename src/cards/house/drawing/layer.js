// Builds the SVG of one layer of the picture from points of the house.
const round = (value) => Number(value.toFixed(1));
const pair = (point) => point.map(round).join(" ");

export class Layer {
  /** camera: from makeCamera(). id: starts the names of gradients, which must be unique on the page. */
  constructor(camera, id) {
    this.camera = camera;
    this.id = id;
    this.definitions = [];
    this.shapes = [];
  }
  toString() {
    return `<defs>${this.definitions.join("")}</defs>${this.shapes.join("")}`;
  }

  add(svg) {
    this.shapes.push(svg);
  }
  _define(make) {
    const name = `${this.id}${this.definitions.length}`;
    this.definitions.push(make(name));
    return `url(#${name})`;
  }
  // A fill from one colour at the top to another at the bottom
  gradient([top, bottom], [topOpacity, bottomOpacity] = [1, 1]) {
    return this._define(
      (name) =>
        `<linearGradient id="${name}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}" stop-opacity="${topOpacity}"/><stop offset="1" stop-color="${bottom}" stop-opacity="${bottomOpacity}"/></linearGradient>`,
    );
  }
  blur(radius) {
    return this._define(
      (name) =>
        `<filter id="${name}" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="${radius}"/></filter>`,
    );
  }

  // Whatever draw() adds shows only inside the shape between these points
  clipped(points, draw) {
    const shape = this._define(
      (name) => `<clipPath id="${name}"><polygon points="${this._corners(points)}"/></clipPath>`,
    );
    this.add(`<g clip-path="${shape}">`);
    draw();
    this.add("</g>");
  }

  _corners(points) {
    return points.map((point) => this.camera(point).map(round).join(",")).join(" ");
  }
  // A flat shape between points of the house
  polygon(points, fill, options = "") {
    this.add(`<polygon points="${this._corners(points)}" fill="${fill}" ${options}/>`);
  }
  // An upright rectangle that faces the viewer
  front({ from, to, bottom, top, y }, fill, options) {
    const corners = [
      [from, y, bottom],
      [to, y, bottom],
      [to, y, top],
      [from, y, top],
    ];
    this.polygon(corners, fill, options);
  }
  // Straight lines, each between two or more points of the house
  lines(lines, stroke, width, options = "") {
    const path = lines
      .map((points) => `M${points.map((point) => pair(this.camera(point))).join("L")}`)
      .join("");
    this.add(`<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${round(width)}" ${options}/>`);
  }
}

// A line through points of the picture with rounded corners
export const roundedPath = (points, radius) => {
  const towards = (corner, end) => {
    const distance = Math.hypot(end[0] - corner[0], end[1] - corner[1]) || 1;
    const part = Math.min(radius / distance, 0.45);
    return pair([corner[0] + (end[0] - corner[0]) * part, corner[1] + (end[1] - corner[1]) * part]);
  };
  const corners = points
    .slice(1, -1)
    .map((corner, i) => `L${towards(corner, points[i])}Q${pair(corner)} ${towards(corner, points[i + 2])}`);
  return `M${pair(points[0])}${corners.join("")}L${pair(points.at(-1))}`;
};
export { round };
