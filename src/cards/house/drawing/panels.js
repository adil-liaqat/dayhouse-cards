// The solar panels on the roof: one field, or a group for each sensor.
import { IDLE } from "../../../shared/power.js";

const SIDE_BY_SIDE = 3; // more groups than this lie in two rows
const MOST_GROUPS = 12; // more would be too small to tell apart
const BETWEEN = 0.2; // metres between two groups
const FRAME = 0.06;
const MODULES_UP = 4; // on the whole height of the roof
const MODULES_ACROSS = { 1: 7, 2: 4, 3: 3 }; // in each group, by the number of groups beside each other
const FEWEST_ACROSS = 2;

const range = (count) => Array.from({ length: count }, (_, index) => index);
const between = (from, to, part) => from + (to - from) * part;

// One of `count` equal parts from `from` to `to`, with space between them
const partOf = ({ from, to }, count, index) => {
  const length = (to - from - (count - 1) * BETWEEN) / count;
  const start = from + index * (length + BETWEEN);
  return { from: start, to: start + length };
};

// The sources in the rows in which they lie on the roof, the upper row first
const inRows = (sources) => {
  if (sources.length <= SIDE_BY_SIDE) {
    return [sources];
  }
  const half = Math.ceil(sources.length / 2);
  return [sources.slice(0, half), sources.slice(half)];
};

export const isSplit = ({ solarSplit, model: { solarSources } }) =>
  solarSplit && solarSources.length > 1 && solarSources.length <= MOST_GROUPS;

const wholeField = ({ house: { panels }, model }) => ({
  ...panels,
  id: "solar",
  power: model.power.solar,
  isMaking: model.isMaking,
  modules: { across: MODULES_ACROSS[1], up: MODULES_UP },
});

/**
 * The groups of panels, as { id, power, isMaking, from, to, low, high, modules: { across, up } }.
 * The first source is at the upper left, where one begins to read.
 */
export const panelGroups = (view) => {
  if (!isSplit(view)) {
    return [wholeField(view)];
  }
  const { panels } = view.house;
  const rows = inRows(view.model.solarSources);
  return rows.flatMap((row, rowIndex) => {
    const upright = partOf({ from: panels.low, to: panels.high }, rows.length, rows.length - 1 - rowIndex);
    return row.map((source, index) => ({
      ...source,
      ...partOf(panels, row.length, panels.isFromRight ? row.length - 1 - index : index),
      low: upright.from,
      high: upright.to,
      isMaking: source.power >= IDLE,
      modules: { across: MODULES_ACROSS[row.length] ?? FEWEST_ACROSS, up: MODULES_UP / rows.length },
    }));
  });
};

// The corners of a group with some space around it, as points of the house
const cornersOf = ({ from, to, low, high }, { at }, margin = 0) => [
  at(from - margin, low - margin),
  at(to + margin, low - margin),
  at(to + margin, high + margin),
  at(from - margin, high + margin),
];

// The corners of each group in the picture. With margin: a part of the space between the groups belongs to them too.
export const groupOutline = (group, { house, camera }, margin) =>
  cornersOf(group, house.panels, margin).map(camera);
export const TAP_MARGIN = BETWEEN / 2;

const drawGroup = (layer, group, { house: { panels }, palette, scale }) => {
  const { from, to, low, high, modules, isMaking } = group;
  const { at } = panels;
  const upright = range(modules.across - 1).map((index) => {
    const along = between(from, to, (index + 1) / modules.across);
    return [at(along, low), at(along, high)];
  });
  const level = range(modules.up - 1).map((index) => {
    const up = between(low, high, (index + 1) / modules.up);
    return [at(from, up), at(to, up)];
  });
  layer.polygon(cornersOf(group, panels, FRAME), palette.panelFrame);
  layer.polygon(cornersOf(group, panels), layer.gradient(isMaking ? palette.panels : palette.panelsIdle));
  layer.lines([...upright, ...level], palette.panelLines, 0.9 * scale);
};

export const drawPanels = (layer, view) =>
  panelGroups(view).forEach((group) => drawGroup(layer, group, view));
