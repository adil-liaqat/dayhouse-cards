// The colours of the picture. Each has a value for light and for dark themes: [light, dark].
import { CABINET, GRAPHITE } from "./cabinet-palette.js";
import { POLES } from "./pole-palette.js";
import { CAR_PAINT, VEHICLE_COLORS, VEHICLE_GRADIENTS } from "./vehicle-palette.js";

const ROOF = {
  charcoal: [
    ["#5b636c", "#4a5159"],
    ["#2f3233", "#272a2b"],
  ],
  terracotta: [
    ["#c4694a", "#a9553a"],
    ["#6b3a2b", "#573024"],
  ],
  slate: [
    ["#5f7894", "#4d647e"],
    ["#2c3a4b", "#243040"],
  ],
};
// The gable (seen from the side) and the front, each from top to bottom
const WALLS = {
  blue: [
    { gable: ["#e6eef5", "#d4e0ea"], front: ["#c9d7e3", "#b9cad9"] },
    { gable: ["#3a3d40", "#2b2d30"], front: ["#1b1d1f", "#151618"] },
  ],
  white: [
    { gable: ["#fbfbfa", "#ececea"], front: ["#e6e6e3", "#d8d8d4"] },
    { gable: ["#55575a", "#434548"], front: ["#2f3133", "#26282a"] },
  ],
  sand: [
    { gable: ["#f4e7d0", "#e8d8bc"], front: ["#e2d0b1", "#d3bf9c"] },
    { gable: ["#57493a", "#43382c"], front: ["#33291f", "#281f17"] },
  ],
};

const COLORS = {
  // power
  solar: ["#ffb52e", "#ffb52e"],
  battery: ["#1fae5b", "#2fd87f"],
  home: ["#2f9fe0", "#5fc3ff"],
  selling: ["#7c4ddb", "#a98bff"],
  buying: ["#ff7d55", "#ff7d55"],
  alert: ["#e0262d", "#ff4141"],
  low: ["#e8930c", "#f2a93b"],
  good: ["#46d07c", "#46d07c"],
  soon: ["#ffb300", "#ffb300"],
  noPower: ["#9da6af", "#6a7075"],
  cable: ["#9da6af", "#4b4f53"],
  // the same as text, easy to read on the card
  solarText: ["#8f5b00", "#ffc659"],
  batteryText: ["#13793c", "#5fe09a"],
  sellingText: ["#6a3bd0", "#bda6ff"],
  gridText: ["#b0431a", "#ff9d7c"],
  peakText: ["#c3161d", "#ff7b7b"],
  soonText: ["#8a5a00", "#ffc766"],
  lowText: ["#a86400", "#ffc766"],
  // the ground
  skyDay: ["", "#222a36"],
  skyNight: ["", "#14181f"],
  shadow: ["rgb(60,72,84)", "#000"],
  path: ["#dde1e5", "#2b2f34"],
  pathJoints: ["#b9c0c7", "#42474d"],
  windowLight: ["#ffc24d", "#ffd27a"],
  pole: ["#75808b", "#59616b"],
  // the house
  roofEdge: ["#7b848d", "#45494c"],
  gutter: ["#363c43", "#1a1c1d"],
  garage: ["#c6d4e0", "#303336"],
  garageLines: ["#a2b5c6", "#1f2123"],
  windowFrame: ["#f7f9fa", "#0e0f10"],
  panelFrame: ["#d6dce3", "#6d7075"],
  panelLines: ["#8d9bb8", "#14151b"],
  panelText: ["#fff", "#fff"],
  panelEdge: ["#232d55", "#232d55"], // around the text
  panelEdgeIdle: ["#343a45", "#23262d"],
  // the plain inverter, the battery with the bar and the charger
  boxTop: ["#fff", "#8a8f94"],
  boxSide: ["#f4f6f8", "#82878c"],
  lightBar: ["#cfd6dc", "#2a2d30"],
  mark: ["#5b6570", "#f1f3f5"],
  // the day bar
  dayBar: ["#e2e6ea", "#353a41"],
};
// From top to bottom
const GRADIENTS = {
  windowDark: [
    ["#c2d2df", "#a9bccc"],
    ["#5d6872", "#3f474f"],
  ],
  windowLit: [
    ["#fffaf0", "#e2d9c4"],
    ["#fffaf0", "#e2d9c4"],
  ],
  panels: [
    ["#4a62a0", "#33467a"],
    ["#3a4168", "#23273f"],
  ],
  panelsIdle: [
    ["#5d6675", "#4e5664"],
    ["#26282f", "#1c1d22"],
  ],
  boxFront: [
    ["#fff", "#eceff2"],
    ["#6d7277", "#565a5f"],
  ],
  batteryFront: [
    ["#fff", "#eef1f4"],
    ["#3b3f44", "#2c2f33"],
  ],
};

export const makePalette = ({ isLight, roof, walls, carColor }) => {
  const index = isLight ? 0 : 1;
  const choose = (table) =>
    Object.fromEntries(Object.entries(table).map(([name, pair]) => [name, pair[index]]));
  return {
    ...choose(COLORS),
    ...choose(GRADIENTS),
    ...choose(VEHICLE_COLORS),
    ...choose(VEHICLE_GRADIENTS),
    cabinet: choose(CABINET),
    graphite: choose(GRAPHITE),
    poles: choose(POLES),
    roof: ROOF[roof][index],
    walls: WALLS[walls][index],
    carPaint: CAR_PAINT[carColor][index],
    shadowOpacity: isLight ? 0.2 : 0.38,
  };
};
