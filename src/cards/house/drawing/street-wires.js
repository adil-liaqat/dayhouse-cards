// The wires that go on from a pole to the street, out of the picture.
import { round } from "./layer.js";

// starts: points of the house
export const drawStreetWires = (layer, starts, { palette, scale, size }, options = "") => {
  const right = size.width + 4;
  const wires = starts.map((start) => {
    const [startX, startY] = layer.camera(start);
    const middle = (startX + right) / 2;
    const points = [startX, startY, middle, startY + 9 * scale, right, startY + 4 * scale].map(round);
    return `M${points.slice(0, 2).join(" ")}Q${points.slice(2).join(" ")}`;
  });
  layer.add(
    `<path class="street" d="${wires.join("")}" fill="none" stroke="${palette.pole}" stroke-width="${round(scale)}"${options}/>`,
  );
};
