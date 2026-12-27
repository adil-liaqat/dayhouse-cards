// The week and the day as HTML, from their model: as a list, or between hours.
import { esc } from "../../shared/theme.js";
import { at } from "../../shared/time.js";
import { fastWord } from "./month.js";

// What the month needs in height, so that the card has one size in every view
const MONTH = 268;
const LINE = 20;
const GUIDE = 15;
const GAP = 8;
const heightOf = ({ upcoming, upcoming_count: count, color_guide: hasGuide }) =>
  MONTH + (upcoming ? count * LINE + GAP : 0) + (hasGuide ? GUIDE + GAP : 0);

const percent = (part) => `${(part * 100).toFixed(2)}%`;

// Opens the window of the day, unless that is switched off
const dayButton = (plan, className, content, { config }, options = "") =>
  config.day_details
    ? `<button type="button" class="${className}" data-act="day" data-v="${plan.key}" ${options}>${content}</button>`
    : `<div class="${className}" ${options}>${content}</div>`;

const dateCell = (plan) =>
  `<span class="date-cell ${plan.isToday ? "is-today" : ""}"><span>${esc(plan.weekday)}</span><b>${plan.date.getDate()}</b>${plan.hijri ? `<small>${plan.hijri}</small>` : ""}</span>`;

// ---- the week as a list ----
const lineView = (event, plan, clock) => {
  const { from, to, isRest } = event;
  const when = isRest ? `to ${clock(at(plan.date, to))}` : clock(at(plan.date, from ?? 0));
  const time = from === undefined ? "" : `<time>${when}</time>`;
  return `<span class="plan-line"><i style="background:${event.color}"></i>${time}<span>${esc(event.name)}</span></span>`;
};
const rowView = (plan, options) => {
  const { clock, config } = options;
  const nothing = plan.fast ? `${fastWord(config)} ${plan.fast}` : "–";
  const lines = plan.listed.map((event) => lineView(event, plan, clock)).join("");
  const iftar = plan.times ? `<span class="iftar">Iftar<br>${clock(plan.times.iftar)}</span>` : "";
  const content = `${dateCell(plan)}<span class="plan-lines">${lines || `<span class="plan-none">${nothing}</span>`}</span><em class="plan-more"></em>${iftar}`;
  const className = ["plan-row", plan.kind, plan.isPast && "is-past", plan.isWeekend && "is-weekend"]
    .filter(Boolean)
    .join(" ");
  return dayButton(plan, className, content, options, `aria-label="${esc(plan.label)}"`);
};
const weekList = ({ plans }, options) =>
  `<div class="week-list">${plans.map((plan) => rowView(plan, options)).join("")}</div>`;

// ---- Sehri and Iftar over a day of Ramadan ----
const fastTiles = ({ times }, { clock }) =>
  times
    ? `<div class="fast-tiles"><div>Sehri ends<b>${clock(times.sehri)}</b></div><div>Iftar<b>${clock(times.iftar)}</b></div></div>`
    : "";

// ---- the day as a list ----
const itemView = (event, plan, options) => {
  const { clock, names } = options;
  const time = (minutes) => clock(at(plan.date, minutes));
  const when =
    event.from === undefined ? "All day" : `${time(event.from)}<small>to ${time(event.to)}</small>`;
  const content = `<i style="background:${event.color}"></i><span><b>${esc(event.name)}</b><small>${esc(names[event.cal] || "")}</small></span><em>${when}</em>`;
  return dayButton(plan, "day-item", content, options);
};
const nextDay = ({ weekday, date, allDay, timed }) => {
  const names = [...allDay, ...timed].map(({ name }) => name).join(", ");
  return `<div class="next-day"><b>${esc(weekday)} ${date.getDate()}</b> ${esc(names || "Nothing planned")}</div>`;
};
const dayList = ({ plans: [plan], next }, options) => {
  const items = [...plan.allDay, ...plan.timed].map((event) => itemView(event, plan, options)).join("");
  return `<div class="day-list">
    ${fastTiles(plan, options)}
    <div class="day-items">${items || '<div class="day-empty">Nothing planned</div>'}</div>
    <div class="day-more"></div>
    ${nextDay(next)}
  </div>`;
};

// ---- between hours ----
const barView = ({ name, color }) => `<span class="day-bar" style="--event:${color}">${esc(name)}</span>`;
const allDayRow = ({ days }, isDay) => {
  if (!days.some(({ allDay }) => allDay.length)) {
    return "";
  }
  const cells = days.map(({ allDay }) => {
    const shown = isDay ? allDay : allDay.slice(0, 1);
    return `<div>${shown.map(barView).join("")}</div>`;
  });
  return `<div class="all-day"><span></span>${cells.join("")}</div>`;
};

const blockView = (event, plan, { grid, isDay, options }) => {
  const length = grid.to - grid.from;
  const time = (minutes) => options.clock(at(plan.date, minutes));
  const style = [
    `--event:${event.color}`,
    `top:${percent((event.from - grid.from) / length)}`,
    `height:${percent((event.to - event.from) / length)}`,
    `left:${percent(event.lane / event.lanes)}`,
    `width:${percent(1 / event.lanes)}`,
  ].join(";");
  const isAlone = isDay && event.lanes === 1;
  const times = isAlone ? `<time>${time(event.from)} – ${time(event.to)}</time>` : "";
  const label = `aria-label="${esc(`${event.name}, ${time(event.from)}`)}"`;
  return dayButton(
    plan,
    "block",
    `<span>${esc(event.name)}</span>${times}`,
    options,
    `style="${style}" ${label}`,
  );
};

const columnView = (plan, context) => {
  const { grid, isDay } = context;
  const isNowShown = plan.isToday && grid.now >= grid.from && grid.now <= grid.to;
  const top = percent((grid.now - grid.from) / (grid.to - grid.from));
  const now = isNowShown ? `<hr class="now-line" style="top:${top}">` : "";
  const blocks = plan.timed.map((event) => blockView(event, plan, context)).join("");
  const className = isDay ? "" : `${plan.kind} ${plan.isWeekend ? "is-weekend" : ""}`;
  return `<div class="column ${className}">${blocks}${now}</div>`;
};

// "8 AM" or "08:00"
const hourText = (minutes, { date }, clock) => clock(at(date, minutes)).replace(":00 ", " ");

const hoursView = ({ grid, isDay }, options) => {
  const { from, to, hours, prayers, days } = grid;
  const top = (minutes) => `style="top:${percent((minutes - from) / (to - from))}"`;
  const context = { grid, isDay, options };
  const heads = days.map((plan) =>
    dayButton(plan, `head ${plan.kind}`, dateCell(plan), options, `aria-label="${esc(plan.label)}"`),
  );
  const prayerLines = prayers.map(
    ({ name, minutes }) =>
      `<span class="prayer-line" ${top(minutes)}><span><b>${name}</b> ${options.clock(at(days[0].date, minutes), true)}</span></span>`,
  );
  return `<div class="hours ${isDay ? "one-day" : ""} ${prayers.length ? "with-prayers" : ""}" style="--days:${days.length}">
    ${isDay ? fastTiles(days[0], options) : `<div class="heads"><span></span>${heads.join("")}</div>`}
    ${allDayRow(grid, isDay)}
    <div class="hour-grid">
      <div class="hour-names">${hours.map((hour) => `<span ${top(hour)}>${hourText(hour, days[0], options.clock)}</span>`).join("")}</div>
      <div class="columns">
        ${hours.map((hour) => `<hr ${top(hour)}>`).join("")}
        ${prayerLines.join("")}
        ${days.map((plan) => columnView(plan, context)).join("")}
      </div>
    </div>
  </div>`;
};

// options: { config, clock, names: of the calendars }
export const periodView = (model, options) => {
  const list = model.isDay ? dayList : weekList;
  const content = (model.grid ? hoursView : list)(model, options);
  const className = options.config.weekend_color === "grey" ? "period grey-weekend" : "period";
  return `<div class="${className}" style="flex-basis:${heightOf(options.config)}px">${content}</div>`;
};
