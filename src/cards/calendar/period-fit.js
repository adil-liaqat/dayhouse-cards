// Makes the week and the day fit after each drawing: what has no room is counted or left out.
import { hide, isCut } from "../../shared/measure.js";

const LINE = 18; // height of an event in the week
const ROW = { withHijri: 47, twoLines: 34, lowest: 17 }; // heights of a day in the week
const NAME_ROOM = 15; // between two names of hours or prayers
const LOWEST_GRID = 60;
const BLOCK = { twoLines: 30, usual: 15, lowest: 10 }; // heights of an event; lower ones have a smaller text, or none

const fitRow = (row) => {
  const lines = [...row.querySelectorAll(".plan-line")];
  const room = Math.max(1, Math.floor(row.clientHeight / LINE));
  lines.slice(room).forEach(hide);
  if (lines.length > room) {
    row.querySelector(".plan-more").textContent = `+${lines.length - room}`;
  }
};
const fitWeekList = (card, list) => {
  const height = () => list.firstElementChild.clientHeight;
  if (height() < ROW.lowest) {
    hide(card.querySelector(".ch"));
  }
  list.classList.toggle("no-hijri", height() < ROW.withHijri);
  list.classList.toggle("flat", height() < ROW.twoLines);
  list.querySelectorAll(".plan-row").forEach(fitRow);
};

const fitDayList = (card, list) => {
  const items = list.querySelector(".day-items");
  const more = list.querySelector(".day-more");
  const isFull = () => items.scrollHeight > items.clientHeight + 1;
  if (isFull()) {
    hide(list.querySelector(".next-day"));
  }
  const all = [...items.children];
  let hidden = 0;
  while (isFull() && hidden < all.length - 1) {
    hidden++;
    hide(all[all.length - hidden]);
    more.textContent = `+${hidden} more`;
  }
  for (const part of [card.querySelector(".ch"), list.querySelector(".fast-tiles")].filter(Boolean)) {
    if (isFull()) {
      hide(part);
    }
  }
};

// Leaves out names that would touch the one before
const thinOut = (names) => {
  let last = -Infinity;
  for (const name of names) {
    const { top } = name.getBoundingClientRect();
    if (top - last < NAME_ROOM) {
      hide(name);
    } else {
      last = top;
    }
  }
};
const fitHours = (card, hours) => {
  const grid = hours.querySelector(".hour-grid");
  const parts = [
    hours.querySelector(".fast-tiles"),
    card.querySelector(".ch"),
    hours.querySelector(".all-day"),
  ];
  for (const part of parts.filter(Boolean)) {
    if (grid.clientHeight < LOWEST_GRID) {
      hide(part);
    }
  }
  thinOut(hours.querySelectorAll(".hour-names span"));
  thinOut(hours.querySelectorAll(".prayer-line > span"));
  hours.querySelectorAll(".block").forEach((block) => {
    const height = block.clientHeight;
    block.classList.toggle("low", height < BLOCK.twoLines);
    block.classList.toggle("lowest", height < BLOCK.usual);
    const [name, time] = block.children;
    if (time && (isCut(name) || isCut(block))) {
      hide(time);
    }
    if (height < BLOCK.lowest) {
      hide(name);
    }
  });
  hours.querySelectorAll(".heads .date-cell > span").forEach((weekday) => {
    if (weekday.offsetWidth > weekday.parentElement.clientWidth) {
      weekday.textContent = weekday.textContent.slice(0, 1);
    }
  });
};

const FITS = { "week-list": fitWeekList, "day-list": fitDayList, hours: fitHours };
export const fitPeriod = (card) => {
  const content = card.querySelector(".period").firstElementChild;
  FITS[content.classList[0]](card, content);
};
