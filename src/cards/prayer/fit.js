// Makes the text fit after each drawing. The card keeps its size; only the text gets shorter or smaller.
import { hide, inkOf, isCut, useShortText } from "../../shared/measure.js";

const NAME_SIZES = ["s1", "s2", "s3", "s4"]; // classes in prayer.css, from large to small
const NAME_MARGIN = 4;
const LOOK_NAME = /\blook-(\w+)/;
const LISTS = ["ring", "table"]; // looks that always have the prayers under each other
const NARROW = 300; // pixels
const NARROW_RING = 335;
const TABLE_COLUMNS = 3.2; // the first one is a little wider
const TABLE_SPACE = 28; // pixels between and beside the columns
const DIAL_ROOM = [0.68, 0.8, 0.66]; // of the ring, for the title, the time and the note

const runsOut = (element, box) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  const [text, room] = [range.getBoundingClientRect(), box.getBoundingClientRect()];
  return text.right > room.right + 0.5 || text.left < room.left - 0.5; // it depends on the direction of the text
};

const fitName = (name, box) => {
  for (const size of NAME_SIZES) {
    if (!runsOut(name, box)) {
      return;
    }
    name.className = `nm ${size}`;
  }
  const until = name.querySelector("small");
  if (until && runsOut(name, box)) {
    useShortText(until);
  }
};

// Less than a pixel too long is enough for the dots at the end
const isTextCut = (text) => {
  const range = document.createRange();
  range.selectNodeContents(text);
  return isCut(text) || range.getBoundingClientRect().width > text.getBoundingClientRect().width + 0.1;
};
// In Nastaliq some months are flat and others tall or low, so each stands in the middle of its room
const centerMonth = (date) => {
  const [day, month, year] = date.children;
  const [above, own, below] = [day, month, year].map(inkOf);
  const middle = (above.bottom + below.top) / 2;
  month.style.top = `${(middle - (own.top + own.bottom) / 2).toFixed(1)}px`;
};

const isLineCut = (line) => isCut(line) || [...line.querySelectorAll(".t")].some(isTextCut);

const fitLine = (line) => {
  const steps = [
    () => useShortText(line.querySelector(".t")),
    () => useShortText(line.querySelector(".tag")),
    () => line.classList.add("s"),
  ];
  for (const step of steps) {
    if (!isLineCut(line)) {
      return;
    }
    step();
  }
};

const fitUnderBar = (under) => {
  const [left, right] = under.children;
  const steps = [() => useShortText(left), () => useShortText(right), () => hide(left)];
  for (const step of steps) {
    if (!isCut(under)) {
      return;
    }
    step();
  }
};

const fitBoxNames = (card) => {
  const names = [...card.querySelectorAll(".bx > span[data-s]")];
  const isWider = (name, margin) => name.offsetWidth > name.parentElement.clientWidth - margin;
  names.filter((name) => isWider(name, NAME_MARGIN)).forEach(useShortText);
  if (names.some((name) => isWider(name, 0))) {
    names.forEach((name) => {
      name.textContent = name.textContent[0]; // very narrow: the first letters
    });
  }
};

// Which cards have the prayers under each other, by the look and the width
const chooseLayout = (card) => {
  const look = LOOK_NAME.exec(card.className)[1];
  const isNarrow = card.clientWidth <= (look === "ring" ? NARROW_RING : NARROW);
  const isList = LISTS.includes(look) || (isNarrow && look !== "bar");
  card.classList.toggle("narrow", isNarrow);
  card.classList.toggle("list", isList);
};

// The times of the table lose AM and PM together
const fitTimes = (card) => {
  const times = [...card.querySelectorAll(".bx :is(b, .iq span)[data-s]")];
  const isWide = (time) => {
    const cell = time.closest("b, .iq");
    return cell.offsetWidth > (cell.parentElement.clientWidth - TABLE_SPACE) / TABLE_COLUMNS;
  };
  if (times.some(isWide)) {
    times.forEach(useShortText);
  }
};

const shrinkInto = (text, room) => {
  if (text.offsetWidth > room) {
    const size = parseFloat(getComputedStyle(text).fontSize);
    text.style.fontSize = `${((size * room) / text.offsetWidth).toFixed(1)}px`;
  }
};

const fitRing = (dial, note) => {
  [...dial.lastElementChild.children].forEach((line, index) => {
    shrinkInto(line, dial.clientWidth * DIAL_ROOM[index]);
  });
  if (note) {
    const text = note.firstElementChild;
    if (text.offsetWidth > note.clientWidth) {
      useShortText(text);
    }
    shrinkInto(text, note.clientWidth * 0.98); // a hair less, as sizes are rounded
  }
};

// A box too low for the ring or the list: the headline with the row of boxes
const makePlain = (card) => {
  if (card.matches(".list, .look-ring")) {
    card.classList.remove("list");
    card.classList.add("plain");
    fitTimes(card);
    fitBoxNames(card);
    fitHead(card);
  }
};

// In a box that is too low, parts go one by one. The prayer and its end stay.
const fitHeight = (card, content) => {
  const $ = (selector) => card.querySelector(selector);
  const isLow = () => [card, content].some((element) => element.scrollHeight > element.clientHeight + 1);
  const steps = [
    () => card.classList.add("lo"),
    () => hide($("h3")),
    () => hide($(".hj:not(.chip) small")),
    () => hide($(".sun")),
    () => hide($(".list .un")),
    () => makePlain(card),
    () => card.querySelectorAll(".bx .iq").forEach(hide),
    () => hide($(".bl")),
    () => hide($(".hj")),
    () => hide($(".ps")),
    () => $(".top").classList.add("low"),
    () => hide($(".ln")),
  ];
  for (const step of steps) {
    if (!isLow()) {
      return;
    }
    step();
  }
};

const isShown = (element) => Boolean(element?.getClientRects().length);

const fitHead = (card) => {
  const $ = (selector) => card.querySelector(selector);
  const box = $(".say");
  const hasName = isShown($(".nm")); // the ring has the name inside
  if (hasName) {
    fitName($(".nm"), box);
  }
  fitLine($(".ln"));
  if (isLineCut($(".ln")) || (hasName && runsOut($(".nm"), box))) {
    hide($(".hj")); // the last resort: the date makes room
  }
};

export const fit = (card) => {
  const $ = (selector) => card.querySelector(selector);
  const content = $(".z");
  if (!content) {
    return; // the message about missing times
  }
  chooseLayout(card);
  fitHead(card);
  if ($(".un:not(.note)")) {
    fitUnderBar($(".un"));
  }
  fitTimes(card);
  fitBoxNames(card);
  if ($(".dial")) {
    fitRing($(".dial"), $(".note"));
  }
  const date = $(".hj:not(.chip)");
  if (date && card.matches(".nastaliq")) {
    centerMonth(date);
  }
  fitHeight(card, content);
};
