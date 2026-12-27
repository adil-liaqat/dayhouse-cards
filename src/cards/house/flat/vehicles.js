// The electric car and the motorbike from the side, small and flat.
import { INK } from "./text.js";

const CAR = { width: 54, height: 19 };
const MOTORBIKE = { width: 34, height: 19 };
const TYRE = "#1b1f23";
const RIM = "#aab4be";

const wheel = (x, radius) =>
  `<circle cx="${x}" cy="${-radius}" r="${radius}" fill="${TYRE}"/><circle cx="${x}" cy="${-radius}" r="${radius * 0.45}" fill="${RIM}"/>`;

const carShape = ({ carPaint, flat }) => `
  <path d="M1 -6Q1 -11 8 -12L16 -18Q18 -19 22 -19H33Q37 -19 40 -17L47 -12Q54 -11 53 -5Q53 -4 51 -4H3Q1 -4 1 -6Z" fill="${carPaint.side}" stroke="${carPaint.shade}" stroke-width=".8"/>
  <path d="M12 -12L18 -16.600Q19 -17 22 -17H26V-12ZM28 -17H33Q36 -17 38 -15.500L43 -12H28Z" fill="${flat.glass}"/>
  ${wheel(12.5, 4.6)}${wheel(42, 4.6)}`;
const motorbikeShape = ({ palette }) => `
  <path d="M6.500 -5L14 -11H23L27.500 -5M14 -11L18 -5H23L25 -15M22 -16H28" fill="none" stroke="${palette.bikeMetal}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M8 -12H18L16 -10H10Z" fill="${palette.bikeSeat}"/>
  ${wheel(6.5, 5)}${wheel(28, 5)}`;

const KINDS = {
  car: { size: CAR, shape: (palette) => carShape(palette) },
  motorbike: { size: MOTORBIKE, shape: (palette) => motorbikeShape({ palette }) },
};

export const vehicleSize = (id) => KINDS[id].size;

// spots: { car: { x: the left side, ground }, motorbike }. An empty place has a dashed edge.
export const vehicleShapes = ({ model, palette }, spots) =>
  model.vehicles
    .map(({ id, isAway }) => {
      const { x, ground } = spots[id];
      const { size, shape } = KINDS[id];
      if (isAway) {
        return `<rect class="away" x="${x}" y="${ground - size.height}" width="${size.width}" height="${size.height}" rx="4" fill="${palette.vehicle}" fill-opacity=".06" stroke="${palette.vehicle}" stroke-opacity=".6" stroke-dasharray="4 4"/>`;
      }
      return `<g transform="translate(${x} ${ground})">${shape(palette)}</g>`;
    })
    .join("");

export const vehicleAreas = ({ model }, spots) =>
  model.vehicles.map(({ id }) => {
    const { width, height } = KINDS[id].size;
    return { id, box: { x: spots[id].x, y: spots[id].ground - height, width, height } };
  });

// spots[id].label: where the text of the vehicle is, as in placeLabel()
export const vehicleLabels = ({ model, isNarrow, palette }, spots) =>
  model.vehicles.map(({ id, text, short, isCharging }) => ({
    id,
    anchor: "middle",
    ...spots[id].label,
    lines: [
      {
        text: isNarrow ? short : text,
        size: 10.5,
        weight: 700,
        color: isCharging ? palette.vehicle : INK,
      },
    ],
  }));

// The cables to the vehicles that charge
export const vehicleCables = ({ model, palette }, spots) =>
  model.vehicles.map(({ id, power }) => ({ id, points: spots[id].cable, color: palette.vehicle, power }));
