// The window of one day: its Hijri date, Sehri and Iftar in Ramadan, its events and what comes next.
// Admins can move a month by a day here, when the moon was seen on another day than expected.
import { Dialog, doneButton, saveError } from "../../shared/dialog.js";
import { monthName } from "../../shared/hijri.js";
import { icon } from "../../shared/icons.js";
import { esc } from "../../shared/theme.js";
import { addDays, dayDiff, dayKey } from "../../shared/time.js";
import { eventColor, FAST } from "./colors.js";
import { inDays } from "./lines.js";
import { fastWord } from "./month.js";

const MAX_MOVE = 2; // days from where a month is expected
const OLDEST = 390; // days; older corrections are not kept
const COMING_UP = 5;
const COMING_DAYS = 60;
const SHORT_DATE = { weekday: "short", day: "numeric", month: "short" };
const SOURCE = { answer: "set by you", announced: "announced", "": "expected" };

const moveButton = (month, day, label, options = "") =>
  `<button type="button" data-do="move" data-k="${month.key}" data-v="${day ? dayKey(day) : ""}" ${options}>${label}</button>`;

class DaySheet extends Dialog {
  /**
   * context(): { config, today, calendar, events, text, clock, admin, names, fastTimes }
   * move({ "1448-9": "2027-02-09" }) keeps changed months.
   */
  constructor(root, day, context, move) {
    super(root, "Day");
    this.day = day;
    this.context = context;
    this.move = move;
  }

  open() {
    super.open();
    const today = this.element.querySelector(".tb .on");
    if (today) {
      const list = today.parentElement;
      list.scrollTop = today.offsetTop - list.offsetTop - 70;
    }
    return this;
  }
  act({ do: action, k: key, v: day }) {
    if (action === "move") {
      this.saving(this.move({ [key]: day }));
      this.paint();
    }
  }

  html() {
    const context = this.context();
    const fast = context.config.ramadan ? context.calendar.fast(this.day) : 0;
    const own = context.events.filter((event) => event.a <= this.day && event.b > this.day);
    return [
      `<div class="dh"><span>${esc(this._title(context))}</span>${doneButton}</div>`,
      saveError(this.error),
      this._hijri(context, fast),
      this._events(context, own) || (fast ? "" : "<p>Nothing on this day</p>"),
      fast ? "" : this._comingUp(context, own),
    ].join("");
  }
  _title({ text, today }) {
    const isThisYear = this.day.getFullYear() === today.getFullYear();
    const year = isThisYear ? {} : { year: "numeric" };
    return text(this.day, { weekday: "long", day: "numeric", month: "long", ...year });
  }

  // ---- the Hijri date ----
  _hijri(context, fast) {
    const { config, calendar } = context;
    const hijri = calendar.of(this.day);
    if (!hijri || !(config.hijri || fast)) {
      return "";
    }
    const index = calendar.months.findIndex(({ y, m }) => y === hijri.year && m === hijri.month);
    const month = calendar.months[index];
    const date = `<div class="big ${fast ? "f" : ""}">${hijri.day} ${esc(monthName(hijri.month, config.spelling))} ${hijri.year}</div>`;
    const canMove = context.admin && config.ask_moon;
    const arrows = canMove ? this._arrows(context, month, calendar.months[index - 1]) : "";
    if (fast) {
      return (config.hijri ? date : "") + this._ramadan(context, { fast, hijri, month, arrows });
    }
    return `${date}<p class="say">${esc(this._sentence(context, hijri, month))}</p>${canMove ? this._correction(month, arrows) : ""}`;
  }
  // "Rajab started on 11 Dec and has 30 days (expected). Shaban starts on 10 Jan."
  _sentence({ config, today, text }, hijri, month) {
    const { next } = hijri;
    const begins = ({ m, d, known }) => {
      const source = known ? ` (${SOURCE[known]})` : "";
      const date = text(d, { day: "numeric", month: "short" });
      return `${monthName(m, config.spelling)} ${d > today ? "starts" : "started"} on ${date}${source}`;
    };
    const expected = next.d > today && !next.known ? " (expected)" : "";
    return `${begins(month)} and has ${hijri.length} days${expected}. ${begins(next)}.`;
  }
  _correction(month, arrows) {
    const question = month.known === "answer" ? "You set this month." : "Moon seen on another day?";
    return `<div class="bt"><span>${question}</span>${arrows}</div>`;
  }
  // A month moves at most two days, and stays 29 or 30 days after a month that is known
  _arrows({ today }, month, before) {
    const lengthBefore = before?.known ? dayDiff(month.d, before.d) : 0;
    const isOld = dayDiff(today, month.d) > OLDEST;
    const cannotGoBack = isOld || month.moved <= -MAX_MOVE || lengthBefore === 29;
    const cannotGoOn = isOld || month.moved >= MAX_MOVE || lengthBefore === 30;
    return [
      month.known === "answer" ? moveButton(month, null, "Automatic") : "",
      moveButton(month, addDays(month.d, -1), "Day earlier", cannotGoBack ? "disabled" : ""),
      moveButton(month, addDays(month.d, 1), "Day later", cannotGoOn ? "disabled" : ""),
    ].join("");
  }

  // ---- Ramadan ----
  _ramadan(context, { fast, hijri, month, arrows }) {
    const { config, clock, fastTimes } = context;
    const word = fastWord(config);
    const times = fastTimes(this.day);
    const boxes = times
      ? `<div class="sx"><div>Sehri ends<b>${clock(times.sehri)}</b></div><div>Iftar<b>${clock(times.iftar)}</b></div></div>`
      : "";
    return [
      boxes,
      `<div class="dh"><span>${word} ${fast} of ${hijri.length}</span></div>`,
      times ? this._timetable(context, { fast, hijri, month, word }) : "",
      arrows ? this._ramadanCorrections(context, { hijri, month, arrows, word: word.toLowerCase() }) : "",
    ].join("");
  }
  _timetable({ today, text, clock, fastTimes }, { fast, hijri, month, word }) {
    const row = (index) => {
      const day = addDays(month.d, index);
      const times = fastTimes(day);
      const past = day < today ? "pa" : "";
      const cells = [
        index + 1,
        esc(text(day, SHORT_DATE)),
        times ? clock(times.sehri, true) : "–",
        times ? clock(times.iftar, true) : "–",
      ];
      return `<div class="${index + 1 === fast ? "on" : past}">${cells.map((cell) => `<span>${cell}</span>`).join("")}</div>`;
    };
    const rows = Array.from({ length: hijri.length }, (_, index) => row(index));
    return `<div class="tb" data-keep><div class="h"><span>${word}</span><span>Day</span><span>Sehri</span><span>Iftar</span></div>${rows.join("")}</div>`;
  }
  _ramadanCorrections({ text }, { hijri, month, arrows, word }) {
    const first = `First ${word} ${text(month.d, SHORT_DATE)}, ${SOURCE[month.known]}`;
    const lengths = [29, 30].map((length) =>
      moveButton(hijri.next, addDays(month.d, length), length, `aria-pressed="${hijri.length === length}"`),
    );
    return `<div class="bt f"><span>${esc(first)}</span>${arrows}</div>
      <div class="bt f"><span>Number of ${word}s</span>${lengths.join("")}</div>`;
  }

  // ---- events ----
  _events({ config, clock, names }, own) {
    const detail = (event) => {
      if (event.start && dayDiff(event.a, this.day) === 0) {
        return clock(event.start);
      }
      return event.eid ? "Eid" : names[event.cal] || "";
    };
    const rows = own.map(
      (event) =>
        `<div class="ev"><i style="background:${eventColor(event, config) || FAST}"></i><span>${esc(event.name)}</span><em>${esc(detail(event))}</em></div>`,
    );
    return rows.length ? `<div>${rows.join("")}</div>` : "";
  }
  _comingUp(context, own) {
    const { config, today, events } = context;
    const limit = Math.max(config.upcoming_days, COMING_DAYS);
    const isNext = (event) => event.a > today && dayDiff(event.a, today) <= limit && !own.includes(event);
    const next = config.upcoming ? events.filter(isNext).slice(0, COMING_UP) : [];
    if (!next.length) {
      return "";
    }
    const rows = next.map((event) => this._comingEvent(event, context));
    return `<div class="dh"><i>${icon("calendar-check")}</i><span>Coming up</span></div><div>${rows.join("")}</div>`;
  }
  _comingEvent(event, { today, text, clock }) {
    const hasMoreDays = dayDiff(event.b, event.a) > 1;
    const days = hasMoreDays
      ? `${text(event.a, { weekday: "short", day: "numeric" })} – ${text(addDays(event.b, -1), SHORT_DATE)}`
      : text(event.a, { weekday: "long" });
    const time = event.start ? `, ${clock(event.start)}` : "";
    const expected = event.eid && !event.known ? " · expected" : "";
    return `<div class="hr">
      <span>${esc(text(event.a, { month: "short" }))}<b>${event.a.getDate()}</b></span>
      <span><b>${esc(event.name)}</b><small>${esc(days + time + expected)}</small></span>
      <em>${inDays(dayDiff(event.a, today))}</em>
    </div>`;
  }
}

// Gives null when a window is open already
export const openDay = (root, day, context, move) =>
  Dialog.isOpen(root) ? null : new DaySheet(root, day, context, move).open();
