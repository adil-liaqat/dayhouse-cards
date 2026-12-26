// The electric car and the motorbike at the house, with their charger, cables and labels.
import { isActive } from "../../../shared/power.js";
import { drawBox, drawGableBox, onGable } from "./box.js";
import { drawCable } from "./cables.js";
import { CAR, drawCar } from "./car.js";
import { chipBox, drawChip } from "./chip.js";
import { roundedPath } from "./layer.js";
import { drawMotorbike, MOTORBIKE } from "./motorbike.js";
import { drawDisc, onGround } from "./shapes.js";
import { strokeOf } from "./strokes.js";

const KINDS = {
  car: { size: CAR, draw: drawCar },
  motorbike: { size: MOTORBIKE, draw: drawMotorbike },
};
const CHARGER = { half: 0.13, height: 0.21, depth: 0.09 };
const LAMP = { bottom: 0.02, top: 0.1 }; // above the middle of the charger
const LABEL_GAP = 3;

// The cable from the inverter to the charger
export const drawChargerFeed = (layer, view) => {
  const { model, palette, parking } = view;
  const power = model.power.charger;
  const feed = { id: "charger", points: parking.feed, color: palette.vehicle, power };
  drawCable(layer, { ...feed, isMoving: isActive(power) }, view);
};

const drawFrontCharger = (layer, palette, { x, z }) => {
  const { half, height, depth } = CHARGER;
  drawBox(layer, palette, { from: x - half, to: x + half, bottom: z - height, top: z + height, depth });
  const lamp = { from: x - 0.05, to: x + 0.05, bottom: z + LAMP.bottom, top: z + LAMP.top };
  layer.front({ ...lamp, y: -depth - 0.01 }, palette.vehicle);
};
const drawGableCharger = (layer, palette, { y, z }) => {
  const { height, depth } = CHARGER;
  drawGableBox(layer, palette, { from: y - 0.17, to: y + 0.17, bottom: z - height, top: z + height, depth });
  const lamp = { from: y - 0.07, to: y + 0.07, bottom: z + LAMP.bottom, top: z + LAMP.top };
  layer.polygon(onGable(lamp, depth + 0.01), palette.vehicle);
};

// The cable from the charger to a vehicle, with its plug
const drawLead = (layer, view, { id, power, isCharging }, { lead }) => {
  const { palette, scale } = view;
  const path = roundedPath(lead.map(layer.camera), 6 * scale);
  layer.add(strokeOf(path, scale)(palette.chargingCable, 3.6));
  drawCable(layer, { id, points: lead, color: palette.vehicle, power, isMoving: isCharging }, view);
  drawDisc(layer, lead.at(-1), 0.045, palette.vehicle);
};

// The empty place of a vehicle that is not at home
const drawEmptyPlace = (layer, { palette }, { x, y }, { length, width }) => {
  const place = onGround({ from: x, to: x + length, near: y, far: y + width });
  const edge = `stroke="${palette.vehicle}" stroke-opacity=".5" stroke-dasharray="4 4"`;
  layer.polygon(place, palette.vehicle, `class="away" fill-opacity=".06" ${edge}`);
};

const drawVehicle = (layer, view, vehicle) => {
  const spot = view.parking.spots[vehicle.id];
  const { size, draw } = KINDS[vehicle.id];
  if (vehicle.isAway) {
    drawEmptyPlace(layer, view, spot, size);
    return;
  }
  const steps = [() => drawLead(layer, view, vehicle, spot), () => draw(layer, view, spot, vehicle.level)];
  const ordered = spot.isLeadInFront ? steps.reverse() : steps;
  ordered.forEach((step) => step());
};

export const drawVehicles = (layer, view) => {
  const { model, palette, parking } = view;
  const drawCharger = parking.isOnDriveway ? drawGableCharger : drawFrontCharger;
  drawCharger(layer, palette, parking.charger);
  model.vehicles.forEach((vehicle) => drawVehicle(layer, view, vehicle));
};

// ---- the label beside each vehicle ----
const labelText = ({ text, short }, { isNarrow }) => (isNarrow ? short : text);
const labelBox = (vehicle, view) => {
  const place = view.camera(view.parking.spots[vehicle.id].label);
  return { id: vehicle.id, ...chipBox(labelText(vehicle, view), place, view) };
};
const isOver = (a, b) =>
  a.left < b.left + b.width && b.left < a.left + a.width && Math.abs(a.top - b.top) < a.height;

// Where the labels are, as { id, left, top, width, height }. When they would meet, the second goes beside
// the first, or under it without room.
export const vehicleLabelBoxes = (view) => {
  const [first, second] = view.model.vehicles.map((vehicle) => labelBox(vehicle, view));
  if (second && isOver(first, second)) {
    const gap = LABEL_GAP * view.scale;
    const beside = first.left + first.width + gap;
    if (beside + second.width <= view.size.width - gap) {
      Object.assign(second, { left: beside, top: first.top });
    } else {
      second.top = first.top + first.height + gap;
    }
  }
  return [first, second].filter(Boolean);
};

const drawLabel = (vehicle, box, view) =>
  drawChip(
    box,
    {
      content: labelText(vehicle, view),
      color: view.palette.vehicle,
      opacity: vehicle.isCharging ? 1 : 0.45,
    },
    view,
  );
export const drawVehicleLabels = (view) => {
  const boxes = vehicleLabelBoxes(view);
  return view.model.vehicles.map((vehicle, index) => drawLabel(vehicle, boxes[index], view)).join("");
};

// The corners of a vehicle, and the place of its label
export const vehicleOutline = ({ id }, { parking }) => {
  const { x, y } = parking.spots[id];
  const { length, width, height } = KINDS[id].size;
  const ground = onGround({ from: x, to: x + length, near: y, far: y + width });
  return [...ground, ...ground.map(([cornerX, cornerY]) => [cornerX, cornerY, height])];
};
