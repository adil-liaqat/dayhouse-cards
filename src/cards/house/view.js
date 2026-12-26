// The parts of the energy house around the picture, as HTML.
import { esc } from "../../shared/theme.js";
import { applianceIcon } from "./appliance-icons.js";
import { powerText } from "../../shared/power.js";

export const LAYERS = ["house", "flow", "labels"];

// The frame stays the same while the numbers change; its parts are filled in by the card
export const frameView = () => `
  <div class="scene">
    ${LAYERS.map((layer) => `<svg class="layer" data-layer="${layer}" aria-hidden="true"></svg>`).join("")}
    <div class="areas"></div>
    <div class="notice"></div>
  </div>
  <div class="appliances"></div>
  <div class="totals"></div>`;

export const emptyView = () => `
  <div class="none">
    <b>No energy sensors yet</b>
    <span>Choose the sensors of your solar panels, battery, grid or home in this card's settings.</span>
  </div>`;

const px = (value) => `${Math.round(value)}px`;

const polygon = (corners) => `polygon(${corners.map((corner) => corner.map(px).join(" ")).join(",")})`;

// areas: from tapAreas(). labels: { id: what a screen reader says }
export const areasView = (areas, labels) =>
  areas
    .map(({ id, left, top, width, height, shape }) => {
      const place = `left:${px(left)};top:${px(top)};width:${px(width)};height:${px(height)}${shape ? `;clip-path:${polygon(shape)}` : ""}`;
      return `<button type="button" data-act="value" data-v="${id}" style="${place}" aria-label="${esc(labels[id])}"></button>`;
    })
    .join("");

export const noticeView = ({ alert, alertText }) =>
  alertText
    ? `<button type="button" class="tile alert ${alert}" data-act="value" data-v="level"><i></i>${alertText}</button>`
    : "";

const applianceText = ({ power, isOn }) => {
  if (power === null) {
    return "–";
  }
  return isOn ? powerText(power) : "Off";
};

const applianceTile = (appliance) => `
  <button type="button" class="tile ${appliance.isOn ? "on" : ""}" data-more="${esc(appliance.entity)}">
    ${applianceIcon(appliance.name)}<i></i>
    <span><b>${esc(appliance.name)}</b><small>${applianceText(appliance)}</small></span>
  </button>`;

export const appliancesView = (model) => {
  const { shown, more } = model.appliances;
  const moreButton = more
    ? `<button type="button" class="tile more" data-act="appliances" aria-label="${more} more running">+${more}</button>`
    : "";
  return noticeView(model) + shown.map(applianceTile).join("") + moreButton;
};

export const totalsView = ({ totals }, numberText) =>
  totals
    .map(({ entity, name, value, unit }) => {
      const text = value === null ? "–" : `${numberText(value)} ${unit}`.trim();
      return `<button type="button" data-more="${esc(entity)}"><span>${esc(name)}</span><b>${esc(text)}</b></button>`;
    })
    .join("");
