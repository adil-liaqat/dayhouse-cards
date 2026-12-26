// The window behind the name of the month: the months of a year, or twelve years at once.
import { Dialog, doneButton } from "../../shared/dialog.js";
import { esc } from "../../shared/theme.js";

const YEARS = 12; // on one page
const FIRST_PAGE = 2004; // a year that starts a page
const MONTHS = Array.from({ length: 12 }, (_, month) => month);

const pageOf = (year) => FIRST_PAGE + Math.floor((year - FIRST_PAGE) / YEARS) * YEARS;

const choice = ({ action, value, label, name = label, isShown, isNow, isOff }) => {
  const className = [isShown && "shown", isNow && "now"].filter(Boolean).join(" ");
  const current = isShown ? 'aria-current="true"' : "";
  return `<button type="button" class="${className}" data-do="${action}" data-v="${value}" aria-label="${esc(name)}" ${current} ${isOff ? "disabled" : ""}>${esc(label)}</button>`;
};
const arrow = (step, sign, label, isOff) =>
  `<button type="button" class="arrow" data-do="turn" data-v="${step}" aria-label="${label}" ${isOff ? "disabled" : ""}>${sign}</button>`;

class MonthPicker extends Dialog {
  /**
   * months: { shown, current, earliest, latest }, each the first day of a month.
   * text(date, options): a date in the user's language. choose(month) opens a month on the card.
   */
  constructor(root, months, text, choose) {
    super(root, "Go to a month");
    this.months = months;
    this.text = text;
    this.choose = choose;
    this.year = months.shown.getFullYear();
    this.showsYears = false;
  }

  act({ do: action, v: value }) {
    const number = Number(value);
    if (action === "month" || action === "today") {
      this.close();
      this.choose(action === "today" ? this.months.current : new Date(this.year, number, 1));
      return;
    }
    if (action === "turn") {
      this._turnTo(this.year + number * (this.showsYears ? YEARS : 1));
    } else if (action === "years") {
      this.showsYears = !this.showsYears;
    } else if (action === "year") {
      this.year = number;
      this.showsYears = false;
    }
    this.paint();
  }

  // Never to a year in which no month can be opened
  _turnTo(year) {
    const { earliest, latest } = this.months;
    this.year = Math.max(earliest.getFullYear(), Math.min(latest.getFullYear(), year));
  }

  html() {
    const { title, before, after, choices } = this.showsYears ? this._years() : this._months();
    const { earliest, latest } = this.months;
    const label = this.showsYears ? "Show the months" : "Choose a year";
    return `<div class="dh"><span>Go to a month</span>${doneButton}</div>
      <div class="turn">
        ${arrow(-1, "‹", "Earlier", before < earliest)}
        <button type="button" class="year" data-do="years" aria-label="${title}. ${label}">${title}</button>
        ${arrow(1, "›", "Later", after > latest)}
      </div>
      <div class="choices">${choices.map(choice).join("")}</div>
      <button type="button" class="back" data-do="today">Back to today</button>`;
  }
  // before and after: the nearest months that are not on this page
  _months() {
    const { shown, current, earliest, latest } = this.months;
    const choices = MONTHS.map((index) => {
      const month = new Date(this.year, index, 1);
      return {
        action: "month",
        value: index,
        label: this.text(month, { month: "short" }),
        name: this.text(month, { month: "long", year: "numeric" }),
        isShown: Number(month) === Number(shown),
        isNow: Number(month) === Number(current),
        isOff: month < earliest || month > latest,
      };
    });
    return {
      title: String(this.year),
      before: new Date(this.year, -1, 1),
      after: new Date(this.year + 1, 0, 1),
      choices,
    };
  }
  _years() {
    const { shown, current, earliest, latest } = this.months;
    const first = pageOf(this.year);
    const choices = MONTHS.map((index) => {
      const year = first + index;
      return {
        action: "year",
        value: year,
        label: String(year),
        isShown: year === shown.getFullYear(),
        isNow: year === current.getFullYear(),
        isOff: year < earliest.getFullYear() || year > latest.getFullYear(),
      };
    });
    return {
      title: `${first} – ${first + YEARS - 1}`,
      before: new Date(first, -1, 1),
      after: new Date(first + YEARS, 0, 1),
      choices,
    };
  }
}

// Gives null when a window is open already
export const openMonthPicker = (root, months, text, choose) =>
  Dialog.isOpen(root) ? null : new MonthPicker(root, months, text, choose).open();
