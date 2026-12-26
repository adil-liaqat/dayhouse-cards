// What stands at the end of the grid line.
import { drawSimplePole } from "./pole-simple.js";
import { drawTower } from "./pole-tower.js";
import { drawTransformerPole, drawWoodenPole } from "./pole-wooden.js";
import { drawStreetCabinet } from "./street-cabinet.js";

const LOOKS = {
  wires: drawWoodenPole,
  transformer: drawTransformerPole,
  tower: drawTower,
  cabinet: drawStreetCabinet,
};

export const drawGridPole = (layer, view) => {
  const { look } = view.gridLine;
  if (look === "none") {
    return;
  }
  if (look === "simple") {
    drawSimplePole(layer, view);
    return;
  }
  layer.add(`<g class="pole"${view.model.cut ? ' opacity=".55"' : ""}>`); // pale during a power cut
  LOOKS[look](layer, view);
  layer.add("</g>");
};
