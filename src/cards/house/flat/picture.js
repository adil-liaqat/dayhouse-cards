// A coloured house from the front, under a sky with the sun or the moon. The numbers are at the top.
import { powerText } from "../../../shared/power.js";
import { batteryShape, inverterShape, panelAreas, panelGroups, panelShapes, poleShape } from "./shapes.js";
import { vehicleAreas, vehicleCables, vehicleLabels, vehicleShapes } from "./vehicles.js";

const SKY = 16; // units over the roof, for the sun
const GROUND = 150 + SKY;
const y = (value) => value + SKY;
const WALLS = { x: 122, y: y(66), width: 166, height: 84 };
const BATTERY = { x: 66, y: y(92), width: 30, height: 57 };
const INVERTER = { x: 160, y: y(88), width: 24, height: 29 };
const POLE = { x: 368, top: y(38), ground: GROUND };
const UNDERGROUND = GROUND + 13;
const WINDOWS = [224, 256];
const WINDOW = { y: y(88), width: 24, height: 26 };
const DAY = { from: 360, to: 1110 }; // minutes; the sun goes over the picture in this time
const SUN = { left: 24, right: 364, low: y(26), rise: 24, radius: 11 };
const BEYOND = 2000; // the ground goes on to the sides, however wide the card is
const PANEL_GAP = 0.015;
const TEXT_ON_SOIL = GROUND + 30;

// The field of panels gets narrower towards the ridge
const onRoof = (along, up) => {
  const [left, right] = [120 + 18 * up, 290 - 18 * up];
  return [left + (right - left) * along, y(64 - 37 * up)];
};

const SPOTS = {
  car: {
    x: 298,
    ground: GROUND + 1,
    label: { at: [325, TEXT_ON_SOIL], room: 116 },
    cable: [
      [288, y(134)],
      [302, y(141)],
    ],
  },
  motorbike: {
    x: 18,
    ground: GROUND + 1,
    label: { at: [42, TEXT_ON_SOIL], room: 78 },
    cable: [
      [122, y(146)],
      [104, y(153)],
      [56, y(153)],
      [48, y(145)],
    ],
  },
};

const sunOrMoon = ({ model, palette: { flat } }) => {
  if (model.isNight) {
    return `<path class="moon" d="M60 ${y(12)}a13 13 0 1 0 12 18a10 10 0 0 1-12-18Z" fill="${flat.moon}"/>`;
  }
  const part = Math.max(0.03, Math.min(0.97, (model.minute - DAY.from) / (DAY.to - DAY.from)));
  const x = SUN.left + (SUN.right - SUN.left) * part;
  const height = SUN.low - SUN.rise * Math.sin(Math.PI * part);
  const circle = (radius, opacity) =>
    `<circle class="sun" cx="${x.toFixed(1)}" cy="${height.toFixed(1)}" r="${radius}" fill="${flat.sun}" fill-opacity="${opacity}"/>`;
  return circle(SUN.radius * 1.6, 0.22) + circle(SUN.radius, 1);
};

const ground = ({ grass, soil }) =>
  `<path d="M${-BEYOND} ${GROUND}H${BEYOND}v6H${-BEYOND}Z" fill="${grass}"/><path d="M${-BEYOND} ${GROUND + 6}H${BEYOND}v${BEYOND}H${-BEYOND}Z" fill="${soil}"/>`;
const tree = ({ leaves, wood }) =>
  `<path d="M36 ${GROUND - 20}V${GROUND}" stroke="${wood}" stroke-width="4"/><circle cx="36" cy="${GROUND - 25}" r="15" fill="${leaves}"/>`;

const houseShape = ({ model, palette }) => {
  const { flat, walls, roof, windowFrame } = palette;
  const { x, width, height } = WALLS;
  const glass = model.isLit ? flat.glassLit : flat.glass;
  const windows = WINDOWS.map((left) => {
    const [middle, centre] = [left + WINDOW.width / 2, WINDOW.y + WINDOW.height / 2];
    return `<rect x="${left}" y="${WINDOW.y}" width="${WINDOW.width}" height="${WINDOW.height}" rx="2" fill="${glass}" stroke="${windowFrame}" stroke-width="2.4"/><path d="M${middle} ${WINDOW.y}v${WINDOW.height}M${left} ${centre}h${WINDOW.width}" stroke="${windowFrame}" stroke-width="1.6"/>`;
  });
  return [
    `<rect x="${x}" y="${WALLS.y}" width="${width}" height="${height}" fill="${walls.gable[0]}"/>`,
    `<rect x="${x}" y="${WALLS.y}" width="${width}" height="8" fill="#000" fill-opacity=".1"/>`,
    `<path d="M106 ${y(70)}L132 ${y(20)}H278L304 ${y(70)}Z" fill="${roof[0]}"/>`,
    `<rect x="196" y="${y(101)}" width="21" height="49" rx="2" fill="${flat.door}"/>`,
    `<circle cx="212" cy="${y(126)}" r="1.6" fill="${flat.glassLit}"/>`,
    ...windows,
  ].join("");
};

const panelNumbers = (view) => {
  if (!view.solarNumbers || view.model.solarSources.length < 2) {
    return [];
  }
  const groups = panelGroups(view, onRoof, PANEL_GAP);
  const room = 150 / groups.length;
  return groups
    .filter(({ power }) => power >= 0.02)
    .map(({ id, from, to, power }) => ({
      id,
      at: onRoof((from + to) / 2, 0.42),
      anchor: "middle",
      room,
      halo: view.palette.panelEdge,
      lines: [
        { text: powerText(power), size: 12, weight: 700, isValue: true, color: view.palette.panelText },
      ],
    }));
};

export const PICTURE_HOUSE = {
  hasNumbersOnTop: true,
  height: ({ model }) => (model.vehicles.length ? TEXT_ON_SOIL + 4 : UNDERGROUND + 6),
  background: ({ size, model, palette: { flat } }, layer) =>
    `<rect width="${size.width}" height="${size.height}" fill="${layer.gradient(model.isNight ? flat.nightSky : flat.sky)}"/>`,
  draw: (view) => {
    const { model, palette } = view;
    const { flat } = palette;
    const { parts } = model;
    const hasMotorbike = model.vehicles.some(({ id }) => id === "motorbike");
    return [
      sunOrMoon(view),
      ground(flat),
      hasMotorbike ? "" : tree(flat),
      houseShape(view),
      parts.solar
        ? panelShapes(view, onRoof, PANEL_GAP, { frame: palette.panelFrame, rows: [0.24, 0.49, 0.75] })
        : "",
      parts.battery ? batteryShape(BATTERY, view, { stroke: flat.line }) : "",
      parts.grid ? poleShape(POLE, flat.wood, { width: 4, wires: BEYOND }) : "",
      vehicleShapes(view, SPOTS),
    ].join("");
  },
  drawOver: (view) => inverterShape(INVERTER, view),
  cables: (view) => [
    {
      id: "solar",
      points: [
        [172, y(66)],
        [172, y(90)],
      ],
    },
    {
      id: "battery",
      points: [
        [BATTERY.x + BATTERY.width, y(104)],
        [162, y(104)],
      ],
    },
    {
      id: "home",
      points: [
        [182, y(95)],
        [WINDOWS[0] - 2, y(95)],
      ],
    },
    {
      id: "grid",
      points: [
        [POLE.x, GROUND - 12],
        [POLE.x, UNDERGROUND],
        [172, UNDERGROUND],
        [172, y(115)],
      ],
    },
    ...vehicleCables(view, SPOTS),
  ],
  cross: [250, UNDERGROUND],
  labels: (view) => [...panelNumbers(view), ...vehicleLabels(view, SPOTS)],
  areas: (view) => [
    { id: "home", box: WALLS },
    { id: "level", box: BATTERY },
    { id: "grid", box: { x: POLE.x - 18, y: POLE.top, width: 36, height: GROUND - POLE.top } },
    ...panelAreas(view, onRoof, PANEL_GAP),
    ...vehicleAreas(view, SPOTS),
  ],
};
