// What the tests use inside a page, as globals: the stand-in for Home Assistant and a few short helpers.
import { installClock, setNow } from "../../demo/clock.js";
import { installForm } from "../../demo/form.js";
import { calls, dashboard, faults, makeHass, stored } from "../../demo/home-assistant.js";

const THEMES = {
  light: ["#fafafa", "#fff", "#212121", "#727272", "rgba(0,0,0,.12)"],
  dark: ["#111", "#1c1c1c", "#e1e1e1", "#9b9b9b", "rgba(225,225,225,.12)"],
};
const THEME_VARIABLES = [
  "--primary-background-color",
  "--card-background-color",
  "--primary-text-color",
  "--secondary-text-color",
  "--divider-color",
];

const setTheme = (isLight) => {
  const colors = isLight ? THEMES.light : THEMES.dark;
  THEME_VARIABLES.forEach((name, index) => document.documentElement.style.setProperty(name, colors[index]));
  document.body.style.background = colors[0];
};

// day: "2026-12-23", minute: minutes after midnight
const setMoment = (day, minute = 0) => {
  const [year, month, date] = day.split("-").map(Number);
  setNow(new Date(year, month - 1, date, 0, minute, 5));
};

const addCard = (tag, config, { width = 380, height, hass = {} } = {}) => {
  const box = document.createElement("div");
  box.style.cssText = `width:${width}px;margin:10px;${height ? `height:${height}px` : ""}`;
  const card = document.createElement(tag);
  card.setConfig({ type: `custom:${tag}`, ...config });
  box.append(card);
  document.body.append(box);
  card.hass = makeHass(hass);
  return card;
};

const find = (card, selector) => card.shadowRoot.querySelector(selector);
// Browsers differ in writing "Sun 8 Nov" or "Sun, 8 Nov"; the tests read both as the first
const withoutDateComma = (text) => text.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun), (?=\d)/g, "$1 ");
const textOf = (card, selector) => {
  const element = find(card, selector);
  return element ? withoutDateComma(element.innerText.replace(/\s+/g, " ").trim()) : null;
};

// How fast an element moves. A new rate counts only once its animation is ready, which takes a moment.
const rateOf = async (element) => {
  const [animation] = element.getAnimations();
  await animation.ready;
  return animation.playbackRate;
};

// Where the letters of an SVG text really are. The box of the browser has the height of the font, which differs.
const pen = document.createElement("canvas").getContext("2d");
const inkOf = (text) => {
  const { left, right } = text.getBoundingClientRect();
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(text);
  pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
  const { actualBoundingBoxAscent, actualBoundingBoxDescent } = pen.measureText(text.textContent);
  const line = text.ownerSVGElement.getBoundingClientRect().top + Number(text.getAttribute("y"));
  return { left, right, top: line - actualBoundingBoxAscent, bottom: line + actualBoundingBoxDescent };
};

installClock();
installForm();
Object.assign(window, {
  setNow,
  makeHass,
  faults,
  calls,
  dashboard,
  stored,
  theme: setTheme,
  moment: setMoment,
  add: (config, options) => addCard("dayhouse-prayer-card", config, options),
  cal: (config, options) => addCard("dayhouse-calendar-card", config, options),
  house: (config, options) => addCard("dayhouse-house-card", config, options),
  graph: (config, options) => addCard("dayhouse-graph-card", config, options),
  q: find,
  txt: textOf,
  rateOf,
  inkOf,
  wait: (milliseconds = 30) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
});
setTheme(false);
setMoment("2026-12-23", 792);
