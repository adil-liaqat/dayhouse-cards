// The battery on the front wall, in one of three looks.
import { drawBarBattery } from "./battery-bar.js";
import { drawLampsBattery } from "./battery-lamps.js";
import { drawLineBattery } from "./battery-line.js";

const LOOKS = { line: drawLineBattery, lamps: drawLampsBattery, bar: drawBarBattery };

export const drawBattery = (layer, view) => LOOKS[view.batteryLook](layer, view);
