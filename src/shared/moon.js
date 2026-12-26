// The question on day 29 and its answer. Both are shared by the prayer and the calendar card.
import { english } from "../languages/index.js";
import { monthName } from "./hijri.js";
import { esc } from "./theme.js";
import { addDays, dayKey } from "./time.js";

export const MOON_KEY = "dayhouse_cards_moon";
const SHAWWAL = 10;
const DAYS_KEPT = 400;

// moon: from hijriCalendar().moon(). answered: 1 when the month starts tomorrow, 2 when it starts the day after.
export const moonWords = (moon, spelling, t = english) => {
  const isEid = moon.month === SHAWWAL;
  const name = isEid ? t("eid.short") : monthName(moon.month, spelling, t);
  const answer = (kind) => (moon.answered ? t(`moon.${kind}.${moon.answered}`, { name }) : "");
  return {
    title: t("moon.question", { before: monthName(moon.before, spelling, t), name }),
    text: answer(isEid ? "eid" : "month"),
    short: answer("short"),
  };
};

const answerButton = (value, label) =>
  `<button type="button" data-act="moon" data-v="${value}">${label}</button>`;

export const askView = (title, t = english) =>
  `<div class="ask" role="group" aria-label="${esc(title)}"><b>${esc(title)}</b>${answerButton("yes", t("yes"))}${answerButton("no", t("no"))}</div>`;

export const toldView = (said, canChange, t = english) =>
  `<span class="told"><span class="t" data-s="${esc(said.short)}">${esc(said.text)}</span>${canChange ? answerButton("", t("change")) : ""}</span>`;

// changes: { "1448-9": "2027-02-08" }; an empty value goes back to the calculated day.
export const saveMonths = (card, today, changes) =>
  card.save("moon", (saved) => {
    const oldest = dayKey(addDays(today, -DAYS_KEPT));
    const kept = Object.entries({ ...saved, ...changes }).filter(([, day]) => day && day >= oldest);
    return Object.fromEntries(kept);
  });

// answer: "yes" (29 days), "no" (30 days), or empty to ask again
export const answerMoon = async (card, calendar, today, answer, t = english) => {
  const moon = calendar.moon(today);
  if (!moon) {
    return;
  }
  try {
    await saveMonths(card, today, { [moon.key]: answer ? moon[answer] : "" });
  } catch (error) {
    card.notify(t("not_saved.moon", { error: error?.message || t("no_connection") }));
  }
};
