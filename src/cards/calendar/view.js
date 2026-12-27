// The calendar card as HTML, from the model.
import { icon } from "../../shared/icons.js";
import { bandsOf } from "./month.js";
import { periodView } from "./period-view.js";
import { askView, toldView } from "../../shared/moon.js";
import { esc } from "../../shared/theme.js";

const LINE_HEIGHT = 20;

const monthButton = (step, label, options = "") =>
  `<button type="button" data-act="month" data-v="${step}" ${options}>${label}</button>`;

const titleView = ({ title, hijri }, isButton) => {
  const content = `<b>${esc(title)}</b>${hijri ? `<small data-s="${esc(hijri.short)}">${esc(hijri.text)}</small>` : ""}`;
  return isButton
    ? `<button type="button" class="tt picks" data-act="pick" aria-haspopup="dialog">${content}</button>`
    : `<span class="tt">${content}</span>`;
};

const VIEW_NAMES = { month: "Month", week: "Week", day: "Day" };

const headerView = (model, { config, view }) => `<div class="ch">
  <span class="ic">${icon("calendar-check")}</span>
  ${titleView(model, config.month_picker)}
  <span class="nav">
    ${model.away ? monthButton(0, "Today", 'class="now"') : ""}
    ${monthButton(-1, "‹", `aria-label="Previous ${view}"${model.back ? "" : " disabled"}`)}
    ${monthButton(1, "›", `aria-label="Next ${view}"`)}
  </span>
</div>`;

const switchView = ({ config, view }) => {
  if (config.views.length < 2) {
    return "";
  }
  const buttons = config.views.map(
    (name) =>
      `<button type="button" data-act="view" data-v="${name}" aria-pressed="${name === view}">${VIEW_NAMES[name]}</button>`,
  );
  return `<div class="views" role="group" aria-label="View">${buttons.join("")}</div>`;
};

const dayClasses = (day) =>
  ["dc", day.out && "om", day.isSoft && "we", day.kind, day.today && "today"].filter(Boolean).join(" ");

const dayView = (day, { day_details: canOpen, event_style: style }) => {
  const hasBars = style === "bars"; // also on a day without events, so that all numbers are on one line
  const hijri = day.hijri ? `<small class="${day.firstOf ? "f1" : ""}">${esc(day.hijri)}</small>` : "";
  const dots = day.dots.map((color) => `<u style="background:${color}"></u>`).join("");
  const pieces = day.pieces.map((color) => `<b style="background:${color}"></b>`).join("");
  const bar = hasBars ? `<em class="event-bar">${pieces}</em>` : "";
  const content = `<span>${day.date}${hijri}</span>${dots ? `<i>${dots}</i>` : ""}${bar}`;
  const label = `aria-label="${esc(day.label)}"`;
  return canOpen
    ? `<button type="button" class="${dayClasses(day)}" data-act="day" data-v="${day.key}" ${label}>${content}</button>`
    : `<div class="${dayClasses(day)}" role="img" ${label}>${content}</div>`;
};

const weekdayView = ({ letter, short }, { isToday, isSoft }, { weekday_names: length }) => {
  const className = ["dw", isToday && "is-today", isSoft && "is-soft"].filter(Boolean).join(" ");
  return length === "short"
    ? `<span class="${className}" data-s="${esc(letter)}">${esc(short)}</span>`
    : `<span class="${className}">${esc(letter)}</span>`;
};

// Weekend days beside each other share one band. The columns of the grid count from 1.
const bandView = ({ from, length }) =>
  `<span class="weekend-band" style="grid-column:${from + 1} / span ${length}"></span>`;

// The end is given too, or the band would reach the bottom of the month
const fastBandView = ({ week, from, length, isStart, isEnd }) => {
  const className = ["fast-band", isStart && "is-start", isEnd && "is-end"].filter(Boolean).join(" ");
  return `<span class="${className}" style="grid-row:${week + 2} / ${week + 3};grid-column:${from + 1} / span ${length}"></span>`;
};

const monthClasses = ({
  names_style: names,
  soft_weekend: isSoft,
  weekend_color: color,
  hijri,
  event_style: style,
  week_lines: hasLines,
  ramadan_style: ramadan,
}) =>
  [
    "mg",
    hijri && "hj",
    (hasLines || style === "bars") && "numbers",
    hasLines && "week-lines",
    ramadan === "band" && "one-band",
    names === "today" && "thin-names",
    isSoft && "soft-weekend",
    color === "grey" && "grey-weekend",
  ]
    .filter(Boolean)
    .join(" ");

const monthView = ({ days, weeks, weekend, names, fastBands }, { config, weekdays }) => `<div
  class="${monthClasses(config)}" style="grid-template-rows:var(--names) repeat(${weeks},minmax(0,1fr))">
  ${bandsOf(weekend).map(bandView).join("")}
  ${fastBands.map(fastBandView).join("")}
  ${weekdays.map((name, column) => weekdayView(name, names[column], config)).join("")}
  ${days.map((day) => dayView(day, config)).join("")}
</div>`;

const lineView = ({ color, text, short, right, tone = "" }) =>
  `<div class="cf">${color ? `<i style="background:${color}"></i>` : ""}<span${short ? ` data-s="${esc(short)}"` : ""}>${esc(text)}</span><em class="${tone}">${esc(right)}</em></div>`;

// The lines keep their room, so the card has the same size in every month
const linesView = ({ rows, lines, said }) => {
  if (!rows && !said) {
    return "";
  }
  const answer = said ? `<div class="cf">${toldView(said, said.change)}</div>` : "";
  const height = Math.max(1, rows) * LINE_HEIGHT;
  return `<div class="fs" style="height:${height}px">${answer}${lines.map(lineView).join("")}</div>`;
};

const guideView = (guide) => {
  const items = guide.map(
    ([name, color, mark = ""]) =>
      `<span><i class="${mark}" style="background:${color}"></i>${esc(name)}</span>`,
  );
  return `<div class="lg">${items.join("")}</div>`;
};

// options: { config, view, weekdays: the names of the days as { letter, short }, clock, names: of the calendars }
export const calendarView = (model, options) =>
  [
    headerView(model, options),
    switchView(options),
    ...(options.view === "month"
      ? [monthView(model, options), linesView(model), model.guide ? guideView(model.guide) : ""]
      : [periodView(model, options)]),
    model.moon ? askView(model.moon.title) : "",
  ].join("");
