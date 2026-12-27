// No house, only what counts: a circle for each part, and a ring around the home for where its power comes from.
import { isActive, powerText } from "../../../shared/power.js";
import { gridColor, levelColor } from "../drawing/part-colors.js";
import { columnOf, INK, linesOf } from "./text.js";
import { vehicleCables, vehicleLabels } from "./vehicles.js";

const HOME = { x: 200, y: 148, radius: 54 };
const SMALL = 27;
const NODES = {
  solar: { x: 200, y: 33 },
  battery: { x: 59, y: 148 },
  grid: { x: 341, y: 148 },
  car: { x: 346, y: 36 },
  motorbike: { x: 54, y: 36 },
};
const ICONS = {
  solar:
    '<circle cx="13" cy="13" r="5"/><path d="M13 1v3M13 22v3M1 13h3M22 13h3M4.500 4.500l2 2M19.500 19.500l2 2M4.500 21.500l2-2M19.500 6.500l2-2"/>',
  grid: '<path d="M7 25L11 2h4l4 23M5 8h16M7 14h12M9 14l9 10M17 14L8 24"/>',
  car: '<path d="M2 17v-4l3-1 3-6h10l3 6 3 1v4zM6 12h14"/><circle cx="7.500" cy="18.500" r="2"/><circle cx="18.500" cy="18.500" r="2"/>',
  motorbike:
    '<circle cx="6" cy="18" r="4"/><circle cx="20" cy="18" r="4"/><path d="M6 18l5-6h6l3 6M17 12l-1-4h4M9 12h4"/>',
};
const SPOTS = {
  car: {
    label: { at: [NODES.car.x, 80], room: 100 },
    cable: [
      [243, 111],
      [322, 52],
    ],
  },
  motorbike: {
    label: { at: [NODES.motorbike.x, 80], room: 100 },
    cable: [
      [157, 111],
      [78, 52],
    ],
  },
};

// A part of a circle, clockwise from the top. from, share: parts of the whole
const arc = ({ x, y, radius }, { from = 0, share, color, width }) => {
  const whole = 2 * Math.PI * radius;
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${(whole * share).toFixed(1)} ${whole.toFixed(1)}" stroke-dashoffset="${(-whole * from).toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>`;
};

// Where the power of the home comes from now, as [{ share, color }]
const sharesOf = ({ model, palette }) => {
  const positive = (value) => Math.max(0, value || 0);
  const home = positive(model.power.home);
  if (!isActive(home)) {
    return [];
  }
  const solar = Math.min(positive(model.power.solar), home);
  const battery = Math.min(positive(model.power.battery), home - solar);
  const rest = home - solar - battery;
  return [
    { share: solar / home, color: palette.solar },
    { share: battery / home, color: palette.battery },
    { share: rest / home, color: model.cut ? palette.battery : gridColor(model, palette) },
  ].filter(({ share }) => share > 0.01);
};

const GAP = 0.008; // between two parts of the ring
const homeShape = (view) => {
  const { flat } = view.palette;
  const { x, y, radius } = HOME;
  const shares = sharesOf(view);
  let from = 0;
  const parts = shares.map(({ share, color }) => {
    const part = arc(HOME, { from, share: shares.length > 1 ? share - GAP : 1, color, width: 7 });
    from += share;
    return part.replace("<circle", '<circle class="share"');
  });
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${flat.disc}" stroke="${flat.ring}" stroke-width="7"/>${parts.join("")}<path d="M186 128L200 116L214 128M189 126V139H211V126" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
};

const nodeShape = (id, color, { palette: { flat } }) => {
  const { x, y } = NODES[id];
  return `<circle cx="${x}" cy="${y}" r="${SMALL}" fill="${flat.disc}" stroke="${color}" stroke-width="2.6"/><g transform="translate(${x - 13} ${y - 13})" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[id]}</g>`;
};
const batteryNode = ({ model, palette }) => {
  const { flat } = palette;
  const circle = { ...NODES.battery, radius: SMALL };
  const track = `<circle cx="${circle.x}" cy="${circle.y}" r="${SMALL}" fill="${flat.disc}" stroke="${flat.ring}" stroke-width="5"/>`;
  const share = (model.level || 0) / 100;
  const charge = arc(circle, { share, color: levelColor(model.alert, palette), width: 5 });
  return track + charge.replace("<circle", '<circle class="charge"');
};

const PLACES = {
  home: { at: [200, 163], anchor: "middle", room: 88, size: 20, small: 10, name: false },
  grid: { at: [NODES.grid.x, 194], anchor: "middle", room: 112, size: 16 },
};
const batteryLabels = (view) => {
  const column = columnOf(view, "battery");
  if (!column) {
    return [];
  }
  const { battery: power } = view.model.power;
  const { x, y } = NODES.battery;
  const level = { text: column.value, size: 14, weight: 700 };
  const short = { ...column, state: { ...column.state, text: column.state.short || column.state.text } };
  const value = isActive(power) ? powerText(power) : "0 W";
  return [
    { id: "level", at: [x, y + 5], anchor: "middle", room: 40, lines: [level] },
    {
      id: "battery",
      at: [x, 194],
      anchor: "middle",
      room: 112,
      lines: linesOf(short, view, { size: 16, value }),
    },
  ];
};
const solarLabels = (view) => {
  const column = columnOf(view, "solar");
  if (!column) {
    return [];
  }
  const { vehicles, solarSources } = view.model;
  const isThere = (id) => vehicles.some((vehicle) => vehicle.id === id);
  const sum = solarSources.map(({ power }) => powerText(power)).join(" + ");
  const hasSun = isActive(view.model.power.solar);
  const showsSum = hasSun && view.solarSplit && solarSources.length > 1 && !isThere("motorbike");
  return [
    {
      id: "solar",
      at: [236, 24],
      room: isThere("car") ? 76 : 150,
      lines: linesOf(column, view, { size: 17 }),
    },
    ...(showsSum
      ? [
          {
            id: "solar",
            at: [164, 37],
            anchor: "end",
            room: 150,
            lines: [{ text: sum, size: 10, weight: 500 }],
          },
        ]
      : []),
  ];
};

const areaOf = (id, { x, y, radius = SMALL }) => ({
  id,
  box: { x: x - radius, y: y - radius, width: 2 * radius, height: 2 * radius },
});

export const RING_HOUSE = {
  height: () => 226,
  background: () => "",
  draw: (view) => {
    const { model, palette } = view;
    const { parts, power, cut, vehicles } = model;
    const { off } = palette.flat;
    return [
      homeShape(view),
      parts.solar ? nodeShape("solar", isActive(power.solar) ? palette.solar : off, view) : "",
      parts.battery ? batteryNode(view) : "",
      parts.grid
        ? nodeShape("grid", cut || !isActive(power.grid) ? off : gridColor(model, palette), view)
        : "",
      ...vehicles.map(({ id, isAway }) => nodeShape(id, isAway ? off : palette.vehicle, view)),
    ].join("");
  },
  cables: (view) => [
    {
      id: "solar",
      points: [
        [200, 62],
        [200, 90],
      ],
    },
    {
      id: "battery",
      points: [
        [90, 148],
        [142, 148],
      ],
    },
    {
      id: "grid",
      points: [
        [312, 148],
        [258, 148],
      ],
    },
    ...vehicleCables(view, SPOTS),
  ],
  cross: [285, 148],
  labels: (view) => [
    ...batteryLabels(view),
    ...solarLabels(view),
    ...Object.entries(PLACES).flatMap(([id, { size, small, name, ...place }]) => {
      const column = columnOf(view, id);
      return column ? [{ id, ...place, lines: linesOf(column, view, { size, small, name }) }] : [];
    }),
    ...vehicleLabels(view, SPOTS),
  ],
  areas: ({ model: { vehicles } }) => [
    areaOf("home", HOME),
    areaOf("solar", NODES.solar),
    areaOf("level", NODES.battery),
    areaOf("grid", NODES.grid),
    ...vehicles.map(({ id }) => areaOf(id, NODES[id])),
  ],
};
