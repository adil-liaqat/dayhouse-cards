// Where the car and the motorbike stand: on the driveway before the garage, or in front of the house.
// Each place gives its charger on the wall, the cable to it, and a spot for each vehicle:
// { x, y, label: the middle of its label, lead: its charging cable, isLeadInFront }
import { houseSize } from "./camera.js";
import { CAR } from "./car.js";
import { CABLE_Y } from "./dimensions.js";
import { MOTORBIKE } from "./motorbike.js";

const FRONT_Y = { usual: -2.05, behindPath: -3.3 }; // the paved path of the grid needs its own room

const CHARGER_Z = 0.42;
const frontLead = (chargerX, y, end) => {
  const [endX, endY, endZ] = end;
  return [
    [chargerX, -0.1, CHARGER_Z - 0.15],
    [chargerX, -0.4, 0.02],
    [chargerX + 0.05, y + 1.75, 0.02],
    [endX, endY + 0.35, endZ + 0.05],
    end,
  ];
};
const front = ({ inverterX, parking }, hasBoth, hasPath) => {
  const chargerX = inverterX + 0.93;
  const bend = inverterX + 0.5; // where the cable goes down to the charger
  const x = inverterX + 0.75;
  const y = hasPath ? FRONT_Y.behindPath : FRONT_Y.usual;
  const { bikeBesideCar } = parking;
  const bike = hasBoth ? { x: x + bikeBesideCar.x, y: y + bikeBesideCar.y } : { x, y: y + 0.25 };
  const bikeLabelX = bike.x + (hasBoth ? 0.55 : MOTORBIKE.length / 2 + 0.45);
  return {
    corners: parking.frontCorners(y, hasBoth),
    charger: { x: chargerX, z: CHARGER_Z },
    feed: [
      [inverterX + 0.15, CABLE_Y, 0.74],
      [bend, CABLE_Y, 0.74],
      [bend, CABLE_Y, CHARGER_Z],
      [chargerX - 0.12, CABLE_Y, CHARGER_Z],
    ],
    arrow: { from: [bend, CABLE_Y, CHARGER_Z], to: [bend + 0.17, CABLE_Y, CHARGER_Z] },
    spots: {
      car: {
        x,
        y,
        label: [x + CAR.length / 2 + 0.45, y - 0.72, 0],
        lead: frontLead(chargerX, y, [x + 0.28, y + 0.75, 0.64]),
      },
      motorbike: {
        ...bike,
        label: [bikeLabelX, y - 0.72, 0],
        lead: frontLead(chargerX, y, [bike.x + 0.62, bike.y + 0.05, 0.56]),
      },
    },
  };
};

const GABLE_CHARGER = { y: 0.4, z: 0.72 };
const gableLead = (...points) => [[-0.1, GABLE_CHARGER.y, GABLE_CHARGER.z - 0.17], ...points];
const driveway = ({ inverterX, parking }, hasBoth) => {
  const x = -3.35;
  const label = [-2.2, 0.3, 0];
  const lying = [-0.6, 0.75, 0.03]; // where the cable lies on the ground
  const { y, z } = GABLE_CHARGER;
  const bikeBesideCar = {
    x: -1.75,
    y: -0.25,
    label: [-0.65, -0.67, 0],
    lead: gableLead([-0.35, 0.15, 0.03], [-1.13, -0.2, 0.5]),
  };
  const bikeAlone = {
    x,
    y: 1.7,
    label,
    lead: gableLead(lying, [x + 0.98, 1.75, 0.5]),
  };
  return {
    isOnDriveway: true,
    corners: parking.drivewayCorners(hasBoth),
    charger: GABLE_CHARGER,
    // down to the ground, along the wall and round the corner
    feed: [
      [inverterX - 0.09, CABLE_Y, 0.68],
      [inverterX - 0.09, CABLE_Y, 0.03],
      [CABLE_Y, CABLE_Y, 0.03],
      [CABLE_Y, y, 0.03],
      [CABLE_Y, y, z - 0.22],
    ],
    arrow: { from: [1.2, CABLE_Y, 0.03], to: [0.6, CABLE_Y, 0.03] },
    spots: {
      car: { x, y: 1.15, label, lead: gableLead(lying, [-0.9, 1.13, 0.66]), isLeadInFront: true },
      motorbike: hasBoth ? bikeBesideCar : bikeAlone,
    },
  };
};

const PLACES = { driveway, front };

/**
 * The place for the vehicles, or null without any. chosen: "driveway", "front", or "auto" for the one that leaves
 * the house larger. house: from houses.js. area and corners: of the picture without vehicles, see makeCamera()
 */
export const parkingFor = ({ house, vehicles, chosen, hasPath, area, corners }) => {
  if (!vehicles.length) {
    return null;
  }
  const make = (name) => PLACES[name](house, vehicles.length > 1, hasPath);
  if (chosen !== "auto") {
    return make(chosen);
  }
  const sizeWith = (parking) => houseSize(area, house, [...corners, ...parking.corners]);
  const [onDriveway, inFront] = [make("driveway"), make("front")];
  return sizeWith(onDriveway) >= sizeWith(inFront) ? onDriveway : inFront;
};
