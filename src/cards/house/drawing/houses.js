// The two views of the house. Each is a house of its own, given by its points; house.js, flow.js and the others draw it.
//
// eye, direction: where the viewer stands and looks. corners: the outermost points
// columns: the order of the numbers over the house
// shadow, walls, shade, roof: flat shapes. panels: their edges, and at(along, up): a point on the roof
// windows: those that give the power of the home, on the front wall. otherWindows: with at(along, z, out)
// roofArea: what can be tapped for solar. targets: where the lines of the numbers end; ridge: the label on the roof;
// besideNumbers: instead of solar, when there are numbers on the panels
// batteries: for each size its sides on the front wall, and those of its bar of light
// inverterX, solarRoute(camera), gridLines: the cables
// parking: where the motorbike stands beside the car in front, from the car, and the outermost points with vehicles
import { FRONT_HOUSE } from "./front-house.js";
import { SIDE_HOUSE } from "./side-house.js";

export const HOUSES = { side: SIDE_HOUSE, front: FRONT_HOUSE };
