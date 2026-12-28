// The window where an admin sets the iqamah times.
import { closeButton, Dialog, saveError } from "../../shared/dialog.js";
import { monthName } from "../../shared/hijri.js";
import { esc } from "../../shared/theme.js";
import { addDays, at, hhmm, minutesOf, parseTime } from "../../shared/time.js";
import { PRAYERS } from "./config.js";
import { iqamahHint } from "./model.js";
import { MOSQUE } from "./parts.js";

const RAMADAN = 9;
const YEAR = 385; // days, a little more than a Hijri year
const STEP = 5; // minutes
const MAX_AFTER = 120;
const LAST_TIME = 1435; // 23:55
const EIDS = ["fitr", "adha"];
const WITH_NOTE = ["ramadan", "eid"]; // the tabs that say what stays the same

const clamp = (value, max) => Math.max(0, Math.min(max, value));
const afterStart = (minutes) => `+${clamp(minutes, MAX_AFTER)}`;
const isAfterStart = (value) => value.startsWith("+");

// ---- the rows of each tab: { key, name, from, to, day, sub, … } ----
const normalRows = ({ model, clock, t }) => {
  const daily = model.prayers.map(({ id, from, to }) => ({
    key: id,
    name: t(`prayer.${id}`),
    from,
    to,
    day: model.day,
    sub: t("mosque.starts", { time: clock(from) }),
  }));
  const dhuhr = daily[PRAYERS.indexOf("dhuhr")];
  return [...daily, { ...dhuhr, key: "jummah", name: t("mosque.friday"), sub: t("mosque.friday.note") }];
};

const ramadanRows = ({ model, config, t }) => {
  const isRamadan = Boolean(model.fast);
  return ["fajr", "maghrib"].map((id) => {
    const { from, to } = model.prayers[PRAYERS.indexOf(id)];
    return {
      key: `r_${id}`,
      usual: id, // used until it is changed
      name: t(`prayer.${id}`),
      from,
      to,
      day: model.day,
      sub: isRamadan ? "" : t("mosque.in_month", { month: monthName(RAMADAN, config.spelling, t) }),
      isLater: !isRamadan, // today's times say little about that day
    };
  });
};

const nextEid = (id, { model, calendar }) => {
  for (let i = 0; i < YEAR; i++) {
    const day = addDays(model.day, i);
    const eid = calendar.eid(day);
    if (eid && eid.id === id && eid.day === 1) {
      return day;
    }
  }
  return null;
};

const eidRows = (context) =>
  EIDS.map((id) => {
    const { t } = context;
    const { sunrise, dhuhr } = context.model.starts;
    const next = nextEid(id, context);
    const day = next || context.model.day;
    const date = next?.toLocaleDateString(t.language.locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    return {
      key: id,
      name: t(`eid.${id}`),
      from: at(day, minutesOf(sunrise)),
      to: at(day, minutesOf(dhuhr)),
      day,
      sub: date ? t("mosque.eid_on", { date }) : t("eid_prayer"),
      isEid: true,
    };
  });

const ROWS = { normal: normalRows, ramadan: ramadanRows, eid: eidRows };

const firstTab = ({ model }) => {
  if (model.eid) {
    return "eid";
  }
  return model.fast ? "ramadan" : "normal";
};

const pressButton = (label, { action, key = "", value, pressed }) =>
  `<button type="button" data-do="${action}"${key && ` data-k="${key}"`} data-v="${value}" aria-pressed="${pressed}">${label}</button>`;

class IqamahPanel extends Dialog {
  /** context(): { values, model, calendar, clock, config, t, speak }. save(key, value) keeps one change. */
  constructor(root, context, save) {
    const { t, speak } = context();
    super(root, t("mosque.title"));
    speak(this.element);
    this.t = t;
    this.context = context;
    this.save = save;
    this.tab = firstTab(context());
    this.element.addEventListener("click", (event) => this._openPicker(event.target));
    this.element.addEventListener("input", (event) => this._type(event.target));
  }

  rows() {
    const context = this.context();
    return ROWS[this.tab](context);
  }
  valueOf(row) {
    const { values } = this.context();
    return values[row.key] || values[row.usual] || "";
  }

  // ---- drawing ----
  html() {
    const { t } = this;
    const { config } = this.context();
    return `<div class="dh"><i>${MOSQUE}</i><span>${esc(t("mosque.title"))}</span>${closeButton(t)}</div>
      ${config.ramadan ? this._tabs(config) : ""}
      ${saveError(this.error, t)}
      <div class="rws">${this.rows()
        .map((row) => this._row(row))
        .join("")}</div>
      ${WITH_NOTE.includes(this.tab) ? `<p class="rest">${esc(t(`mosque.rest.${this.tab}`))}</p>` : ""}`;
  }
  _tabs(config) {
    const { t } = this;
    const labels = {
      normal: t("mosque.normal"),
      ramadan: monthName(RAMADAN, config.spelling, t),
      eid: t("eid.short"),
    };
    const buttons = Object.entries(labels).map(([tab, label]) =>
      pressButton(label, { action: "tab", value: tab, pressed: this.tab === tab }),
    );
    return `<div class="md tabs" role="group" aria-label="${esc(t("mosque.days"))}">${buttons.join("")}</div>`;
  }
  _row(row) {
    const { t } = this;
    const value = this.valueOf(row);
    const isAfter = isAfterStart(value);
    const timeOnly = row.isEid || (row.key === "jummah" && !isAfter);
    const name = esc(row.name);
    const step = (direction, sign, label, disabled) =>
      `<button type="button" data-do="step" data-k="${row.key}" data-v="${direction}" aria-label="${esc(t(label, { name: row.name }))}"${disabled ? " disabled" : ""}>${sign}</button>`;
    return `<div class="rw ${timeOnly ? "one" : ""}">
      <div><b>${name}</b><small>${esc(row.sub)}</small></div>
      ${timeOnly ? "<span></span>" : this._kinds(row, value)}
      <div class="st">${step(-1, "−", "mosque.earlier", !value)}${isAfter ? `<span>${esc(t("span.minutes", { n: value.slice(1) }))}</span>` : this._time(row, value)}${step(1, "+", "mosque.later")}</div>
      ${this._note(row)}
    </div>`;
  }
  _kinds(row, value) {
    const { t } = this;
    const isAfter = isAfterStart(value);
    const kind = (id, label, pressed) =>
      pressButton(label, { action: "kind", key: row.key, value: id, pressed });
    return `<div class="md" role="group" aria-label="${esc(row.name)}">${kind("fixed", t("mosque.fixed"), Boolean(value) && !isAfter)}${kind("after", t("mosque.after"), isAfter)}</div>`;
  }
  // The time as text, in the clock of the card. The field of the device lies over it.
  _time(row, value) {
    const time = value ? hhmm(parseTime(value)) : "";
    return `<span class="tm"><span>${this._timeText(row, value)}</span><input type="time" data-k="${row.key}" value="${time}" aria-label="${esc(this.t("mosque.choose", { name: row.name }))}"></span>`;
  }
  _timeText(row, value) {
    return value ? this.context().clock(at(row.day, parseTime(value))) : this.t("mosque.not_set");
  }
  _note(row) {
    const { values } = this.context();
    const value = values[row.key];
    if (!value) {
      return row.usual ? `<p>${esc(this.t("mosque.same"))}</p>` : "";
    }
    if (row.isLater) {
      return "";
    }
    const hint = iqamahHint(value, row, this.context());
    if (hint.ok && (row.isEid || !hint.text)) {
      return "";
    }
    return `<p class="${hint.ok ? "" : "no"}">${esc(hint.text)}</p>`;
  }

  // ---- changes ----
  act({ do: action, k: key, v: value }) {
    if (action === "tab") {
      this.tab = value;
      this.element.scrollTop = 0;
      this.paint();
      return;
    }
    const row = this.rows().find((candidate) => candidate.key === key);
    const next = action === "kind" ? this._otherKind(row, value) : this._step(row, Number(value));
    if (next) {
      this._change(key, next);
    }
  }
  _minutes(row, value) {
    return minutesOf(iqamahHint(value, row, this.context()).at);
  }
  // The same moment, written as a time or as minutes after the start
  _otherKind(row, kind) {
    const value = this.valueOf(row);
    const isChosen = this.context().values[row.key] && (kind === "after") === isAfterStart(value);
    if (isChosen) {
      return null;
    }
    const minutes = value ? this._minutes(row, value) : minutesOf(row.from) + 30;
    return kind === "after"
      ? afterStart(minutes - minutesOf(row.from))
      : hhmm(clamp(Math.round(minutes / STEP) * STEP, LAST_TIME));
  }
  // Minutes go one by one; a time goes to the next full five minutes
  _step(row, direction) {
    const value = this.valueOf(row);
    if (!value) {
      return hhmm(Math.round((minutesOf(row.from) + 30) / STEP) * STEP);
    }
    if (isAfterStart(value)) {
      return afterStart(Number(value.slice(1)) + direction);
    }
    const minutes = this._minutes(row, value) / STEP;
    const next = direction > 0 ? Math.floor(minutes) + 1 : Math.ceil(minutes) - 1;
    return hhmm(clamp(next * STEP, LAST_TIME));
  }
  _change(key, value) {
    const saved = this.saving(this.save(key, value));
    this.paint();
    return saved;
  }

  _openPicker(target) {
    if (!target.matches("input") || !target.showPicker) {
      return;
    }
    try {
      target.showPicker();
    } catch {
      // the device opens its picker by itself
    }
  }
  // The picker of the device stays open while the time turns, so only the text of the row changes here
  _type(input) {
    const row = this.rows().find((candidate) => candidate.key === input.dataset.k);
    const canBeEmpty = row?.isEid || row?.usual;
    if (!row || (!input.value && !canBeEmpty)) {
      return;
    }
    this.saving(this.save(row.key, input.value));
    input.previousElementSibling.textContent = this._timeText(row, this.valueOf(row));
    const line = input.closest(".rw");
    line.querySelectorAll("p").forEach((note) => note.remove());
    line.insertAdjacentHTML("beforeend", this._note(row));
  }
}

// Gives null when a window is open already
export const openPanel = (root, context, save) =>
  Dialog.isOpen(root) ? null : new IqamahPanel(root, context, save).open();
