// Makes the calendar fit after each drawing. The card keeps its size; less important parts give way.
import { fitPeriod } from "./period-fit.js";
import { hide, isCut, useShortText } from "../../shared/measure.js";

const LINE_HEIGHT = 20;
const LOWEST_WEEK = { withHijri: 28, dateOnly: 18 };
const BAR = 6; // what the bar of a day needs below its number
const ROOMY_WEEK = 42; // a lower week with bars has less room around them

const fitTitle = (card) => {
  const title = card.querySelector(".tt b");
  const hijri = card.querySelector(".tt small");
  if (hijri && isCut(hijri)) {
    useShortText(hijri);
  }
  if (isCut(title)) {
    title.parentElement.classList.add("plain"); // without its arrow
  }
  if (isCut(title)) {
    hide(card.querySelector(".ic"));
  }
  if (isCut(title)) {
    title.classList.add("s");
  }
};

const fitTexts = (card) => {
  card.querySelectorAll(".told .t, .cf>[data-s]").forEach((text) => {
    if (isCut(text)) {
      useShortText(text);
    }
  });
  card.querySelectorAll(".f1").forEach((month) => {
    if (month.offsetWidth > month.closest(".dc").clientWidth) {
      month.textContent = month.textContent.slice(0, 3);
    }
  });
};

// Mon, Tue, Wed only when every name has room, else M, T, W
const fitWeekdays = (card) => {
  const names = [...card.querySelectorAll(".dw[data-s]")];
  if (names.some(isCut)) {
    names.forEach(useShortText);
  }
};

// The colour guide keeps to one line
const fitGuide = (guide) => {
  while (guide.children.length > 1 && isCut(guide)) {
    guide.lastElementChild.remove();
  }
};

// In a low box: first the guide goes, then the lines one by one, then the Hijri numbers
const fitHeight = (card) => {
  const month = card.querySelector(".mg");
  const lines = card.querySelector(".fs");
  const day = month.querySelector(".dc:not(.om)");
  const hasBars = Boolean(day.querySelector(".event-bar"));
  const isLow = () => {
    const showsHijri = month.matches(".hj:not(.no)");
    const lowest = showsHijri ? LOWEST_WEEK.withHijri : LOWEST_WEEK.dateOnly;
    const needed = hasBars ? lowest + BAR : lowest;
    return card.scrollHeight > card.clientHeight + 1 || day.clientHeight < needed;
  };
  if (isLow()) {
    hide(card.querySelector(".lg"));
  }
  while (lines?.lastElementChild && isLow()) {
    lines.lastElementChild.remove();
    lines.style.height = `${lines.children.length * LINE_HEIGHT}px`;
    if (!lines.children.length) {
      hide(lines);
    }
  }
  if (isLow()) {
    month.classList.add("no");
  }
  if (isLow()) {
    hide(card.querySelector(".ch"));
  }
  month.classList.toggle("low", month.matches(".numbers") && day.clientHeight < ROOMY_WEEK);
};

export const fit = (card) => {
  fitTitle(card);
  if (card.querySelector(".period")) {
    fitPeriod(card);
    return;
  }
  fitTexts(card);
  fitWeekdays(card);
  const guide = card.querySelector(".lg");
  if (guide) {
    fitGuide(guide);
  }
  fitHeight(card);
};
