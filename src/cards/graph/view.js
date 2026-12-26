// The parts of the graph card around the drawing, as HTML.
import { icon } from "../../shared/icons.js";
import { esc } from "../../shared/theme.js";
import { dayKey } from "../../shared/time.js";
import { px } from "./svg.js";
import { lengthText } from "./texts.js";

const HALF_DAY_MARKS = [0, 6, 12, 18, 24];
const edgeButton = (edge, label) =>
  `<button type="button" class="edge" data-edge="${edge}" role="slider" aria-label="${label}" aria-valuemin="0" aria-valuemax="1440"><i></i><i></i></button>`;

// The frame stays the same; its parts are filled in by the card
export const frameView = () => `
  <div class="head"></div>
  <div class="chips"></div>
  <div class="body">
    <div class="chart" tabindex="0" role="group" aria-label="Graph. Arrow keys read the values.">
      <svg class="plot" aria-hidden="true"></svg>
      <svg class="cursor" aria-hidden="true"></svg>
      <div class="tip" role="status"></div>
    </div>
    <div class="zoom">
      <div class="slider">
        <svg class="overview" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true"></svg>
        <i class="dim"></i><i class="dim"></i><i class="window"></i>
        ${edgeButton("from", "Start")}${edgeButton("to", "End")}
      </div>
      <div class="marks" aria-hidden="true"></div>
    </div>
    <div class="ranges" role="group" aria-label="Part of the day"></div>
  </div>
  <div class="legend"></div>`;

export const emptyView = () => `
  <div class="none">
    <b>No energy sensors yet</b>
    <span>Choose the sensors of your solar panels, battery, grid or home in this card's settings.</span>
  </div>`;

const arrow = (direction, label, isOff) =>
  `<button type="button" class="arrow ${direction}" data-act="move" data-v="${direction === "back" ? -1 : 1}" aria-label="${label}" ${isOff ? "disabled" : ""}>${icon("chevron")}</button>`;

/** head: { title, detail, isZoomed, day (a date can be chosen when given), today, level, canMove, isLast, hasBars } */
export const headView = (head) => {
  const picker = head.day
    ? `<input type="date" data-act="date" aria-label="Choose a day" value="${dayKey(head.day)}" max="${dayKey(head.today)}">`
    : "";
  const levels = [
    ["day", "Day"],
    ["year", "Months"],
  ];
  const levelButtons = levels.map(([id, name]) => {
    const isOn = (id === "day") === (head.level === "day");
    return `<button type="button" data-act="level" data-v="${id}" aria-pressed="${isOn}">${name}</button>`;
  });
  return `
    <div class="title"><b>${esc(head.title)}</b><small class="${head.isZoomed ? "zoomed" : ""}">${esc(head.detail)}</small>${picker}</div>
    <div class="nav">
      ${head.canMove ? arrow("back", "Earlier", false) + arrow("on", "Later", head.isLast) : ""}
      ${head.hasBars ? `<div class="pick" role="group" aria-label="Show">${levelButtons.join("")}</div>` : ""}
    </div>`;
};

// A small piece of the line, as it looks on the graph
export const sampleView = ({ color, fill, dash }) => {
  const kind = { "6 4": "dashed", "1.5 3": "dotted" }[dash] || "";
  return `<i class="sample ${fill ? "area" : kind}" style="--line:${color}"></i>`;
};

// chips: [{ id, name, value, isOn, color, … }]
export const chipsView = (chips, { hasMore }) => {
  const buttons = chips.map(
    (chip) =>
      `<button type="button" class="chip" data-act="line" data-v="${esc(chip.id)}" aria-pressed="${chip.isOn}">
        ${sampleView(chip)}<span>${esc(chip.name)}</span>${chip.value ? `<small>${chip.value}</small>` : ""}</button>`,
  );
  const more = hasMore
    ? '<button type="button" class="chip more" data-act="more" aria-haspopup="dialog">+ More</button>'
    : "";
  return buttons.join("") + more;
};

export const rangesView = (buttons, chosen) =>
  buttons
    .map(
      ({ id, label, title, isAhead }) =>
        `<button type="button" data-act="range" data-v="${id}" aria-pressed="${id === chosen}" title="${title}" aria-label="${title}" ${isAhead ? "disabled" : ""}>${label}</button>`,
    )
    .join("");

export const marksView = (hourText) =>
  HALF_DAY_MARKS.map((hour) => `<span>${hourText(hour * 60)}</span>`).join("");

// legend: { peak, cuts, gaps: true or false, silence: minutes without data }
export const legendView = ({ peak, cuts, gaps, silence }) => {
  const entry = (kind, name) => `<span><i class="shade ${kind}"></i>${name}</span>`;
  return [
    peak ? entry("peak", "Peak hours") : "",
    cuts ? entry("cut", "Power cuts") : "",
    gaps ? entry("gap", silence ? `No data ${lengthText(silence)}` : "No data") : "",
  ].join("");
};

/** at: { x, frame, dots: [{ x, y, color }] } */
export const cursorView = ({ x, frame, dots }) =>
  `<line x1="${px(x)}" x2="${px(x)}" y1="0" y2="${px(frame.bottom)}"/>${dots
    .map((dot) => `<circle cx="${px(dot.x)}" cy="${px(dot.y)}" r="4" style="--line:${dot.color}"/>`)
    .join("")}`;

// rows: [{ color, text }]
export const tipView = (title, rows) =>
  `<b>${esc(title)}</b>${rows.map(({ color, text }) => `<span><i style="--line:${color}"></i>${esc(text)}</span>`).join("")}`;
