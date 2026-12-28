import { DayhouseCard } from "../../shared/base.js";
import { languageFor, speakIn, translator } from "../../languages/index.js";
import { calendarFor, usesHijri } from "../../shared/calendar-source.js";
import { answerMoon, MOON_KEY } from "../../shared/moon.js";
import { isLight } from "../../shared/theme.js";
import { addDays, makeClock, midnight, parseTime } from "../../shared/time.js";
import { findSensors, normalize, sensorsOf, TIMES } from "./config.js";
import { fit } from "./fit.js";
import { changeIqamah, inUse, IQAMAH_KEY } from "./iqamah.js";
import { prayerModel } from "./model.js";
import { openPanel } from "./panel.js";
import css from "./prayer.css";
import looksCss from "./looks.css";
import { missingView, prayerView } from "./view.js";

const DAYS_BACK = 40;
const DAYS_AHEAD = 390;

const readTimes = (hass, sensors) => {
  const times = {};
  for (const id of TIMES) {
    const state = sensors[id] && hass.states[sensors[id]];
    const minutes = state ? parseTime(state.state) : null;
    if (minutes !== null) {
      times[id] = minutes;
    }
  }
  return times;
};

const cardClasses = (model, config) =>
  [
    config.size,
    `look-${config.look}`,
    `sky-${model.about}`,
    model.stop && "stop",
    model.last && "late",
    model.fast && "fasting",
    model.eid && model.eid.id,
    model.eid && config.look !== "bar" && "festive",
    model.eidWait && "eid-morning",
    model.eid && config.skyline && "sky",
  ]
    .filter(Boolean)
    .join(" ");

export class DayhousePrayerCard extends DayhouseCard {
  static getConfigElement() {
    return document.createElement("dayhouse-prayer-card-editor");
  }
  static getStubConfig(hass) {
    return Object.keys(findSensors(hass)).length ? {} : { source: "sensors" };
  }

  get css() {
    return css + looksCss;
  }
  getCardSize() {
    return this.config && !this.config.prayer_row ? 3 : 4;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto", min_rows: 2 };
  }
  normalize(config) {
    return normalize(config);
  }
  stores(config) {
    return {
      moon: usesHijri(config) && MOON_KEY,
      iqamah: config.iqamah && config.iqamah_on_card && IQAMAH_KEY,
    };
  }
  fit(card) {
    fit(card);
  }

  render() {
    const { config, hass } = this;
    this._sensors = sensorsOf(config, hass);
    const times = readTimes(hass, this._sensors);
    const language = languageFor(config.language, hass);
    const t = translator(language);
    const speak = (element) => speakIn(element, language, config.letters);
    speak(this.card);
    const missing = TIMES.filter((id) => times[id] === undefined).map((id) => t(`prayer.${id}`));
    if (missing.length) {
      this._model = null;
      return {
        html: missingView({ sensors: this._sensors, missing, source: config.source }, t),
        className: this._withLetters(config.size, language),
      };
    }
    const now = new Date();
    const today = midnight(now);
    const clock = makeClock(hass, config.clock, t);
    const values = inUse(config, this.stored("iqamah"));
    const calendar = calendarFor(this, {
      today,
      from: addDays(today, -DAYS_BACK),
      to: addDays(today, DAYS_AHEAD),
    });
    const model = prayerModel({
      config,
      times,
      now,
      calendar,
      clock,
      t,
      iqamah: values,
      admin: this.isAdmin,
    });
    this._model = model;
    this._context = { model, calendar, clock, config, values, t, speak };
    const canEdit = this.isAdmin && this.has("iqamah");
    return {
      html: prayerView(model, { config, clock, canEdit, t }),
      className: this._withLetters(cardClasses(model, config), language),
    };
  }

  // Drawing sets the classes of the card anew
  _withLetters(classes, { letters }) {
    return letters ? `${classes} ${this.config.letters}` : classes;
  }

  click(button, action) {
    if (action === "iqamah") {
      this._openPanel();
    } else if (action === "moon") {
      answerMoon(this, this._context.calendar, this._model.day, button.dataset.v, this._context.t);
    } else if (this._model) {
      const id = button ? button.dataset.more : this._model.about;
      this.showMore(this._sensors[id]);
    }
  }

  _openPanel() {
    const context = () => {
      this.draw();
      return this._context;
    };
    const save = (key, value) => this.save("iqamah", (saved) => changeIqamah(this.config, saved, key, value));
    this.openWindow(openPanel(this.shadowRoot, context, save), isLight(this.card));
  }
}
