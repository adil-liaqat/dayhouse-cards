// Makes the text fit after each drawing. The card keeps its size; only the text gets shorter or smaller.
import { hide, inkOf, isCut, useShortText } from "../../shared/measure.js";

const NAME_SIZES = ["s1", "s2", "s3", "s4"]; // classes in prayer.css, from large to small
const NAME_MARGIN = 4;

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

const fitBoxNames = (names) => {
  const isWider = (name, margin) => name.offsetWidth > name.parentElement.clientWidth - margin;
  names.filter((name) => isWider(name, NAME_MARGIN)).forEach(useShortText);
  if (names.some((name) => isWider(name, 0))) {
    names.forEach((name) => {
      name.textContent = name.textContent[0]; // very narrow: the first letters
    });
  }
};

// In a box that is too low, parts go one by one. The prayer and its end stay.
const fitHeight = (card, content) => {
  const $ = (selector) => card.querySelector(selector);
  const isLow = () => [card, content].some((element) => element.scrollHeight > element.clientHeight + 1);
  const steps = [
    () => card.classList.add("lo"),
    () => hide($("h3")),
    () => hide($(".hj small")),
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

export const fit = (card) => {
  const $ = (selector) => card.querySelector(selector);
  const content = $(".z");
  if (!content) {
    return; // the message about missing times
  }
  const box = $(".say");
  fitName($(".nm"), box);
  fitLine($(".ln"));
  if (isLineCut($(".ln")) || runsOut($(".nm"), box)) {
    hide($(".hj")); // the last resort: the date makes room
  }
  if ($(".un")) {
    fitUnderBar($(".un"));
  }
  fitBoxNames([...card.querySelectorAll(".bx [data-s]")]);
  const date = $(".hj");
  if (date && card.matches(".nastaliq")) {
    centerMonth(date);
  }
  fitHeight(card, content);
};
