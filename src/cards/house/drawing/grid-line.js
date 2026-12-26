// The two ways the grid comes to the house: a cable under a paved path, or an overhead wire.
import { CABLE_Y } from "./dimensions.js";

const INVERTER_BOTTOM = 0.7;
const PATH_HALF = 0.46; // half the width of the paved path
const HOOK = { y: -0.06, z: 1.5 }; // where the wire meets the wall, beside the last window
const ALONG_WALL = 0.2; // height of the cable under the windows

const pathLine = ({ inverterX, pathPole: pole, middle }) => {
  const onPath = (x) => [x, pole.y, 0];
  return {
    pole,
    paving: { half: PATH_HALF, start: inverterX, end: pole.x + 0.5 },
    // from the pole to the inverter
    route: [
      [pole.x, pole.y, 0.55],
      onPath(pole.x),
      onPath(inverterX),
      [inverterX, CABLE_Y, 0],
      [inverterX, CABLE_Y, INVERTER_BOTTOM],
    ],
    // the outermost points, which must stay inside the picture
    corners: [
      [pole.x + 0.5, pole.y, pole.height - 0.3],
      [inverterX - PATH_HALF, pole.y - PATH_HALF, 0],
    ],
    cross: onPath(middle + 0.1), // where the cable is cut
    arrows: {
      buying: [
        { from: [inverterX, CABLE_Y, 0.1], to: [inverterX, CABLE_Y, 0.5] },
        { from: onPath(middle + 0.3), to: onPath(middle - 0.3) },
      ],
      selling: [
        { from: onPath(pole.x - 0.9), to: onPath(pole.x - 0.25) },
        { from: onPath(middle - 0.6), to: onPath(middle) },
      ],
    },
  };
};

const wireLine = ({ inverterX, wirePole: pole, hookX, sag, middle }) => {
  const hook = [hookX, HOOK.y, HOOK.z];
  const top = [pole.x, pole.y, pole.height - 0.25];
  // A place on the wire: 0 at the house, 1 at the pole
  const onWire = (part) => {
    const [x, y, z] = hook.map((value, axis) => value + (top[axis] - value) * part);
    return [x, y, z - sag * part * (1 - part)];
  };
  const onWall = (x) => [x, CABLE_Y, ALONG_WALL];
  return {
    pole,
    hook,
    route: [
      ...[1, 0.8, 0.6, 0.4, 0.2].map(onWire),
      hook,
      onWall(hookX),
      onWall(inverterX),
      [inverterX, CABLE_Y, INVERTER_BOTTOM],
    ],
    corners: [[pole.x + 0.5, pole.y, pole.height - 0.3]],
    cross: onWire(0.6),
    arrows: {
      buying: [
        { from: [inverterX, CABLE_Y, 0.25], to: [inverterX, CABLE_Y, 0.52] },
        { from: onWall(middle + 0.3), to: onWall(middle - 0.3) },
      ],
      selling: [
        { from: onWire(0.65), to: onWire(0.85) },
        { from: onWall(middle - 0.6), to: onWall(middle) },
      ],
    },
  };
};

/**
 * Both kinds for a house. hookX: where the wire meets the wall. sag: how much the wire hangs down.
 * middle: of the cable between the inverter and the pole, for the arrows and the cross
 */
export const gridLinesOf = (places) => ({ path: pathLine(places), wire: wireLine(places) });
