// The house cut open: the battery and the inverter, the living room, a room with appliances, and a garage under it.
import { isActive, powerText } from "../../../shared/power.js";
import { applianceIcon } from "../appliance-icons.js";
import { stateColor } from "../drawing/part-colors.js";
import { batteryShape, inverterShape, onSlope, panelAreas, panelShapes, poleShape } from "./shapes.js";
import { columnOf, DIM, linesOf } from "./text.js";
import { vehicleAreas, vehicleCables, vehicleLabels, vehicleShapes } from "./vehicles.js";

const ROOM = { left: 66, right: 334, top: 96, floor: 214 };
const WALLS = [150, 250]; // between the rooms
const BATTERY = { x: 74, y: 156, width: 22, height: 50 };
const INVERTER = { x: 101, y: 122, width: 25, height: 32 };
const POLE = { x: 374, top: 122, ground: ROOM.floor };
const GARAGE = { left: 150, right: 334, top: ROOM.floor + 3, floor: 262 };
const LAMP = { x: 200, y: 119 };
const PANEL_GAP = 0.04;
const BEYOND = 2000;
const onRoof = onSlope([62, 88], [186, 28], 8);
// The shown appliances, one over the other
const APPLIANCE = { x: 257, first: 104, step: 54, icon: 22, room: 74 };

const SPOTS = {
  car: {
    x: 168,
    ground: GARAGE.floor - 3,
    label: { at: [195, GARAGE.top + 16], room: 76 },
    cable: [
      [114, 154],
      [114, 246],
      [170, 246],
    ],
  },
  motorbike: {
    x: 268,
    ground: GARAGE.floor - 3,
    label: { at: [286, GARAGE.top + 16], room: 88 },
    cable: [
      [114, 154],
      [114, 259],
      [270, 259],
    ],
  },
};
const hasGarage = ({ model }) => model.vehicles.length > 0;
const cableDepth = (view) => (hasGarage(view) ? GARAGE.floor + 12 : ROOM.floor + 14);

const roomShapes = ({ palette: { flat, roof } }) => `
  <path d="M52 98L200 26L348 98Z" fill="${flat.attic}"/>
  <rect x="${ROOM.left}" y="${ROOM.top}" width="${ROOM.right - ROOM.left}" height="${ROOM.floor - ROOM.top}" fill="${flat.room}"/>
  <path d="M${ROOM.left} ${ROOM.top}H${ROOM.right}V${ROOM.floor}H${ROOM.left}Z${WALLS.map((x) => `M${x} ${ROOM.top}V${ROOM.floor}`).join("")}" stroke="${flat.inWall}" stroke-width="5" fill="none" stroke-linejoin="round"/>
  <path d="M46 101L200 26L354 101" fill="none" stroke="${roof[0]}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M${ROOM.left} ${ROOM.floor - 2}H${ROOM.right}" stroke="${flat.floor}" stroke-width="5"/>`;

// The lamp is on while the home uses power
const livingRoom = ({ model, palette: { flat } }) => {
  const isOn = isActive(model.power.home);
  const { x, y } = LAMP;
  const light = isOn
    ? `<path class="lit" d="M${x} ${y - 1}L160 212H240Z" fill="${flat.sun}" fill-opacity="${flat.lampLight}"/>`
    : "";
  return `${light}
    <path d="M${x} ${ROOM.top}V${y - 11}" stroke="${flat.inWall}" stroke-width="2"/>
    <path d="M${x - 11} ${y}a11 11 0 0 1 22 0Z" fill="${isOn ? flat.sun : flat.off}"/>
    <path d="M170 200v-10a6 6 0 0 1 6-6h48a6 6 0 0 1 6 6v10ZM164 208v-12a5 5 0 0 1 9 0v6h54v-6a5 5 0 0 1 9 0v12Z" fill="${flat.sofa}"/>`;
};

const garage = ({ inWall, room }) =>
  `<rect x="${GARAGE.left}" y="${GARAGE.top}" width="${GARAGE.right - GARAGE.left}" height="${GARAGE.floor - GARAGE.top}" fill="${room}" stroke="${inWall}" stroke-width="5" stroke-linejoin="round"/>`;

const applianceTop = (index) => APPLIANCE.first + index * APPLIANCE.step;
const applianceShapes = ({ model, palette }) =>
  model.appliances.shown
    .map(({ name, isOn }, index) => {
      const icon = applianceIcon(name).replace(/^<svg[^>]*>|<\/svg>$/g, "");
      const size = APPLIANCE.icon / 26;
      return `<g transform="translate(${APPLIANCE.x} ${applianceTop(index)}) scale(${size.toFixed(3)})" fill="none" stroke="${isOn ? palette.home : palette.flat.off}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>`;
    })
    .join("");
const applianceLabels = ({ model }) =>
  model.appliances.shown.flatMap(({ entity, name, isOn, power }, index) => {
    const top = applianceTop(index);
    const { x, icon, room } = APPLIANCE;
    const value = isOn ? powerText(power) : "Off";
    return [
      {
        entity,
        at: [x + icon + 5, top + 15],
        room: room - icon - 5,
        lines: [{ text: value, size: 10.5, weight: 700, color: isOn ? undefined : DIM }],
      },
      { entity, at: [x, top + 33], room, isCut: true, lines: [{ text: name, size: 9.5, weight: 500 }] },
    ];
  });

const batteryLabels = (view) => {
  const column = columnOf(view, "battery");
  if (!column) {
    return [];
  }
  const { battery: power } = view.model.power;
  const level = {
    id: "level",
    at: [72, 114],
    room: 36,
    lines: [{ text: column.value, size: 14, weight: 700 }],
  };
  if (!isActive(power)) {
    return [level];
  }
  const word = {
    text: column.state.short,
    size: 10,
    weight: 600,
    color: stateColor(column.state, view.palette),
  };
  const value = { text: powerText(power), size: 13, weight: 700, isValue: true };
  return [level, { id: "battery", at: [4, 178], room: 56, lines: [value, word] }];
};

const PLACES = {
  solar: { at: [200, 58], anchor: "middle", room: 96, size: 15, small: 10 },
  home: { at: [200, 156], anchor: "middle", room: 88, size: 19, small: 10, name: false },
  grid: { at: [397, 52], anchor: "end", room: 66, size: 15, small: 10 },
};

export const INSIDE_HOUSE = {
  height: (view) => cableDepth(view) + 10,
  background: () => "",
  draw: (view) => {
    const { model, palette } = view;
    const { flat } = palette;
    const { parts } = model;
    return [
      `<path d="M${-BEYOND} ${ROOM.floor}H${BEYOND}v${BEYOND}H${-BEYOND}Z" fill="${flat.soil}"/>`,
      roomShapes(view),
      livingRoom(view),
      hasGarage(view) ? garage(flat) : "",
      applianceShapes(view),
      parts.solar ? panelShapes(view, onRoof, PANEL_GAP, { frame: palette.panelFrame }) : "",
      parts.battery ? batteryShape(BATTERY, view, { stroke: flat.line, line: 1.6 }) : "",
      parts.grid ? poleShape(POLE, model.cut ? palette.alert : flat.wood, { width: 3.4, wires: BEYOND }) : "",
      vehicleShapes(view, SPOTS),
    ].join("");
  },
  drawOver: (view) => inverterShape(INVERTER, view),
  cables: (view) => {
    const depth = cableDepth(view);
    return [
      {
        id: "solar",
        points: [
          [112, 66],
          [112, 124],
        ],
      },
      {
        id: "battery",
        points: [
          [BATTERY.x + BATTERY.width, 178],
          [109, 178],
          [109, 152],
        ],
      },
      {
        id: "home",
        points: [
          [124, 136],
          [LAMP.x, 136],
          [LAMP.x, LAMP.y + 3],
        ],
      },
      {
        id: "grid",
        points: [
          [POLE.x, ROOM.floor - 8],
          [POLE.x, depth],
          [119, depth],
          [119, 152],
        ],
      },
      ...vehicleCables(view, SPOTS),
    ];
  },
  cross: (view) => [354, cableDepth(view)],
  labels: (view) => [
    ...batteryLabels(view),
    ...Object.entries(PLACES).flatMap(([id, { size, small, name, ...place }]) => {
      const column = columnOf(view, id);
      const halo = id === "home" ? view.palette.flat.room : undefined;
      return column ? [{ id, ...place, halo, lines: linesOf(column, view, { size, small, name }) }] : [];
    }),
    ...applianceLabels(view),
    ...vehicleLabels(view, SPOTS),
  ],
  areas: (view) => [
    {
      id: "home",
      box: { x: WALLS[0], y: ROOM.top, width: WALLS[1] - WALLS[0], height: ROOM.floor - ROOM.top },
    },
    { id: "level", box: BATTERY },
    { id: "grid", box: { x: POLE.x - 18, y: POLE.top, width: 36, height: ROOM.floor - POLE.top } },
    ...panelAreas(view, onRoof, PANEL_GAP),
    ...vehicleAreas(view, SPOTS),
  ],
};
