import { DayhouseCard } from "../../shared/base.js";
import { SHARED_SETTINGS } from "../../shared/energy-settings.js";
import { readEnergyDashboard } from "../../shared/energy-dashboard.js";
import { findCard } from "../../shared/find-card.js";
import { isLight } from "../../shared/theme.js";
import { addDays, dayDiff, firstOfMonth, keyDay, makeClock, midnight } from "../../shared/time.js";
import { availableSeries, drawBars, sumOf } from "./bars.js";
import { Choices } from "./choices.js";
import { normalize } from "./config.js";
import { readDay } from "./cursor.js";
import { amountText, DayScenes } from "./day-scene.js";
import css from "./graph.css";
import { DayHistory } from "./history.js";
import { availableLines } from "./lines.js";
import { openLines } from "./lines-window.js";
import { BarStore } from "./meters.js";
import { overviewView, placeWindow } from "./overview.js";
import { drawDay } from "./plot.js";
import { watchPinch, watchReading, watchSlider } from "./pointer.js";
import { DAY_MINUTES } from "./readings.js";
import { dateText, kwhText } from "./texts.js";
import {
  chipsView,
  cursorView,
  emptyView,
  frameView,
  headView,
  legendView,
  marksView,
  rangesView,
  tipView,
} from "./view.js";
import { between, isWholeDay, moveEdge, slideTo, zoomAround } from "./zoom.js";

const SMALLEST = 60; // pixels; a graph this small is not drawn
const LOWEST_GRAPH = 120; // pixels; a lower card leaves other parts out
const PARTS_TO_LEAVE_OUT = ["no-legend", "no-zoom", "no-chips", "no-ranges"];
const TIP_STAYS = 10000; // milliseconds after a finger has gone
const TIP_SPACE = 12; // pixels between the line and its text
const KEY_STEP = 15; // minutes
const HOUR = 60;
let cardCount = 0;

// The settings of an Energy house card on this dashboard that this card has too
export const settingsFromHouse = async (hass) => {
  const house = await findCard(hass, "custom:dayhouse-house-card");
  const shared = Object.keys(SHARED_SETTINGS).filter((key) => house && key in house);
  return Object.fromEntries(shared.map((key) => [key, house[key]]));
};

export class DayhouseGraphCard extends DayhouseCard {
  static getConfigElement() {
    return document.createElement("dayhouse-graph-card-editor");
  }
  static async getStubConfig(hass) {
    const settings = await settingsFromHouse(hass);
    return Object.keys(settings).length ? settings : readEnergyDashboard(hass);
  }

  _level = "day"; // day, month (its days) or year (twelve months)
  _day = null; // null: today
  _month = null; // null: this month
  _range = "day"; // the id of a button, or { from, to }
  _hiddenBars = [];
  _place = null; // where the values are read: a minute, or the number of a bar
  _history = new DayHistory(() => this.draw());
  _bars = new BarStore(() => this.draw());
  _scenes = new DayScenes(this._history, `dayhouse-graph-${cardCount++}-`);

  get css() {
    return css;
  }
  getCardSize() {
    return 8;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 9, rows: "auto", min_rows: 4 };
  }
  normalize(raw) {
    const config = normalize(raw);
    this._choices = new Choices(config);
    this._lines = null;
    if (!config.past_days) {
      this._day = null;
    }
    if (!config.bars) {
      this._level = "day";
    }
    return config;
  }
  stores() {
    return {};
  }

  built() {
    const { card } = this;
    watchReading(card, {
      read: (x) => this._readAt(x),
      leave: () => this._stopReading(),
      lift: () => {
        this._tipTimer = setTimeout(() => this._stopReading(), TIP_STAYS);
      },
    });
    watchSlider(card, {
      grab: (place, reach) => this._grab(place * DAY_MINUTES, reach * DAY_MINUTES),
      drag: (held, place) => this._drag(held, place * DAY_MINUTES),
    });
    watchPinch(card, {
      isOn: () => this._level === "day" && this.config.pinch,
      start: (x) => {
        const { view, frame } = this._shown;
        this._pinch = { minute: frame.minuteAt(x), length: view.to - view.from, frame };
      },
      move: (x, stretch) => {
        const { minute, length, frame } = this._pinch;
        const place = (x - frame.left) / (frame.right - frame.left);
        this._zoomTo(zoomAround(minute, place, length / stretch));
      },
    });
    card.addEventListener("keydown", (event) => this._pressed(event));
    card.addEventListener("change", ({ target }) => {
      const day = target.matches("input[type=date]") ? keyDay(target.value) : null;
      if (day) {
        this._goTo(day);
      }
    });
  }

  // ---- drawing ----
  render() {
    const { config, hass } = this;
    const lines = availableLines(config, hass);
    // the same list as long as the same sensors are there, so nothing is worked out twice
    const key = lines.map(({ id, name, parts }) => `${id} ${name} ${parts.length}`).join();
    if (!this._lines || key !== this._linesKey) {
      this._lines = lines;
      this._linesKey = key;
    }
    if (!lines.length) {
      return { html: emptyView(), className: "empty" };
    }
    const { slider } = this._choices.values;
    const hasLegend = config.peak || config.power_cuts || config.data_gaps;
    const classes = {
      "with-zoom": slider,
      "with-ranges": config.range_buttons,
      "with-legend": hasLegend,
      bars: this._level !== "day",
    };
    const className = Object.keys(classes).filter((name) => classes[name]);
    return { html: frameView(), className: className.join(" ") };
  }
  fit() {
    this._layout = null;
    this._paintedState = null;
  }
  painted() {
    if (!this._lines.length) {
      return;
    }
    this._arrange();
    const chart = this.card.querySelector(".chart");
    const size = { width: chart.clientWidth, height: chart.clientHeight };
    if (Math.min(size.width, size.height) >= SMALLEST) {
      if (this._level === "day") {
        this._paintDay(size);
      } else {
        this._paintBars(size);
      }
    }
  }
  // In a low card the graph keeps its room, and other parts go
  _arrange() {
    const layout = `${this.clientWidth}x${this.clientHeight}`;
    if (layout === this._layout) {
      return;
    }
    this._layout = layout;
    const { card } = this;
    const chart = card.querySelector(".chart");
    card.classList.remove(...PARTS_TO_LEAVE_OUT);
    for (const name of PARTS_TO_LEAVE_OUT) {
      const isLow = chart.clientHeight < LOWEST_GRAPH;
      if (isLow) {
        card.classList.add(name);
      }
    }
  }
  // Whether something is different from the last time
  _isNew(...state) {
    const next = JSON.stringify(state);
    const isNew = next !== this._paintedState;
    this._paintedState = next;
    return isNew;
  }

  _paintDay(size) {
    const { hass, config } = this;
    const today = midnight(new Date());
    const day = this._day || today;
    const isToday = !this._day;
    const clock = makeClock(hass);
    const lines = this._lines;
    const choices = this._choices;
    const scene = this._scenes.make({
      hass,
      config,
      lines,
      choices,
      day,
      isToday,
      range: this._range,
      clock,
    });
    scene.size = size;
    const { status, version, view, now, options, peak } = scene;
    const minute = now === null ? null : Math.floor(now);
    const place = hass.config?.latitude;
    if (!this._isNew(Number(day), status, version, view, minute, options, size, peak, place, clock(day))) {
      return;
    }
    const drawing = drawDay(scene);
    this._shown = { ...drawing, scene, view };
    this._paintPlot(drawing.html, size);
    this._paintHead(this._dayHead(day, today, scene));
    this.paintPart(".chips", chipsView(this._lineChips(scene), { hasMore: true }));
    this.paintPart(".overview", overviewView(scene.model, options.peak ? peak : null));
    this.paintPart(".marks", marksView(scene.texts.hour));
    const body = this.card.querySelector(".body"); // the slider ends where the graph ends
    body.style.setProperty("--right", `${size.width - drawing.frame.right}px`);
    placeWindow(this.card.querySelector(".slider"), view, scene.texts.time);
    this.paintPart(".ranges", rangesView(scene.buttons, this._range));
    this.paintPart(".legend", legendView(this._legend(scene)));
    this._paintCursor();
  }
  _dayHead(day, today, { view, texts }) {
    const { config } = this;
    const isWhole = isWholeDay(view);
    return {
      title: this._dayName(day, today),
      detail: isWhole ? "whole day" : texts.span(view),
      isZoomed: !isWhole,
      day: config.past_days ? day : null,
      today,
      canMove: config.past_days,
      isLast: !this._day,
    };
  }
  _dayName(day, today) {
    const daysAgo = dayDiff(today, day);
    if (daysAgo < 2) {
      return daysAgo ? "Yesterday" : this.config.title || "Today";
    }
    const isThisYear = day.getFullYear() === today.getFullYear();
    return dateText(day, this._language, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: isThisYear ? undefined : "numeric",
    });
  }
  _lineChips({ model, view }) {
    const { chips } = this._choices.values;
    return model.lines
      .filter(({ id }) => chips.includes(id))
      .map((line) => ({
        ...line,
        isOn: this._choices.isShown(line.id),
        value: this.config.totals ? amountText(line, view) : "",
      }));
  }
  _legend({ model, options, peak }) {
    return {
      peak: peak && options.peak,
      cuts: options.power_cuts,
      gaps: options.data_gaps,
      silence: model.gaps.reduce((sum, { from, to }) => sum + to - from, 0),
    };
  }

  _paintBars(size) {
    const { hass, config } = this;
    const thisMonth = firstOfMonth(new Date());
    const month = this._month || thisMonth;
    const { status, bars } = this._bars.get(hass, config, this._level, month);
    if (!this._isNew(this._level, Number(month), status, bars, this._hiddenBars, size, this._language)) {
      return;
    }
    const drawing = drawBars({
      size,
      bars,
      status,
      level: this._level,
      hidden: this._hiddenBars,
      language: this._language,
      now: new Date(),
    });
    this._shown = { ...drawing, bars };
    this._paintPlot(drawing.html, size);
    this._paintHead(this._barsHead(month, thisMonth));
    const chips = availableSeries(bars).map((series) => ({
      ...series,
      fill: 1,
      isOn: !this._hiddenBars.includes(series.id),
      value: config.totals ? kwhText(sumOf(bars, series.id)) : "",
    }));
    this.paintPart(".chips", chipsView(chips, { hasMore: false }));
    const next = this._level === "year" ? "month to see its days" : "day to open it";
    this.paintPart(".legend", config.past_days || this._level === "year" ? `<span>Tap a ${next}</span>` : "");
    this._paintCursor();
  }
  _barsHead(month, thisMonth) {
    const name = (date, options) => dateText(date, this._language, options);
    const isYear = this._level === "year";
    const isLast = month >= thisMonth;
    if (!isYear) {
      return {
        title: name(month, { month: "long", year: "numeric" }),
        detail: "each day",
        canMove: true,
        isLast,
      };
    }
    const first = firstOfMonth(month, -11);
    const isOneYear = first.getFullYear() === month.getFullYear();
    const from = name(first, { month: "short", year: isOneYear ? undefined : "numeric" });
    const to = name(month, { month: "short", year: "numeric" });
    return { title: "12 months", detail: `${from} – ${to}`, canMove: true, isLast };
  }

  _paintPlot(html, { width, height }) {
    this.paintPart(".plot", html).setAttribute("viewBox", `0 0 ${width} ${height}`);
    this.card.querySelector(".cursor").setAttribute("viewBox", `0 0 ${width} ${height}`);
  }
  _paintHead(head) {
    const { bars: hasBars } = this.config;
    this.paintPart(".head", headView({ ...head, hasBars, level: this._level }));
  }
  get _language() {
    return this.hass.locale?.language;
  }

  // ---- reading values ----
  _paintCursor() {
    const found = this._place === null ? null : this._found();
    this.card.querySelector(".chart").classList.toggle("reading", Boolean(found));
    this.paintPart(".cursor", found ? cursorView({ ...found, frame: this._shown.frame }) : "");
    const tip = this.paintPart(".tip", found ? tipView(found.title, found.rows) : "");
    if (found) {
      const { x } = found;
      const { width } = this._shown.frame;
      const after = x + TIP_SPACE;
      const fitsAfter = after + tip.offsetWidth <= width;
      const left = fitsAfter ? after : Math.max(0, x - TIP_SPACE - tip.offsetWidth);
      tip.style.transform = `translateX(${Math.round(left)}px)`;
    }
  }
  _found() {
    const { scene, bars, frame, slot } = this._shown;
    if (scene) {
      return readDay(scene, this._shown, this._place);
    }
    const bar = bars[this._place];
    const isDay = this._level === "month";
    const series = availableSeries(bars).filter(({ id }) => !this._hiddenBars.includes(id));
    const rows = series
      .filter(({ id }) => Number.isFinite(bar?.[id]))
      .map(({ id, name, color }) => ({ color, text: `${name} ${kwhText(bar[id])}` }));
    if (!rows.length) {
      return null;
    }
    const options = isDay
      ? { weekday: "short", day: "numeric", month: "short" }
      : { month: "long", year: "numeric" };
    const title = dateText(bar.from, this._language, options);
    return { x: frame.left + (this._place + 0.5) * slot, title, rows, dots: [] };
  }
  _readAt(x) {
    const shown = this._shown;
    if (!shown) {
      return;
    }
    clearTimeout(this._tipTimer);
    const { frame, bars, slot } = shown;
    const inside = Math.max(frame.left, Math.min(frame.right - 1, x));
    this._place = bars ? Math.floor((inside - frame.left) / slot) : frame.minuteAt(inside);
    this._paintCursor();
  }
  _stopReading() {
    clearTimeout(this._tipTimer);
    if (this._place !== null) {
      this._place = null;
      this._paintCursor();
    }
  }

  // ---- zoom ----
  _zoomTo(view) {
    this._range = isWholeDay(view) ? "day" : view;
    this._stopReading();
    this.draw();
  }
  _grab(minute, reach) {
    const { view } = this._shown;
    const [toStart, toEnd] = [Math.abs(minute - view.from), Math.abs(minute - view.to)];
    if (Math.min(toStart, toEnd) <= reach) {
      return { edge: toStart <= toEnd ? "from" : "to" };
    }
    const isInWindow = !isWholeDay(view) && minute > view.from && minute < view.to;
    return isInWindow ? { offset: minute - view.from } : { start: minute };
  }
  _drag({ edge, offset, start }, minute) {
    const { view } = this._shown;
    if (edge) {
      this._zoomTo(moveEdge(view, edge, minute));
    } else if (offset !== undefined) {
      this._zoomTo(slideTo(view, minute - offset));
    } else {
      this._zoomTo(between(start, minute) || view); // a new window, drawn on the slider
    }
  }

  _pressed(event) {
    const { edge } = event.target.dataset;
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const isChart = event.target.matches(".chart");
    if (!this._shown || (!edge && !isChart)) {
      return;
    }
    if (direction) {
      event.preventDefault();
      if (edge) {
        const { view } = this._shown;
        this._zoomTo(moveEdge(view, edge, view[edge] + direction * (event.shiftKey ? HOUR : KEY_STEP)));
      } else {
        this._readNext(direction * (event.shiftKey ? HOUR / KEY_STEP : 1));
      }
    } else if (event.key === "Escape") {
      this._stopReading();
    } else if (event.key === "Enter" && isChart && this._shown.bars && this._place !== null) {
      this._openBar(this._place);
    }
  }
  _readNext(steps) {
    const { bars, scene, view } = this._shown;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    if (bars) {
      this._place = clamp((this._place ?? (steps > 0 ? -1 : bars.length)) + steps, 0, bars.length - 1);
    } else {
      const last = Math.min(view.to, scene.model.end) - 1;
      this._place = clamp((this._place ?? last) + steps * KEY_STEP, view.from, last);
    }
    this._paintCursor();
  }

  // ---- buttons ----
  click(button, action) {
    const value = button?.dataset.v;
    const actions = {
      line: () => this._toggle(value),
      range: () => this._zoomToButton(value),
      move: () => this._move(Number(value)),
      level: () => this._showLevel(value),
      open: () => this._openBar(Number(value)),
      more: () => this._openLines(),
      date: () => this._pickDate(button),
    };
    actions[action]?.();
  }
  _toggle(id) {
    if (this._level === "day") {
      this._choices.toggleLine(id);
    } else {
      const hidden = this._hiddenBars;
      this._hiddenBars = hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id];
    }
    this.draw();
  }
  _zoomToButton(id) {
    this._range = id;
    this._stopReading();
    this.draw();
  }
  _goTo(day) {
    const today = midnight(new Date());
    this._day = day < today ? day : null;
    this._level = "day";
    this._stopReading();
    this.draw();
  }
  _move(direction) {
    const now = new Date();
    if (this._level === "day") {
      this._goTo(addDays(this._day || now, direction));
      return;
    }
    const months = direction * (this._level === "year" ? 12 : 1);
    const month = firstOfMonth(this._month || now, months);
    this._month = month < firstOfMonth(now) ? month : null;
    this._stopReading();
    this.draw();
  }
  _showLevel(level) {
    this._level = level;
    this._month = null;
    this._day = null;
    this._range = "day";
    this._stopReading();
    this.draw();
  }
  _openBar(index) {
    const bar = this._shown.bars?.[index];
    if (!bar) {
      return;
    }
    if (this._level === "year") {
      const isThisMonth = bar.from >= firstOfMonth(new Date());
      this._level = "month";
      this._month = isThisMonth ? null : bar.from;
      this._stopReading();
      this.draw();
    } else if (this.config.past_days) {
      this._range = "day";
      this._goTo(bar.from);
    }
  }
  _pickDate(input) {
    try {
      input.showPicker();
    } catch {
      // the browser has opened it already, or lets the date be typed
    }
  }
  _openLines() {
    const opened = openLines(this.shadowRoot, {
      choices: this._choices,
      lines: () => {
        const { scene, view } = this._shown;
        return scene.model.lines.map((line) => ({ ...line, value: amountText(line, view) }));
      },
      hasPeak: this.config.peak,
      changed: () => this.draw(),
    });
    this.openWindow(opened, isLight(this.card));
  }
}
