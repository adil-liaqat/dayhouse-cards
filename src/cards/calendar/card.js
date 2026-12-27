import { DayhouseCard } from "../../shared/base.js";
import { calendarFor, usesHijri } from "../../shared/calendar-source.js";
import { answerMoon, MOON_KEY, saveMonths } from "../../shared/moon.js";
import { findSensors, TIMES } from "../../shared/sensors.js";
import { EVENING, fastTimes, HORIZON, placeOf, sunMinutes } from "../../shared/sun.js";
import { watchSwipes } from "../../shared/swipe.js";
import { isLight } from "../../shared/theme.js";
import {
  addDays,
  firstOfMonth,
  keyDay,
  makeClock,
  midnight,
  minutesOf,
  parseTime,
} from "../../shared/time.js";
import css from "./calendar.css";
import { firstDay, normalize } from "./config.js";
import { byTime, EventStore } from "./events.js";
import { fit } from "./fit.js";
import { openMonthPicker } from "./month-picker.js";
import { calendarModel, withEids } from "./model.js";
import { gridOf } from "./month.js";
import marksCss from "./marks.css";
import looksCss from "./month-looks.css";
import periodCss from "./period.css";
import { monthsAround, nextPeriod, periodOf } from "./period.js";
import { periodModel } from "./period-model.js";
import { openDay } from "./sheet.js";
import { calendarView } from "./view.js";

const MAX_MONTHS = 240; // how far the calendar goes, either way
const DAYS_AHEAD = 400;
const MARGIN = 31;
const COMING_DAYS = 60; // the window of a day looks at least this far ahead
const SIX_PM = 1080;
const A_SUNDAY = new Date(2023, 0, 1);
const HOLIDAY_NAME = /holiday|feiertag|feries/i;

const calendarsOf = (hass) => Object.keys(hass?.states || {}).filter((id) => id.startsWith("calendar."));

// Today's prayer times from their sensors, as minutes
const readPrayerTimes = (hass) => {
  const sensors = findSensors(hass);
  const read = (id) => parseTime(hass.states[sensors[id]]?.state) ?? undefined;
  return Object.fromEntries(TIMES.map((id) => [id, read(id)]));
};

const dateText = (hass) => {
  const language = hass.locale?.language || "en";
  return (date, options) => date.toLocaleDateString(language === "en" ? "en-GB" : language, options);
};

const calendarNames = (config, hass) => {
  const nameOf = (id) => hass.states[id]?.attributes?.friendly_name || id.replace("calendar.", "");
  const own = config.calendars.map(({ entity, name }) => [entity, name || nameOf(entity)]);
  return Object.fromEntries([[config.holidays, nameOf(config.holidays)], ...own]);
};

export class DayhouseCalendarCard extends DayhouseCard {
  static getConfigElement() {
    return document.createElement("dayhouse-calendar-card-editor");
  }
  static getStubConfig(hass) {
    const ids = calendarsOf(hass);
    const holidays = ids.find((id) => HOLIDAY_NAME.test(id));
    const calendars = ids.filter((id) => id !== holidays).slice(0, 3);
    return { ...(holidays && { holidays }), ...(calendars.length && { calendars }) };
  }

  _date = null; // a day in the shown month, week or day; null for today
  _chosenView = null; // null for the first one
  _events = new EventStore(() => {
    this.draw();
    this._window?.redraw();
  });

  get css() {
    return css + periodCss + marksCss + looksCss;
  }
  getCardSize() {
    return 7;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto", min_rows: 4 };
  }
  get _view() {
    return this._chosenView || this.config.first_view;
  }
  setConfig(config) {
    this._chosenView = null;
    super.setConfig(config);
  }
  normalize(config) {
    return normalize(config);
  }
  stores(config) {
    return { moon: usesHijri(config) && MOON_KEY };
  }
  fit(card) {
    fit(card);
  }
  built() {
    watchSwipes(
      this.card,
      () => this.config.swipe,
      (direction) => {
        if (this._go(direction)) {
          this.card.querySelector(".mg,.period").classList.add(direction > 0 ? "sl" : "sr");
        }
      },
    );
  }

  render() {
    const { config, hass, _view: view } = this;
    const now = new Date();
    const today = midnight(now);
    const first = firstDay(config, hass);
    const date = this._shownDate(today);
    const shown = periodOf(view, date, first);
    const range = this._range(view, shown, first);
    const ahead = addDays(today, DAYS_AHEAD);
    const last = range.to > ahead ? range.to : ahead;

    const calendar = calendarFor(this, {
      today,
      from: addDays(range.from < today ? range.from : today, -MARGIN),
      to: addDays(last, MARGIN),
    });
    const { from, to } = range;
    const events = withEids(this._readEvents(today, from, to), calendar, from, last, config.ramadan);
    const text = dateText(hass);
    const clock = makeClock(hass);
    const names = calendarNames(config, hass);
    const labelled = config.calendars.map((item) => ({ ...item, label: names[item.entity] }));
    const prayerTimes = readPrayerTimes(hass);
    const place = placeOf(hass);
    const admin = this.isAdmin;

    this._context = {
      config,
      today,
      calendar,
      events,
      text,
      clock,
      names,
      admin,
      fastTimes: fastTimes({ times: prayerTimes, today, place }),
    };
    const makeModel = view === "month" ? calendarModel : periodModel;
    const model = makeModel({
      ...this._context,
      config: { ...config, calendars: labelled },
      now,
      month: firstOfMonth(date),
      first,
      view,
      ...shown,
      prayerTimes,
      away: today < shown.from || today > shown.last,
      back: this._canShow(nextPeriod(view, date, first, -1)),
      evening: minutesOf(now) >= this._sunset(today, prayerTimes, place),
    });
    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const day = addDays(A_SUNDAY, first + index);
      return { letter: text(day, { weekday: "narrow" }), short: text(day, { weekday: "short" }) };
    });
    return { html: calendarView(model, { config, view, weekdays, clock, names }), className: "" };
  }

  // The days whose events are needed
  _range(view, shown, first) {
    if (view !== "month") {
      return monthsAround(shown);
    }
    const { from, cells } = gridOf(shown.from, first);
    return { from, to: addDays(from, cells) };
  }
  _shownDate(today) {
    if (this._date && this._date < firstOfMonth(today) && !this.config.older_months) {
      this._date = null;
    }
    return this._date || today;
  }
  _sunset(today, times, place) {
    const calculated = place && sunMinutes(today, place, HORIZON, EVENING);
    return times.maghrib ?? calculated ?? SIX_PM;
  }
  // The events of the shown weeks, and of the days ahead
  _readEvents(today, from, to) {
    const { config, hass } = this;
    const ranges = [{ from, to }];
    if (config.upcoming) {
      ranges.push({ from: today, to: addDays(today, Math.max(config.upcoming_days, COMING_DAYS) + 1) });
    }
    const ids = [config.holidays, ...config.calendars.map(({ entity }) => entity)];
    const events = new Map(); // an event that is in both ranges counts once
    for (const cal of ids.filter((id) => hass.states[id])) {
      for (const range of ranges) {
        for (const event of this._events.get(hass, { cal, ...range, areHolidays: cal === config.holidays })) {
          events.set([cal, event.name, Number(event.start || event.b)].join("|"), event);
        }
      }
    }
    return [...events.values()].sort(byTime);
  }

  click(button, action) {
    if (action === "month") {
      this._go(Number(button.dataset.v));
    } else if (action === "view") {
      this._chosenView = button.dataset.v;
      this.draw();
    } else if (action === "pick") {
      this._pickMonth();
    } else if (action === "day") {
      this._openDay(keyDay(button.dataset.v));
    } else if (action === "moon") {
      answerMoon(this, this._context.calendar, this._context.today, button.dataset.v);
    }
  }
  _openDay(day) {
    const context = () => {
      this.draw();
      return this._context;
    };
    const move = (months) => saveMonths(this, this._context.today, months);
    this.openWindow(openDay(this.shadowRoot, day, context, move), isLight(this.card));
  }
  _pickMonth() {
    const limits = this._limits();
    const months = { shown: firstOfMonth(this._date || new Date()), ...limits };
    const { text } = this._context;
    const show = (month) => this._show(Number(month) === Number(limits.current) ? null : month);
    this.openWindow(openMonthPicker(this.shadowRoot, months, text, show), isLight(this.card));
  }
  // The months that can be shown
  _limits() {
    const current = firstOfMonth(new Date());
    return {
      current,
      earliest: firstOfMonth(current, this.config.older_months ? -MAX_MONTHS : 0),
      latest: firstOfMonth(current, MAX_MONTHS),
    };
  }
  _canShow({ from, last }) {
    const { earliest, latest } = this._limits();
    return last >= earliest && firstOfMonth(from) <= latest;
  }
  // step: -1 or 1 month, week or day, 0 for today. Tells whether something else is shown.
  _go(step) {
    if (!step) {
      return this._show(null);
    }
    const today = midnight(new Date());
    const first = firstDay(this.config, this.hass);
    const next = nextPeriod(this._view, this._date || today, first, step);
    if (!this._canShow(next)) {
      return false;
    }
    const hasToday = next.from <= today && next.last >= today;
    const { earliest } = this._limits(); // a week can begin before the first month
    return this._show(hasToday ? null : new Date(Math.max(next.from, earliest)));
  }
  _show(date) {
    this._date = date;
    this.draw();
    return true;
  }
}
